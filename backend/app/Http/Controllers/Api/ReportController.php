<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BuktiPendukung;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\Notifikasi;
use App\Models\User;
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
    public function index(Request $request): JsonResponse
    {
        $reports = $this->visibleReportsQuery($request)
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

    public function show(Request $request, int $report): JsonResponse
    {
        $report = $this->visibleReportsQuery($request)
            ->with([
                'jenis:id_jenis,nama_jenis',
                'pelapor:id_users,name,username,no_hp',
                'petugas:id_users,name,username',
                'buktiPendukung:id_bukti,id_laporan',
            ])
            ->withCount('buktiPendukung')
            ->findOrFail($report);

        return ApiResponse::success(
            ['report' => $this->reportPayload($report)],
            'Detail laporan berhasil diambil.',
        );
    }

    public function assignees(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'superadmin', 403);

        return ApiResponse::success([
            'users' => User::query()
                ->where('role', 'petugas')
                ->orderBy('name')
                ->get(['id_users', 'name', 'username'])
                ->map(fn (User $user): array => [
                    'id_users' => $user->getKey(),
                    'name' => $user->name ?: $user->username,
                ]),
        ], 'Data petugas berhasil diambil.');
    }

    public function update(Request $request, int $report): JsonResponse
    {
        $user = $request->user();
        $report = $this->visibleReportsQuery($request)->findOrFail($report);

        $rules = [
            'status' => ['sometimes', 'required', Rule::in(['menunggu', 'diverifikasi', 'investigasi', 'selesai', 'ditolak'])],
            'catatan_penanganan' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'hasil_akhir' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ];

        $rules['id_petugas'] = $user->role === 'superadmin'
            ? ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id_users')->where('role', 'petugas')]
            : ['prohibited'];

        $validated = $request->validate($rules);
        if ($validated === []) {
            return ApiResponse::error('Tidak ada perubahan yang dikirim.', null, 422);
        }

        $wasAssignedTo = $report->id_petugas;
        $report->fill($validated)->save();

        if (array_key_exists('id_petugas', $validated)
            && $validated['id_petugas']
            && (int) $validated['id_petugas'] !== (int) $wasAssignedTo) {
            $ticketNumber = 'SPN-'.str_pad((string) $report->id_laporan, 6, '0', STR_PAD_LEFT);
            Notifikasi::query()->create([
                'id_users' => $validated['id_petugas'],
                'id_laporan' => $report->id_laporan,
                'judul' => 'Laporan ditugaskan kepada Anda',
                'pesan' => "Laporan {$ticketNumber} ditugaskan kepada Anda untuk ditindaklanjuti.",
                'status_baca' => false,
                'tanggal' => now(),
            ]);
        }

        $report->load([
            'jenis:id_jenis,nama_jenis',
            'pelapor:id_users,name,username',
            'petugas:id_users,name,username',
            'buktiPendukung:id_bukti,id_laporan',
        ])->loadCount('buktiPendukung');

        return ApiResponse::success(
            ['report' => $this->reportPayload($report)],
            'Laporan berhasil diperbarui.',
        );
    }

    public function myLatestReport(Request $request): JsonResponse
    {
        $reports = Laporan::query()
            ->where('id_user', $request->user()->getKey())
            ->with([
                'jenis:id_jenis,nama_jenis',
                'buktiPendukung:id_bukti,id_laporan',
            ])
            ->withCount('buktiPendukung')
            ->latest('tanggal_laporan')
            ->get();

        $report = $reports->first();
        $summary = [
            'total' => $reports->count(),
            'in_process' => $reports->whereIn('status', ['menunggu', 'diverifikasi', 'investigasi'])->count(),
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
            ] : null,
        ], 'Status laporan berhasil diambil.');
    }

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

    public function store(Request $request): JsonResponse
    {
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

        if (!$storedPath) {
            throw new RuntimeException('Lampiran laporan gagal disimpan.');
        }

        return $storedPath;
    }

    private function storeHeicEvidenceAsJpeg(UploadedFile $file, string $extension): string
    {
        if (!extension_loaded('imagick')) {
            throw new RuntimeException('Imagick is required to convert HEIC/HEIF evidence.');
        }

        if (Imagick::queryFormats(strtoupper($extension)) === []) {
            throw new RuntimeException('Imagick does not support the uploaded HEIC/HEIF format.');
        }

        $image = new Imagick();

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

            if (!$stored) {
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

    public function markNotificationsAsRead(Request $request): JsonResponse
    {
        Notifikasi::query()
            ->where('id_users', $request->user()->getKey())
            ->where('status_baca', false)
            ->update(['status_baca' => true]);

        return ApiResponse::success(null, 'Notifikasi telah ditandai dibaca.');
    }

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

    private function reportPayload(Laporan $report): array
    {
        return [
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
            'petugas' => $report->petugas?->name ?: $report->petugas?->username,
            'detail' => $report->catatan_penanganan,
            'hasilAkhir' => $report->hasil_akhir,
            'bukti_pendukung_count' => $report->bukti_pendukung_count,
            'bukti_pendukung' => $report->buktiPendukung
                ->map(fn (BuktiPendukung $evidence): array => [
                    'id_bukti' => $evidence->id_bukti,
                ])
                ->values(),
        ];
    }
}
