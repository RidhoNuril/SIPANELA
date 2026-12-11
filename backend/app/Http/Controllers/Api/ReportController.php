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
        DB::transaction(function () use ($report, $validated): void {
            $reportRecord = Laporan::query()
                ->whereKey($report)
                ->lockForUpdate()
                ->firstOrFail();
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
        });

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
        if (! array_key_exists('status', $validated)
            && (array_key_exists('catatan_pelapor', $validated)
                || array_key_exists('catatan_petugas', $validated))) {
            return ApiResponse::error('Catatan hanya dapat disimpan bersama perubahan status.', null, 422);
        }
        if ($validated === []) {
            return ApiResponse::error('Tidak ada perubahan yang dikirim.', null, 422);
        }

        $missingBeritaAcara = false;
        // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
        DB::transaction(function () use ($request, $report, $validated, $user, &$missingBeritaAcara): void {
            $report = $this->visibleReportsQuery($request)
                ->whereKey($report->getKey())
                ->lockForUpdate()
                ->firstOrFail();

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
            'specificLocation' => ['required', 'string', 'min:10', 'max:150'],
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
                    'detail_tempat' => $validated['specificLocation'],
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
