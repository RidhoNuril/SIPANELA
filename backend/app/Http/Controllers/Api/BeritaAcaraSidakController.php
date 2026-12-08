<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeritaAcaraSidak;
use App\Models\Laporan;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class BeritaAcaraSidakController extends Controller
{
    private const LIST_FIELDS = ['anggota_sidak', 'barang_bukti', 'saksi'];

    private const HEIC_MIME_TYPES = [
        'image/heic',
        'image/heif',
        'image/heic-sequence',
        'image/heif-sequence',
    ];

    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        $inspections = $this->visibleInspectionsQuery($request)
            ->with(['laporan:id_laporan,nama_tempat,detail_tempat', 'pembuat:id_users,name,username'])
            ->latest('tanggal_sidak')
            ->latest('id_berita_acara')
            ->get();

        return ApiResponse::success([
            'berita_acara' => $inspections->map(fn (BeritaAcaraSidak $inspection): array => $this->payload($inspection)),
        ], 'Data berita acara sidak berhasil diambil.');
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $inspection): JsonResponse
    {
        $inspection = $this->visibleInspectionsQuery($request)
            ->with(['laporan:id_laporan,nama_tempat,detail_tempat', 'pembuat:id_users,name,username'])
            ->findOrFail($inspection);

        return ApiResponse::success([
            'berita_acara' => $this->payload($inspection),
        ], 'Detail berita acara sidak berhasil diambil.');
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        $this->authorizeStaff($request);
        $validated = $this->validatedInput($request);
        $report = $this->findVisibleReport($request, $validated['id_laporan'] ?? null);
        $storedPaths = [];

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            $inspection = DB::transaction(function () use ($request, $validated, $report, &$storedPaths): BeritaAcaraSidak {
                $inspection = BeritaAcaraSidak::query()->create([
                    ...$validated,
                    'id_laporan' => $report?->id_laporan,
                    'id_pembuat' => $request->user()->getKey(),
                    'foto_hasil' => $this->storePhotos($request, $storedPaths),
                ]);

                return $inspection->load(['laporan:id_laporan,nama_tempat,detail_tempat', 'pembuat:id_users,name,username']);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('local')->delete($storedPaths);
            }

            throw $exception;
        }

        return ApiResponse::success([
            'berita_acara' => $this->payload($inspection),
        ], 'Berita acara sidak berhasil dibuat.', 201);
    }

    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $inspection): JsonResponse
    {
        $inspection = $this->visibleInspectionsQuery($request)->findOrFail($inspection);
        $existingPhotos = $inspection->foto_hasil ?? [];
        $deletedPhotoIndexes = $this->validatedPhotoDeletions($request, $existingPhotos);
        $remainingPhotoCount = count($existingPhotos) - count($deletedPhotoIndexes);
        $validated = $this->validatedInput($request, max(0, 5 - $remainingPhotoCount));
        $report = $this->findVisibleReport(
            $request,
            $validated['id_laporan'] ?? null,
            $inspection->id_laporan,
        );
        $storedPaths = [];
        $deletedPaths = [];

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            $inspection = DB::transaction(function () use (
                $request,
                $validated,
                $report,
                $inspection,
                $existingPhotos,
                $deletedPhotoIndexes,
                &$storedPaths,
                &$deletedPaths,
            ): BeritaAcaraSidak {
                $indexesToDelete = array_flip($deletedPhotoIndexes);
                $deletedPaths = array_values(array_intersect_key($existingPhotos, $indexesToDelete));
                $photos = array_merge(
                    array_values(array_diff_key($existingPhotos, $indexesToDelete)),
                    $this->storePhotos($request, $storedPaths),
                );

                $inspection->fill([
                    ...$validated,
                    'id_laporan' => $report?->id_laporan,
                    'foto_hasil' => $photos,
                ])->save();

                return $inspection->load(['laporan:id_laporan,nama_tempat,detail_tempat', 'pembuat:id_users,name,username']);
            });
        } catch (Throwable $exception) {
            if ($storedPaths !== []) {
                Storage::disk('local')->delete($storedPaths);
            }

            throw $exception;
        }

        if ($deletedPaths !== []) {
            if (! Storage::disk('local')->delete($deletedPaths)) {
                throw new RuntimeException('Foto sidak yang ditandai tidak berhasil dihapus dari penyimpanan.');
            }
        }

        return ApiResponse::success([
            'berita_acara' => $this->payload($inspection),
        ], 'Berita acara sidak berhasil diperbarui.');
    }

    // Menghapus data yang dipilih sesuai izin pengguna dan mengembalikan response API.
    public function destroy(Request $request, int $inspection): JsonResponse
    {
        $inspection = $this->visibleInspectionsQuery($request)->findOrFail($inspection);
        abort_if(
            $inspection->suratKasus()->exists(),
            409,
            'Berita acara tidak dapat dihapus karena memiliki surat kasus.',
        );
        $photoPaths = $inspection->foto_hasil ?? [];

        // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
        DB::transaction(fn () => $inspection->delete());

        if ($photoPaths !== []) {
            Storage::disk('local')->delete($photoPaths);
        }

        return ApiResponse::success(null, 'Berita acara sidak berhasil dihapus.');
    }

    // Mengirim foto berita acara atau surat setelah pemeriksaan akses.
    public function showPhoto(Request $request, int $inspection, int $photo): StreamedResponse
    {
        $record = $this->visibleInspectionsQuery($request)->findOrFail($inspection);
        $path = $record->foto_hasil[$photo] ?? null;

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, [
            'Content-Disposition' => 'inline; filename="'.basename($path).'"',
            'Content-Type' => Storage::disk('local')->mimeType($path) ?: 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    // Menerapkan aturan validasi dan menyiapkan data yang boleh diproses.
    private function validatedInput(Request $request, int $maxPhotos = 5): array
    {
        $input = [];
        foreach (self::LIST_FIELDS as $field) {
            $value = $request->input($field);
            if (is_string($value)) {
                $decoded = json_decode($value, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $input[$field] = $decoded;
                }
            }
        }
        $request->merge($input);

        // Memastikan bentuk dan batas input sebelum data diproses.
        return $request->validate([
            'id_laporan' => ['nullable', 'integer', Rule::exists('laporan', 'id_laporan')],
            'tanggal_sidak' => ['required', 'date_format:Y-m-d'],
            'waktu_sidak' => ['required', 'date_format:H:i'],
            'lokasi_sidak' => ['required', 'string', 'max:255'],
            'anggota_sidak' => ['required', 'array', 'min:1'],
            'anggota_sidak.*' => ['required', 'string', 'max:150'],
            'pihak_ditemui' => ['required', 'string', 'max:150'],
            'kontak_pihak' => ['nullable', 'string', 'max:30'],
            'uraian_temuan' => ['required', 'string', 'max:10000'],
            'barang_bukti' => ['present', 'array'],
            'barang_bukti.*' => ['required', 'string', 'max:255'],
            'saksi' => ['present', 'array'],
            'saksi.*' => ['required', 'string', 'max:150'],
            'tingkat_pelanggaran' => ['required', Rule::in(['ringan', 'sedang', 'berat'])],
            'foto_hasil' => ['sometimes', 'array', 'max:'.$maxPhotos],
            'foto_hasil.*' => [
                'file',
                'max:10240',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! $value instanceof UploadedFile) {
                        $fail('Foto harus berupa berkas yang valid.');

                        return;
                    }

                    $mimeType = strtolower((string) $value->getMimeType());
                    if (
                        in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp'], true)
                        || $this->isHeicPhoto($value)
                    ) {
                        return;
                    }

                    $fail('Foto harus berformat JPG, PNG, WEBP, HEIC, atau HEIF.');
                },
            ],
        ]);
    }

    // Memvalidasi indeks foto yang diminta untuk dihapus.
    private function validatedPhotoDeletions(Request $request, array $existingPhotos): array
    {
        $input = $request->input('foto_hasil_hapus', []);
        if (is_string($input)) {
            $decoded = json_decode($input, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $input = $decoded;
            }
        }

        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = Validator::make(
            ['foto_hasil_hapus' => $input],
            [
                'foto_hasil_hapus' => ['sometimes', 'array'],
                'foto_hasil_hapus.*' => [
                    'required',
                    'integer',
                    'distinct',
                    Rule::in(array_keys($existingPhotos)),
                ],
            ],
        )->validate();

        return array_map('intval', $validated['foto_hasil_hapus'] ?? []);
    }

    // Mencari laporan yang terlihat oleh pemohon sebelum operasi dilanjutkan.
    private function findVisibleReport(Request $request, mixed $reportId, ?int $existingReportId = null): ?Laporan
    {
        if (! $reportId) {
            return null;
        }

        $query = Laporan::query()->whereKey($reportId);
        if ($request->user()->role === 'petugas' && (int) $reportId !== (int) $existingReportId) {
            $query->where('id_petugas', $request->user()->getKey());
        }

        return $query->firstOrFail();
    }

    // Memastikan pemohon memiliki peran petugas yang diizinkan.
    private function authorizeStaff(Request $request): void
    {
        abort_unless(in_array($request->user()->role, ['superadmin', 'petugas'], true), 403);
    }

    // Menyimpan foto dan mencatat lokasinya untuk penanganan kegagalan transaksi.
    private function storePhotos(Request $request, array &$storedPaths): array
    {
        $paths = [];
        foreach ($request->file('foto_hasil', []) as $photo) {
            if ($this->isHeicPhoto($photo)) {
                $path = 'field-inspections/'.Str::uuid().'.jpg';
                $stored = Storage::disk('local')->put($path, $this->convertHeicToJpeg($photo->getRealPath()));
                if (! $stored) {
                    throw new RuntimeException('Foto hasil sidak gagal disimpan.');
                }

                $storedPaths[] = $path;
                $paths[] = $path;

                continue;
            } else {
                $path = $photo->storeAs(
                    'field-inspections',
                    Str::uuid().'.'.$photo->extension(),
                    'local',
                );
            }

            if (! $path) {
                throw new RuntimeException('Foto hasil sidak gagal disimpan.');
            }

            $storedPaths[] = $path;
            $paths[] = $path;
        }

        return $paths;
    }

    // Menentukan apakah heic photo memenuhi kondisi yang berlaku.
    private function isHeicPhoto(UploadedFile $photo): bool
    {
        if (in_array(strtolower((string) $photo->getMimeType()), self::HEIC_MIME_TYPES, true)) {
            return true;
        }

        $header = file_get_contents($photo->getRealPath(), false, null, 0, 64);
        if (! is_string($header) || strlen($header) < 12 || substr($header, 4, 4) !== 'ftyp') {
            return false;
        }

        $brands = [substr($header, 8, 4)];
        for ($offset = 16; $offset + 4 <= strlen($header); $offset += 4) {
            $brands[] = substr($header, $offset, 4);
        }

        return array_intersect(
            ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1'],
            $brands,
        ) !== [];
    }

    // Mengonversi foto HEIC/HEIF ke JPEG dan melaporkan dukungan server yang belum tersedia.
    private function convertHeicToJpeg(string $sourcePath): string
    {
        if (! class_exists(\Imagick::class)) {
            throw ValidationException::withMessages([
                'foto_hasil' => ['Server belum dikonfigurasi untuk memproses foto HEIC/HEIF. Hubungi administrator untuk mengaktifkan Imagick dan dukungan libheif.'],
            ]);
        }

        try {
            $formats = array_merge(
                \Imagick::queryFormats('HEIC'),
                \Imagick::queryFormats('HEIF'),
            );
            if ($formats === []) {
                throw ValidationException::withMessages([
                    'foto_hasil' => ['Server belum memiliki dukungan HEIC/HEIF. Hubungi administrator untuk mengaktifkan delegate libheif pada ImageMagick.'],
                ]);
            }

            $image = new \Imagick($sourcePath);
            if ($image->getNumberImages() < 1) {
                throw ValidationException::withMessages([
                    'foto_hasil' => ['Foto HEIC/HEIF tidak berisi gambar yang dapat diproses.'],
                ]);
            }

            $image->setIteratorIndex(0);
            $image->autoOrient();
            $image->setImageFormat('jpeg');
            $image->setImageCompressionQuality(85);

            $jpeg = $image->getImageBlob();
            if ($jpeg === '') {
                throw ValidationException::withMessages([
                    'foto_hasil' => ['Konversi foto HEIC/HEIF menghasilkan gambar kosong.'],
                ]);
            }

            return $jpeg;
        } catch (\ImagickException $exception) {
            throw ValidationException::withMessages([
                'foto_hasil' => ['Foto HEIC/HEIF gagal dikonversi ke JPEG. Pastikan file tidak rusak dan dukungan libheif aktif pada server.'],
            ]);
        }
    }

    // Membatasi query berita acara pada data yang boleh dilihat pengguna.
    private function visibleInspectionsQuery(Request $request): Builder
    {
        $user = $request->user();
        $this->authorizeStaff($request);

        $query = BeritaAcaraSidak::query();
        if ($user->role === 'petugas') {
            $query->where('id_pembuat', $user->getKey());
        }

        return $query;
    }

    // Menyusun data model dan relasi ke format response API.
    private function payload(BeritaAcaraSidak $inspection): array
    {
        return [
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_laporan' => $inspection->id_laporan,
            'idTiket' => $inspection->id_laporan
                ? 'SPN-'.str_pad((string) $inspection->id_laporan, 6, '0', STR_PAD_LEFT)
                : null,
            'tanggal_sidak' => $inspection->tanggal_sidak->format('Y-m-d'),
            'waktu_sidak' => substr((string) $inspection->waktu_sidak, 0, 5),
            'lokasi_sidak' => $inspection->lokasi_sidak,
            'anggota_sidak' => $inspection->anggota_sidak,
            'pihak_ditemui' => $inspection->pihak_ditemui,
            'kontak_pihak' => $inspection->kontak_pihak,
            'uraian_temuan' => $inspection->uraian_temuan,
            'barang_bukti' => $inspection->barang_bukti,
            'saksi' => $inspection->saksi,
            'tingkat_pelanggaran' => $inspection->tingkat_pelanggaran,
            'foto_hasil' => array_map(
                fn (int $index): array => [
                    'index' => $index,
                    'url' => route('field-inspections.photos.show', [
                        'inspection' => $inspection->id_berita_acara,
                        'photo' => $index,
                    ]),
                ],
                array_keys($inspection->foto_hasil ?? []),
            ),
            'laporan' => $inspection->laporan ? [
                'id_laporan' => $inspection->laporan->id_laporan,
                'lokasi' => trim($inspection->laporan->nama_tempat.' '.$inspection->laporan->detail_tempat),
            ] : null,
            'pembuat' => $inspection->pembuat?->name ?: $inspection->pembuat?->username,
            'created_at' => $inspection->created_at?->toIso8601String(),
            'updated_at' => $inspection->updated_at?->toIso8601String(),
        ];
    }
}
