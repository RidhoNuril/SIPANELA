<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BuktiPendukung;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\Notifikasi;
use App\Models\User;
use App\Models\VerifikasiLaporan;
use App\Support\ApiResponse;
use App\Support\MediaResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Imagick;
use ImagickException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ReportController extends Controller
{
    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        $query = $this->visibleReportsQuery($request);
        if ($request->boolean('without_berita_acara')) {
            $query->doesntHave('beritaAcaraSidak');
        }

        $reports = $query
            ->with([
                'jenis:id_jenis,nama_jenis',
                'pelapor:id_users,name,username',
                'petugas:id_users,name,username',
                'buktiPendukung:id_bukti,id_laporan',
            ])
            ->withCount('buktiPendukung')
            ->latest('tanggal_laporan')
            ->get();

        return ApiResponse::success(
            ['reports' => $reports->map(fn (Laporan $report): array => $this->reportPayload($report))],
            'Data laporan berhasil diambil.',
        );
    }

    // Mengambil agregasi statistik dashboard sesuai filter periode (harian, mingguan, bulanan).
    public function statistics(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['superadmin', 'petugas'], true), 403);

        $mode = $request->query('mode', 'daily');
        if (! in_array($mode, ['daily', 'weekly', 'monthly'], true)) {
            $mode = 'daily';
        }

        $now = now();
        $requestedYear = $this->parseIntOrNull($request->query('year'));
        $requestedMonth = $this->parseIntOrNull($request->query('month'));

        if ($mode === 'daily') {
            $requestedWeekStart = $this->parseDateOrNull($request->query('week_start'));
            $start = $requestedWeekStart
                ? $requestedWeekStart->copy()->startOfWeek(Carbon::MONDAY)->startOfDay()
                : $now->copy()->startOfWeek(Carbon::MONDAY)->startOfDay();
            $end = $start->copy()->addDays(6)->endOfDay();
            $weekStart = $start->copy();
            $year = $start->year;
            $month = $start->month;
        } elseif ($mode === 'weekly') {
            $year = $this->sanitizeYear($requestedYear, $now->year);
            $month = $requestedMonth >= 1 && $requestedMonth <= 12 ? $requestedMonth : $now->month;
            $start = Carbon::create($year, $month, 1)->startOfMonth();
            $end = $start->copy()->endOfMonth();
            $weekStart = null;
        } else {
            $year = $this->sanitizeYear($requestedYear, $now->year);
            $month = null;
            $start = Carbon::create($year, 1, 1)->startOfYear();
            $end = $start->copy()->endOfYear();
            $weekStart = null;
        }

        $query = $this->visibleReportsQuery($request);
        $periodReports = (clone $query)
            ->whereBetween('tanggal_laporan', [$start, $end])
            ->get(['id_laporan', 'id_user', 'id_jenis', 'status', 'tanggal_laporan']);

        $trend = $this->buildTrendBuckets($mode, $start, $end);
        $cards = ['masuk' => 0, 'selesai' => 0, 'ditolak' => 0, 'total' => 0];

        foreach ($periodReports as $report) {
            $reportedAt = $report->tanggal_laporan;
            if ($reportedAt === null) {
                continue;
            }

            $cards['total']++;
            if ($this->isActiveStatus($report->status)) {
                $cards['masuk']++;
            }
            if ($report->status === 'selesai') {
                $cards['selesai']++;
            }
            if ($report->status === 'ditolak') {
                $cards['ditolak']++;
            }

            $index = $this->resolveTrendIndex($trend, $mode, $reportedAt, $start);
            if ($index === null) {
                continue;
            }

            if ($this->isActiveStatus($report->status)) {
                $trend[$index]['masuk']++;
            }
            if ($report->status === 'selesai') {
                $trend[$index]['selesai']++;
            }
            if ($report->status === 'ditolak') {
                $trend[$index]['ditolak']++;
            }
        }

        $reporterDistribution = $this->buildReporterDistribution($periodReports);
        $categoryDistribution = $this->buildCategoryDistribution($periodReports);
        $availableYears = (clone $query)
            ->whereNotNull('tanggal_laporan')
            ->selectRaw('EXTRACT(YEAR FROM tanggal_laporan) AS tahun')
            ->distinct()
            ->pluck('tahun')
            ->map(fn ($value): int => (int) $value)
            ->sortDesc()
            ->values()
            ->all();

        if (! in_array($year, $availableYears, true)) {
            $availableYears[] = $year;
            rsort($availableYears);
        }

        $longMonthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        ];

        $periodLabel = match ($mode) {
            'daily' => $this->formatDateRange($start, $end),
            'weekly' => $longMonthNames[$month - 1].' '.$year,
            default => (string) $year,
        };

        return ApiResponse::success([
            'mode' => $mode,
            'period' => [
                'year' => $year,
                'month' => $month,
                'week_start' => $weekStart?->toDateString(),
                'range_label' => $periodLabel,
            ],
            'cards' => $cards,
            'trend' => $trend,
            'reporter_distribution' => $reporterDistribution,
            'reporter_total' => array_sum(array_column($reporterDistribution, 'jumlah')),
            'category_distribution' => $categoryDistribution,
            'available_years' => $availableYears,
        ], 'Statistik dashboard berhasil diambil.');
    }

    // Membentuk kerangka bucket grafik tren beserta label periodenya.
    private function buildTrendBuckets(string $mode, Carbon $start, Carbon $end): array
    {
        if ($mode === 'daily') {
            $dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
            $buckets = [];
            for ($i = 0; $i < 7; $i++) {
                $date = $start->copy()->addDays($i);
                $buckets[] = [
                    'label' => $dayNames[$i],
                    'range_label' => $this->formatShortDate($date),
                    'masuk' => 0,
                    'selesai' => 0,
                    'ditolak' => 0,
                ];
            }

            return $buckets;
        }

        if ($mode === 'weekly') {
            $weekCount = (int) ceil($end->day / 7);
            $buckets = [];
            for ($i = 0; $i < $weekCount; $i++) {
                $weekStart = $start->copy()->addDays($i * 7);
                $weekEnd = $weekStart->copy()->addDays(6);
                if ($weekEnd->greaterThan($end)) {
                    $weekEnd = $end->copy();
                }
                $buckets[] = [
                    'label' => 'Minggu ke-'.($i + 1),
                    'range_label' => $this->formatShortDate($weekStart).' – '.$this->formatShortDate($weekEnd),
                    'masuk' => 0,
                    'selesai' => 0,
                    'ditolak' => 0,
                ];
            }

            return $buckets;
        }

        $monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        $buckets = [];
        for ($month = 1; $month <= 12; $month++) {
            $buckets[] = [
                'label' => $monthNames[$month - 1],
                'range_label' => $monthNames[$month - 1].' '.$start->year,
                'masuk' => 0,
                'selesai' => 0,
                'ditolak' => 0,
            ];
        }

        return $buckets;
    }

    // Menentukan indeks bucket grafik untuk satu laporan berdasarkan tanggal laporannya.
    private function resolveTrendIndex(array $trend, string $mode, Carbon $reportedAt, Carbon $start): ?int
    {
        if ($mode === 'daily') {
            $index = (int) $start->diffInDays($reportedAt->copy()->startOfDay());

            return isset($trend[$index]) ? $index : null;
        }

        if ($mode === 'weekly') {
            $index = (int) floor(($reportedAt->day - 1) / 7);

            return isset($trend[$index]) ? $index : null;
        }

        $index = $reportedAt->month - 1;

        return isset($trend[$index]) ? $index : null;
    }

    // Menghitung distribusi dan persentase pelapor berdasarkan jabatan.
    private function buildReporterDistribution($reports): array
    {
        $userIdMap = [];
        foreach ($reports as $report) {
            if ($report->id_user !== null) {
                $userIdMap[$report->id_user] = true;
            }
        }

        $jabatanByUser = User::query()
            ->whereIn('id_users', array_keys($userIdMap))
            ->pluck('jabatan', 'id_users');

        $buckets = [
            'mahasiswa' => ['label' => 'Mahasiswa', 'jumlah' => 0],
            'dosen' => ['label' => 'Dosen', 'jumlah' => 0],
            'karyawan' => ['label' => 'Karyawan', 'jumlah' => 0],
            'lainnya' => ['label' => 'Tidak Diisi / Lainnya', 'jumlah' => 0],
        ];

        // Menghitung setiap laporan, termasuk jika pelapor yang sama melapor lebih dari 1 kali.
        $total = 0;
        foreach ($reports as $report) {
            $rawJabatan = strtolower(trim((string) ($jabatanByUser[$report->id_user] ?? '')));
            $key = array_key_exists($rawJabatan, $buckets) ? $rawJabatan : 'lainnya';

            // total perjabatan
            $buckets[$key]['jumlah']++;

            // total keseluruhan
            $total++;
        }

        $distribution = [];
        foreach ($buckets as $key => $bucket) {
            if ($key === 'lainnya' && $bucket['jumlah'] === 0) {
                continue;
            }
            $distribution[] = [
                'key' => $key,
                'label' => $bucket['label'],
                'jumlah' => $bucket['jumlah'],
                'persentase' => $total > 0 ? round(($bucket['jumlah'] / $total) * 100, 1) : 0.0,
            ];
        }

        return $distribution;
    }

    // Menghitung jumlah laporan per kategori jenis laporan.
    private function buildCategoryDistribution($reports): array
    {
        $counts = [];
        foreach ($reports as $report) {
            $counts[$report->id_jenis] = ($counts[$report->id_jenis] ?? 0) + 1;
        }

        $categories = JenisLaporan::query()
            ->orderBy('nama_jenis')
            ->get(['id_jenis', 'nama_jenis']);

        $distribution = $categories->map(fn (JenisLaporan $category): array => [
            'id_jenis' => $category->id_jenis,
            'nama_jenis' => $category->nama_jenis,
            'jumlah' => $counts[$category->id_jenis] ?? 0,
        ])->values()->all();

        usort($distribution, fn (array $a, array $b): int => $b['jumlah'] <=> $a['jumlah']);

        return $distribution;
    }

    // Mengecek apakah status laporan termasuk laporan yang masih ditangani.
    private function isActiveStatus(string $status): bool
    {
        return in_array($status, ['menunggu', 'diverifikasi', 'investigasi'], true);
    }

    // Mengubah query angka menjadi integer atau null bila tidak valid.
    private function parseIntOrNull(mixed $value): ?int
    {
        if ($value === null || ! is_numeric($value)) {
            return null;
        }

        return (int) $value;
    }

    // Mengubah query tanggal menjadi Carbon atau null bila tidak valid.
    private function parseDateOrNull(mixed $value): ?Carbon
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return null;
        }

        try {
            $date = Carbon::createFromFormat('Y-m-d', $value);
        } catch (Throwable) {
            return null;
        }

        return $date instanceof Carbon ? $date : null;
    }

    // Memastikan tahun berada pada rentang yang masuk akal.
    private function sanitizeYear(?int $year, int $fallback): int
    {
        if ($year === null || $year < 1900 || $year > 3000) {
            return $fallback;
        }

        return $year;
    }

    // Memformat rentang tanggal secara eksplisit, misalnya "14 Des – 20 Des 2026".
    private function formatDateRange(Carbon $start, Carbon $end): string
    {
        $startLabel = $this->formatShortDate($start);
        $endLabel = $this->formatShortDate($end).' '.$end->year;

        return $start->year === $end->year
            ? $startLabel.' – '.$endLabel
            : $startLabel.' '.$start->year.' – '.$endLabel;
    }

    // Memformat tanggal singkat berbahasa Indonesia, misalnya "14 Des".
    private function formatShortDate(Carbon $date): string
    {
        $monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

        return $date->day.' '.$monthNames[$date->month - 1];
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $report): JsonResponse
    {
        $report = $this->visibleReportsQuery($request)
            ->with([
                'jenis:id_jenis,nama_jenis',
                'pelapor:id_users,name,username,no_hp',
                'petugas:id_users,name,username,no_hp',
                'buktiPendukung:id_bukti,id_laporan',
                'beritaAcaraSidak:id_berita_acara,id_laporan,tanggal_sidak',
                'verifikasiLaporan.petugas:id_users,name,username',
            ])
            ->withCount('buktiPendukung')
            ->findOrFail($report);

        return ApiResponse::success(
            ['report' => $this->reportPayload($report)],
            'Detail laporan berhasil diambil.',
        );
    }

    // Mengambil daftar petugas yang dapat ditugaskan ke laporan.
    public function assignees(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'superadmin', 403);

        return ApiResponse::success([
            'users' => User::query()
                ->where('role', 'petugas')
                ->orderBy('name')
                ->get(['id_users', 'name', 'username', 'no_hp'])
                ->map(fn (User $user): array => [
                    'id_users' => $user->getKey(),
                    'name' => $user->name ?: $user->username,
                    'no_hp' => $user->no_hp,
                ]),
        ], 'Data petugas berhasil diambil.');
    }

    // Memvalidasi dan menyimpan penugasan petugas beserta notifikasi terkait.
        // Memvalidasi dan menyimpan penugasan petugas beserta notifikasi terkait.
    public function assignPetugas(Request $request, int $report): JsonResponse
    {
        abort_unless($request->user()->role === 'superadmin', 403);

        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'id_petugas' => [
                'present',
                'nullable',
                'integer',
                Rule::exists('users', 'id_users')->where('role', 'petugas'),
            ],
            'tingkat_penanganan' => ['required', Rule::in(['rendah', 'sedang', 'tinggi'])],
        ]);

        // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
        $errorResponse = DB::transaction(function () use ($report, $validated): ?JsonResponse {
            $reportRecord = Laporan::query()
                ->whereKey($report)
                ->lockForUpdate()
                ->firstOrFail();

            // Cek apakah laporan masih menunggu / belum diverifikasi
            if ((in_array($reportRecord->status, ['menunggu'], true)) || !$reportRecord->verifikasiLaporan()->exists()) {
                return ApiResponse::error(
                    'Verifikasi laporan terlebih dahulu sebelum melakukan penugasan.',
                    null,
                    422
                );
            }

            $wasAssignedTo = $reportRecord->id_petugas;
            $reportRecord->id_petugas = $validated['id_petugas'];
            if (array_key_exists('tingkat_penanganan', $validated)) {
                $reportRecord->tingkat_penanganan = $validated['tingkat_penanganan'];
            }
            $reportRecord->save();

            if ($validated['id_petugas']
                && (int) $validated['id_petugas'] !== (int) $wasAssignedTo) {
                $ticketNumber = 'SPN-'.str_pad((string) $reportRecord->id_laporan, 6, '0', STR_PAD_LEFT);
                Notifikasi::query()->create([
                    'id_users' => $validated['id_petugas'],
                    'id_laporan' => $reportRecord->id_laporan,
                    'judul' => 'Laporan ditugaskan kepada Anda',
                    'pesan' => "Laporan {$ticketNumber} ditugaskan kepada Anda untuk ditindaklanjuti.",
                    'status_baca' => false,
                    'tanggal' => now(),
                ]);
            }

            return null;
        });

        if ($errorResponse instanceof JsonResponse) {
            return $errorResponse;
        }

        $report = Laporan::query()
            ->with([
                'jenis:id_jenis,nama_jenis',
                'pelapor:id_users,name,username',
                'petugas:id_users,name,username,no_hp',
                'buktiPendukung:id_bukti,id_laporan',
                'beritaAcaraSidak:id_berita_acara,id_laporan,tanggal_sidak',
                'verifikasiLaporan.petugas:id_users,name,username',
            ])
            ->withCount('buktiPendukung')
            ->findOrFail($report);

        return ApiResponse::success(
            ['report' => $this->reportPayload($report)],
            'Penugasan petugas berhasil diperbarui.',
        );
    }


    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $report): JsonResponse
    {
        $user = $request->user();
        $report = $this->visibleReportsQuery($request)->findOrFail($report);

        $rules = [
            'status' => ['sometimes', 'required', Rule::in(['menunggu', 'diverifikasi', 'investigasi', 'selesai', 'ditolak'])],
            'catatan_pelapor' => ['required_with:status', 'string', 'max:5000'],
            'catatan_petugas' => ['nullable', 'string', 'max:5000'],
        ];

        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate($rules);

        // Hanya superadmin yang boleh mengubah status menjadi 'diverifikasi' atau 'ditolak'
        if (in_array($validated['status'] ?? null, ['diverifikasi', 'ditolak'], true) && $user->role !== 'superadmin') {
            abort(403);
        }

        if (! array_key_exists('status', $validated)
            && (array_key_exists('catatan_pelapor', $validated)
                || array_key_exists('catatan_petugas', $validated))) {
            return ApiResponse::error('Catatan hanya dapat disimpan bersama perubahan status.', null, 422);
        }
        if ($validated === []) {
            return ApiResponse::error('Tidak ada perubahan yang dikirim.', null, 422);
        }

        $missingBeritaAcara = false;
        $invalidStatusTransition = false;

        // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
        DB::transaction(function () use ($request, $report, $validated, $user, &$missingBeritaAcara, &$invalidStatusTransition): void {
            $report = $this->visibleReportsQuery($request)
                ->whereKey($report->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $requestedStatus = $validated['status'] ?? null;
            if ($requestedStatus !== null && $requestedStatus !== $report->status) {
                if ($report->status === 'selesai') {
                    // Laporan yang sudah selesai dapat diubah lagi
                    $invalidStatusTransition = false;
                } elseif ($requestedStatus === 'ditolak') {
                    $invalidStatusTransition = in_array($report->status, ['selesai', 'ditolak'], true);
                } elseif ($report->status === 'ditolak') {
                    // Status 'ditolak' dapat dipulihkan ke 'diverifikasi' atau 'investigasi'
                    $invalidStatusTransition = ! in_array($requestedStatus, ['diverifikasi', 'investigasi'], true);
                } else {
                    $statusProgression = ['menunggu', 'diverifikasi', 'investigasi', 'selesai'];
                    $currentStatusIndex = array_search($report->status, $statusProgression, true);

                    $nextStatus = $currentStatusIndex === false
                        ? null
                        : ($statusProgression[$currentStatusIndex + 1] ?? null);

                    $previousStatus = ($currentStatusIndex !== false && $currentStatusIndex > 0)
                        ? ($statusProgression[$currentStatusIndex - 1] ?? null)
                        : null;

                    $allowedStatuses = [$nextStatus];

                    // Superadmin diizinkan mundur 1 tahap (kecuali kembali ke 'menunggu')
                    if ($user->role === 'superadmin' && $previousStatus !== 'menunggu') {
                        $allowedStatuses[] = $previousStatus;
                    }

                    $invalidStatusTransition = ! in_array($requestedStatus, array_filter($allowedStatuses), true);
                }

                if ($invalidStatusTransition) {
                    return;
                }
            }

            if (($validated['status'] ?? null) === 'selesai'
                && ! $report->beritaAcaraSidak()->exists()) {
                $missingBeritaAcara = true;

                return;
            }

            if (array_key_exists('status', $validated)) {
                $report->status = $validated['status'];
            }
            $report->save();

            if (array_key_exists('status', $validated)) {
                VerifikasiLaporan::query()->create([
                    'id_laporan' => $report->id_laporan,
                    'id_user' => $user->getKey(),
                    'status_verifikasi' => $validated['status'],
                    'catatan_pelapor' => $validated['catatan_pelapor'],
                    'catatan_petugas' => $validated['catatan_petugas'] ?? null,
                    'tanggal_verifikasi' => now(),
                ]);
            }            
        });

        if ($invalidStatusTransition) {
            return ApiResponse::error(
                'Perpindahan status laporan tidak valid atau melompati tahapan.',
                null,
                422,
            );
        }

        if ($missingBeritaAcara) {
            return ApiResponse::error(
                'Berita Acara wajib dibuat terlebih dahulu sebelum menyelesaikan laporan.',
                null,
                422,
            );
        }

        $report = $this->visibleReportsQuery($request)
            ->with([
                'jenis:id_jenis,nama_jenis',
                'pelapor:id_users,name,username',
                'petugas:id_users,name,username,no_hp',
                'buktiPendukung:id_bukti,id_laporan',
                'beritaAcaraSidak:id_berita_acara,id_laporan,tanggal_sidak',
                'verifikasiLaporan.petugas:id_users,name,username',
            ])
            ->withCount('buktiPendukung')
            ->findOrFail($report->getKey());

        return ApiResponse::success(
            ['report' => $this->reportPayload($report)],
            'Laporan berhasil diperbarui.',
        );
    }

    // Mengambil laporan terbaru milik pengguna yang sedang masuk beserta ringkasannya.
    public function myLatestReport(Request $request): JsonResponse
    {
        $reports = Laporan::query()
            ->where('id_user', $request->user()->getKey())
            ->with([
                'jenis:id_jenis,nama_jenis',
                'buktiPendukung:id_bukti,id_laporan',
                'verifikasiLaporan.petugas:id_users,name,username',
            ])
            ->withCount('buktiPendukung')
            ->latest('tanggal_laporan')
            ->get();

        $report = $reports->first();
        $summary = [
            'total' => $reports->count(),
            'in_process' => $reports->whereIn('status', ['menunggu', 'diverifikasi', 'investigasi'])->count(),
            'denied' => $reports->where('status', 'ditolak')->count(),
            'completed' => $reports->where('status', 'selesai')->count(),
        ];

        return ApiResponse::success([
            'summary' => $summary,
            'reports' => $reports->map(fn (Laporan $item): array => [
                'id_laporan' => $item->id_laporan,
                'kategori' => $item->jenis->nama_jenis,
                'status' => $item->status,
                'tanggal_laporan' => $item->tanggal_laporan,
            ])->values(),
            'report' => $report ? [
                'id_laporan' => $report->id_laporan,
                'kategori' => $report->jenis->nama_jenis,
                'deskripsi_kejadian' => $report->deskripsi_kejadian,
                'nama_tempat' => $report->nama_tempat,
                'detail_tempat' => $report->detail_tempat,
                'waktu_kejadian' => $report->waktu_kejadian,
                'status' => $report->status,
                'tanggal_laporan' => $report->tanggal_laporan,
                'bukti_pendukung_count' => $report->bukti_pendukung_count,
                'bukti_pendukung' => $report->buktiPendukung
                    ->map(fn (BuktiPendukung $evidence): array => [
                        'id_bukti' => $evidence->id_bukti,
                    ])
                    ->values(),
                'riwayat_verifikasi' => $report->verifikasiLaporan
                    ->map(fn (VerifikasiLaporan $verification): array => [
                        'status_verifikasi' => $verification->status_verifikasi,
                        'tanggal_verifikasi' => $verification->tanggal_verifikasi->toIso8601String(),
                        'petugas' => $verification->petugas->name ?: $verification->petugas->username,
                        'catatan_pelapor' => $verification->catatan_pelapor,
                    ])
                    ->values(),
            ] : null,
        ], 'Status laporan berhasil diambil.');
    }

    // Mengirim bukti laporan setelah memastikan keterkaitan dan hak aksesnya.
    public function showEvidence(Request $request, int $evidence): StreamedResponse
    {
        $user = $request->user();
        $file = BuktiPendukung::query()
            ->whereKey($evidence)
            ->whereHas('laporan', function (Builder $query) use ($user): void {
                if ($user->role === 'superadmin') {
                    return;
                }

                $query->where(
                    $user->role === 'petugas' ? 'id_petugas' : 'id_user',
                    $user->getKey(),
                );
            })
            ->firstOrFail();

        abort_unless(Storage::disk('local')->exists($file->file_path), 404);

        return MediaResponse::fromLocalDisk($request, $file->file_path, noStore: true);
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'category' => ['required', 'string', 'exists:jenis_laporan,nama_jenis'],
            'description' => ['required', 'string', 'max:2000'],
            'dateTime' => ['required', 'date'],
            'zone' => ['required', 'string', 'max:100'],
            'specificLocation' => ['nullable', 'string', 'min:10', 'max:150'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,heic,heif', 'extensions:jpg,jpeg,png,heic,heif', 'max:10240'],
        ]);

        $jenis = JenisLaporan::query()
            ->where('nama_jenis', $validated['category'])
            ->firstOrFail();
        $userId = $request->user()->getKey();
        $storedPath = null;

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            $report = DB::transaction(function () use ($request, $validated, $jenis, $userId, &$storedPath): Laporan {
                $report = Laporan::query()->create([
                    'id_user' => $userId,
                    'id_jenis' => $jenis->id_jenis,
                    'deskripsi_kejadian' => $validated['description'],
                    'nama_tempat' => $validated['zone'],
                    'detail_tempat' => $validated['specificLocation'] ?? null,
                    'waktu_kejadian' => $validated['dateTime'],
                    'status' => 'menunggu',
                    'tanggal_laporan' => now(),
                ]);

                if ($request->hasFile('attachment')) {
                    $file = $request->file('attachment');
                    $storedPath = $this->storeEvidence($file);

                    BuktiPendukung::query()->create([
                        'id_laporan' => $report->id_laporan,
                        'file_path' => $storedPath,
                        'tanggal_upload' => now(),
                    ]);
                }

                $ticketNumber = 'SPN-'.str_pad((string) $report->id_laporan, 6, '0', STR_PAD_LEFT);
                $notifications = [[
                    'id_users' => $userId,
                    'id_laporan' => $report->id_laporan,
                    'judul' => 'Laporan berhasil dikirim',
                    'pesan' => "Laporan {$ticketNumber} telah diterima dan menunggu peninjauan.",
                    'status_baca' => false,
                    'tanggal' => now(),
                ]];

                foreach (User::query()->where('role', 'superadmin')->pluck('id_users') as $recipientId) {
                    $notifications[] = [
                        'id_users' => $recipientId,
                        'id_laporan' => $report->id_laporan,
                        'judul' => 'Laporan baru memerlukan tindakan',
                        'pesan' => "Laporan {$ticketNumber} di {$report->nama_tempat} menunggu peninjauan.",
                        'status_baca' => false,
                        'tanggal' => now(),
                    ];
                }

                Notifikasi::query()->insert($notifications);

                return $report;
            });
        } catch (Throwable $exception) {
            if ($storedPath) {
                Storage::disk('local')->delete($storedPath);
            }

            throw $exception;
        }

        return ApiResponse::success([
            'report' => [
                'id_laporan' => $report->id_laporan,
                'status' => $report->status,
                'tanggal_laporan' => $report->tanggal_laporan,
            ],
        ], 'Laporan berhasil dikirim.', 201);
    }

    // Menyimpan berkas bukti laporan pada penyimpanan media.
    private function storeEvidence(UploadedFile $file): string
    {
        $extension = strtolower($file->getClientOriginalExtension());

        if (in_array($extension, ['heic', 'heif'], true)) {
            return $this->storeHeicEvidenceAsJpeg($file, $extension);
        }

        $storedPath = $file->storeAs(
            'reports/evidence',
            Str::uuid().'.'.$file->extension(),
            'local',
        );

        if (! $storedPath) {
            throw new RuntimeException('Lampiran laporan gagal disimpan.');
        }

        return $storedPath;
    }

    // Menyimpan heic evidence as jpeg dan menjaga catatan file terkait.
    private function storeHeicEvidenceAsJpeg(UploadedFile $file, string $extension): string
    {
        if (! extension_loaded('imagick')) {
            throw new RuntimeException('Imagick is required to convert HEIC/HEIF evidence.');
        }

        if (Imagick::queryFormats(strtoupper($extension)) === []) {
            throw new RuntimeException('Imagick does not support the uploaded HEIC/HEIF format.');
        }

        $image = new Imagick;

        try {
            $image->readImage($file->getRealPath().'[0]');
            $image->setImageFormat('jpeg');
            $image->setImageCompression(Imagick::COMPRESSION_JPEG);
            $image->setImageCompressionQuality(85);
            $image->stripImage();

            $jpegContent = $image->getImageBlob();
            if ($jpegContent === '') {
                throw ValidationException::withMessages([
                    'attachment' => 'Foto HEIC/HEIF tidak dapat dibuka atau dikonversi.',
                ]);
            }

            $storedPath = 'reports/evidence/'.Str::uuid().'.jpg';
            $stored = Storage::disk('local')->put($storedPath, $jpegContent);

            if (! $stored) {
                Storage::disk('local')->delete($storedPath);
                throw new RuntimeException('Lampiran laporan gagal disimpan.');
            }

            return $storedPath;
        } catch (ImagickException) {
            throw ValidationException::withMessages([
                'attachment' => 'Foto HEIC/HEIF tidak dapat dibuka atau dikonversi.',
            ]);
        } finally {
            $image->clear();
        }
    }

    // Mengambil notifikasi yang dapat dilihat pengguna saat ini.
    public function notifications(Request $request): JsonResponse
    {
        $notifications = Notifikasi::query()
            ->where('id_users', $request->user()->getKey())
            ->latest('tanggal')
            ->limit(30)
            ->get();

        return ApiResponse::success([
            'notifications' => $notifications->map(fn (Notifikasi $notification): array => [
                'id_notifikasi' => $notification->id_notifikasi,
                'id_laporan' => $notification->id_laporan,
                'judul' => $notification->judul,
                'pesan' => $notification->pesan,
                'status_baca' => $notification->status_baca,
                'tanggal' => $notification->tanggal->toIso8601String(),
            ])->values(),
            'unread_count' => $notifications->where('status_baca', false)->count(),
        ], 'Notifikasi berhasil diambil.');
    }

    // Menandai notifikasi pengguna sebagai telah dibaca.
    public function markNotificationsAsRead(Request $request): JsonResponse
    {
        Notifikasi::query()
            ->where('id_users', $request->user()->getKey())
            ->where('status_baca', false)
            ->update(['status_baca' => true]);

        return ApiResponse::success(null, 'Notifikasi telah ditandai dibaca.');
    }

    // Membatasi query laporan pada data yang boleh dilihat pengguna.
    private function visibleReportsQuery(Request $request): Builder
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['superadmin', 'petugas'], true), 403);

        $query = Laporan::query();
        if ($user->role === 'petugas') {
            $query->where('id_petugas', $user->getKey());
        }

        return $query;
    }

    // Menyusun detail laporan dan relasi yang ditampilkan pada response API.
    private function reportPayload(Laporan $report): array
    {
        $payload = [
            'id_laporan' => $report->id_laporan,
            'idTiket' => 'SPN-'.str_pad((string) $report->id_laporan, 6, '0', STR_PAD_LEFT),
            'pelapor' => $report->pelapor->name ?: $report->pelapor->username,
            'no_hp' => $report->pelapor->no_hp ?: $report->pelapor->no_hp,
            'kategori' => $report->jenis->nama_jenis,
            'lokasi' => $report->nama_tempat.' — '.$report->detail_tempat,
            'waktu' => $report->tanggal_laporan->toIso8601String(),
            'waktu_kejadian' => $report->waktu_kejadian->toIso8601String(),
            'deskripsi_kejadian' => $report->deskripsi_kejadian,
            'status' => $report->status,
            'id_petugas' => $report->id_petugas,
            'tingkat_penanganan' => $report->tingkat_penanganan,
            'petugas' => $report->petugas?->name ?: $report->petugas?->username,
            'bukti_pendukung_count' => $report->bukti_pendukung_count,
            'bukti_pendukung' => $report->buktiPendukung
                ->map(fn (BuktiPendukung $evidence): array => [
                    'id_bukti' => $evidence->id_bukti,
                ])
                ->values(),
            'riwayat_verifikasi' => $report->relationLoaded('verifikasiLaporan')
                ? $report->verifikasiLaporan
                    ->map(fn (VerifikasiLaporan $verification): array => $this->verificationPayload($verification))
                    ->values()
                : [],
        ];

        if ($report->petugas && array_key_exists('no_hp', $report->petugas->getAttributes())) {
            $payload['petugas_no_hp'] = $report->petugas->no_hp;
        }

        if ($report->relationLoaded('beritaAcaraSidak')) {
            $payload['berita_acara_sidak'] = $report->beritaAcaraSidak
                ->map(fn ($inspection): array => [
                    'id_berita_acara' => $inspection->id_berita_acara,
                    'tanggal_sidak' => $inspection->tanggal_sidak->toDateString(),
                ])
                ->values();
        }

        return $payload;
    }

    // Menyusun riwayat verifikasi untuk response API.
    private function verificationPayload(VerifikasiLaporan $verification): array
    {
        return [
            'status_verifikasi' => $verification->status_verifikasi,
            'tanggal_verifikasi' => $verification->tanggal_verifikasi->toIso8601String(),
            'petugas' => $verification->petugas?->name ?: $verification->petugas?->username,
            'catatan_pelapor' => $verification->catatan_pelapor,
            'catatan_petugas' => $verification->catatan_petugas,
        ];
    }
}
