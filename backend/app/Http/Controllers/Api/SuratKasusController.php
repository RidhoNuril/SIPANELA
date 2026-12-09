<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BeritaAcaraSidak;
use App\Models\SuratKasus;
use App\Services\SuratKasusDocxService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class SuratKasusController extends Controller
{
    private const MAX_LETTERS_PER_INSPECTION = 6;

    private const TYPES = [
        'surat_peringatan',
        'surat_panggilan_klarifikasi',
        'surat_rujukan_konseling_rehab',
        'surat_pemanggilan',
        'surat_berita_acara_pemeriksaan',
        'surat_pernyataan_wajib_lapor',
    ];

    private const REQUIRED_FIELDS = [
        'surat_peringatan' => ['nomor_surat', 'nama_mahasiswa', 'tingkat_peringatan', 'tindakan_perbaikan', 'penandatangan'],
        'surat_panggilan_klarifikasi' => ['nomor_surat', 'nama_mahasiswa', 'alasan_pemanggilan', 'tanggal_agenda', 'waktu_agenda', 'lokasi_agenda', 'penandatangan'],
        'surat_rujukan_konseling_rehab' => ['nomor_surat', 'nama_mahasiswa', 'tujuan_rujukan', 'alamat_rujukan', 'catatan_rujukan', 'penandatangan'],
        'surat_pemanggilan' => ['nomor_surat', 'nama_mahasiswa', 'alasan_pemanggilan', 'tanggal_agenda', 'waktu_agenda', 'lokasi_agenda', 'penandatangan'],
        'surat_berita_acara_pemeriksaan' => ['nomor_surat', 'nama_mahasiswa', 'npm_prodi', 'kategori_temuan', 'waktu_tempat_kejadian', 'keterangan_singkat', 'pernyataan', 'penandatangan'],
        'surat_pernyataan_wajib_lapor' => ['nomor_surat', 'nama_mahasiswa', 'npm_prodi', 'hari_wajib_lapor', 'waktu_wajib_lapor', 'penandatangan'],
    ];

    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        $query = $this->visibleLettersQuery($request);
        // Memastikan bentuk dan batas input sebelum data diproses.
        $filters = $request->validate([
            'id_berita_acara' => ['sometimes', 'required', 'integer', Rule::exists('berita_acara_sidak', 'id_berita_acara')],
        ]);
        if (isset($filters['id_berita_acara'])) {
            $inspectionId = (int) $filters['id_berita_acara'];
            $this->findVisibleInspection($request, $inspectionId);
            $query->where('id_berita_acara', $inspectionId);
        }

        $letters = $query
            ->with([
                'beritaAcara:id_berita_acara,id_laporan,id_pembuat,lokasi_sidak',
                'beritaAcara.laporan:id_laporan,id_jenis,id_user,id_petugas,nama_tempat,detail_tempat',
                'beritaAcara.laporan.jenis:id_jenis,nama_jenis',
                'pembuat:id_users,name,username',
            ])
            ->latest('tanggal_surat')
            ->latest('id_surat')
            ->get();

        return ApiResponse::success([
            'surat' => $letters->map(fn (SuratKasus $letter): array => $this->payload($letter)),
        ], 'Arsip surat kasus berhasil diambil.');
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $letter): JsonResponse
    {
        $letter = $this->visibleLettersQuery($request)
            ->with([
                'beritaAcara:id_berita_acara,id_laporan,id_pembuat,lokasi_sidak',
                'beritaAcara.laporan:id_laporan,id_jenis,id_user,id_petugas,nama_tempat,detail_tempat',
                'beritaAcara.laporan.jenis:id_jenis,nama_jenis',
                'pembuat:id_users,name,username',
            ])
            ->findOrFail($letter);

        return ApiResponse::success([
            'surat' => $this->payload($letter),
        ], 'Detail surat kasus berhasil diambil.');
    }

    // Mengirim foto berita acara atau surat setelah pemeriksaan akses.
    public function showPhoto(Request $request, int $letter, int $photo): StreamedResponse
    {
        $letter = $this->visibleLettersQuery($request)->findOrFail($letter);
        $path = $letter->foto_bukti[$photo]['path'] ?? null;

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, [
            'Content-Disposition' => 'inline; filename="'.basename($path).'"',
            'Content-Type' => Storage::disk('local')->mimeType($path) ?: 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    // Mengunduh dokumen Word setelah memastikan surat dapat diakses pemohon.
    public function downloadDocx(Request $request, int $letter, SuratKasusDocxService $docx): BinaryFileResponse
    {
        $letter = $this->visibleLettersQuery($request)
            ->with([
                'beritaAcara:id_berita_acara,id_laporan,id_pembuat,lokasi_sidak,foto_hasil',
                'beritaAcara.laporan:id_laporan,id_jenis,nama_tempat,detail_tempat',
                'beritaAcara.laporan.jenis:id_jenis,nama_jenis',
            ])
            ->findOrFail($letter);

        return $docx->download($letter);
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        $this->authorizeStaff($request);
        $validated = $this->validatedInput($request);
        $storedPhotoPaths = [];

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            $letter = DB::transaction(function () use ($request, $validated, &$storedPhotoPaths): SuratKasus {
                $inspection = $this->findVisibleInspection($request, (int) $validated['id_berita_acara'], true);
                $existingLetters = SuratKasus::query()
                    ->where('id_berita_acara', $inspection->id_berita_acara)
                    ->get(['jenis_surat']);

                if ($existingLetters->count() >= self::MAX_LETTERS_PER_INSPECTION) {
                    throw ValidationException::withMessages([
                        'id_berita_acara' => ['Berita acara ini sudah memiliki maksimal 6 surat. Edit surat yang ada melalui arsip.'],
                    ]);
                }

                if ($existingLetters->contains('jenis_surat', $validated['jenis_surat'])) {
                    throw ValidationException::withMessages([
                        'jenis_surat' => ['Jenis surat ini sudah diterbitkan untuk berita acara tersebut. Silakan edit dari arsip.'],
                    ]);
                }

                $photos = $validated['jenis_surat'] === 'surat_berita_acara_pemeriksaan'
                    ? $this->resolveEvidencePhotos($request, $inspection, $validated['foto_bukti'] ?? [], null, $storedPhotoPaths)
                    : [];
                $letter = SuratKasus::query()->create([
                    'id_berita_acara' => $inspection->id_berita_acara,
                    'id_pembuat' => $request->user()->getKey(),
                    'jenis_surat' => $validated['jenis_surat'],
                    'nomor_surat' => in_array($validated['jenis_surat'], [
                        'surat_berita_acara_pemeriksaan',
                        'surat_pernyataan_wajib_lapor',
                    ], true)
                        ? $validated['data_surat']['nomor_surat']
                        : 'DRAF-'.Str::uuid(),
                    'tanggal_surat' => $validated['tanggal_surat'],
                    'data_surat' => $validated['data_surat'],
                    'foto_bukti' => $photos,
                ]);

                if (! in_array($validated['jenis_surat'], [
                    'surat_berita_acara_pemeriksaan',
                    'surat_pernyataan_wajib_lapor',
                ], true)) {
                    $letter->update([
                        'nomor_surat' => $this->generatedNumber($letter),
                    ]);
                }

                return $letter->load([
                    'beritaAcara:id_berita_acara,id_laporan,id_pembuat,lokasi_sidak',
                    'beritaAcara.laporan:id_laporan,id_jenis,id_user,id_petugas,nama_tempat,detail_tempat',
                    'beritaAcara.laporan.jenis:id_jenis,nama_jenis',
                    'pembuat:id_users,name,username',
                ]);
            });
        } catch (Throwable $exception) {
            if ($storedPhotoPaths !== [] && ! Storage::disk('local')->delete($storedPhotoPaths)) {
                throw new RuntimeException('Foto bukti yang gagal disimpan tidak dapat dibersihkan.', previous: $exception);
            }

            throw $exception;
        }

        return ApiResponse::success([
            'surat' => $this->payload($letter),
        ], 'Surat kasus berhasil diterbitkan.', 201);
    }

    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $letter): JsonResponse
    {
        $letter = $this->visibleLettersQuery($request)->findOrFail($letter);
        $validated = $this->validatedInput($request, true, $letter->id_surat);
        $previousPhotoPaths = $this->storedPhotoPaths($letter->foto_bukti ?? []);
        $storedPhotoPaths = [];

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            DB::transaction(function () use ($request, $letter, $validated, &$storedPhotoPaths): void {
                $inspection = $this->findVisibleInspection($request, $letter->id_berita_acara, true);
                $duplicateType = SuratKasus::query()
                    ->where('id_berita_acara', $letter->id_berita_acara)
                    ->where('jenis_surat', $validated['jenis_surat'])
                    ->where('id_surat', '<>', $letter->id_surat)
                    ->exists();

                if ($duplicateType) {
                    throw ValidationException::withMessages([
                        'jenis_surat' => ['Jenis surat tersebut sudah digunakan untuk berita acara ini. Pilih jenis lain.'],
                    ]);
                }

                $previousType = $letter->jenis_surat;
                $previousDate = $letter->tanggal_surat->format('Y-m-d');
                $photos = [];
                if ($validated['jenis_surat'] === 'surat_berita_acara_pemeriksaan') {
                    $photos = array_key_exists('foto_bukti', $validated)
                        ? $this->resolveEvidencePhotos($request, $inspection, $validated['foto_bukti'], $letter, $storedPhotoPaths)
                        : ($letter->foto_bukti ?? []);
                }

                $letter->fill([
                    'jenis_surat' => $validated['jenis_surat'],
                    'tanggal_surat' => $validated['tanggal_surat'],
                    'data_surat' => $validated['data_surat'],
                    'foto_bukti' => $photos,
                ])->save();

                if (in_array($letter->jenis_surat, [
                    'surat_berita_acara_pemeriksaan',
                    'surat_pernyataan_wajib_lapor',
                ], true)) {
                    $letter->update(['nomor_surat' => $validated['data_surat']['nomor_surat']]);
                } elseif ($previousType !== $letter->jenis_surat || $previousDate !== $letter->tanggal_surat->format('Y-m-d')) {
                    $letter->update(['nomor_surat' => $this->generatedNumber($letter)]);
                }
            });
        } catch (Throwable $exception) {
            if ($storedPhotoPaths !== [] && ! Storage::disk('local')->delete($storedPhotoPaths)) {
                throw new RuntimeException('Foto bukti yang gagal disimpan tidak dapat dibersihkan.', previous: $exception);
            }

            throw $exception;
        }

        $remainingPhotoPaths = $this->storedPhotoPaths($letter->fresh()->foto_bukti ?? []);
        $removedPhotoPaths = array_values(array_diff($previousPhotoPaths, $remainingPhotoPaths));
        if ($removedPhotoPaths !== [] && ! Storage::disk('local')->delete($removedPhotoPaths)) {
            throw new RuntimeException('Foto bukti yang tidak lagi digunakan gagal dihapus.');
        }

        $letter->load([
            'beritaAcara:id_berita_acara,id_laporan,id_pembuat,lokasi_sidak',
            'beritaAcara.laporan:id_laporan,id_jenis,id_user,id_petugas,nama_tempat,detail_tempat',
            'beritaAcara.laporan.jenis:id_jenis,nama_jenis',
            'pembuat:id_users,name,username',
        ]);

        return ApiResponse::success([
            'surat' => $this->payload($letter),
        ], 'Surat kasus berhasil diperbarui.');
    }

    // Menghapus data yang dipilih sesuai izin pengguna dan mengembalikan response API.
    public function destroy(Request $request, int $letter): JsonResponse
    {
        $letter = $this->visibleLettersQuery($request)->findOrFail($letter);
        $photoPaths = $this->storedPhotoPaths($letter->foto_bukti ?? []);
        $letter->delete();
        if ($photoPaths !== [] && ! Storage::disk('local')->delete($photoPaths)) {
            throw new RuntimeException('Foto bukti surat gagal dihapus dari penyimpanan.');
        }

        return ApiResponse::success(null, 'Surat kasus berhasil dihapus.');
    }

    // Menerapkan aturan validasi dan menyiapkan data yang boleh diproses.
    private function validatedInput(Request $request, bool $isUpdate = false, ?int $letterId = null): array
    {
        foreach (['data_surat', 'foto_bukti'] as $field) {
            $value = $request->input($field);
            if (! is_string($value)) {
                continue;
            }

            $decoded = json_decode($value, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $request->merge([$field => $decoded]);
            }
        }

        $rules = [
            'jenis_surat' => ['required', Rule::in(self::TYPES)],
            'tanggal_surat' => ['required', 'date_format:Y-m-d'],
            'data_surat' => ['required', 'array', 'max:30'],
            'data_surat.*' => ['nullable', 'string', 'max:5000'],
            'foto_bukti' => ['sometimes', 'array', 'max:5'],
            'foto_bukti.*' => ['required', 'array'],
            'foto_bukti.*.source' => ['required', Rule::in(['berita_acara', 'existing'])],
            'foto_bukti.*.index' => ['sometimes', 'integer', 'min:0'],
            'foto_bukti.*.id' => ['sometimes', 'string', 'max:36'],
            'foto_bukti_upload' => ['sometimes', 'array', 'max:5'],
            'foto_bukti_upload.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ];

        if (! $isUpdate) {
            $rules['id_berita_acara'] = ['required', 'integer', Rule::exists('berita_acara_sidak', 'id_berita_acara')];
        }

        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate($rules);
        $type = $validated['jenis_surat'];
        $numberUniqueRule = Rule::unique('surat_kasus', 'nomor_surat');
        if ($letterId !== null) {
            $numberUniqueRule->ignore($letterId, 'id_surat');
        }

        $fieldRules = [];
        foreach (self::REQUIRED_FIELDS[$type] as $field) {
            $fieldRules["data_surat.{$field}"] = match ($field) {
                'tanggal_agenda' => ['required', 'date_format:Y-m-d'],
                'waktu_agenda' => ['required', 'date_format:H:i'],
                'waktu_wajib_lapor' => ['required', 'date_format:H:i'],
                'kategori_temuan' => ['required', Rule::in(['Ringan', 'Sedang', 'Berat'])],
                'nomor_surat' => [
                    'required',
                    'string',
                    'max:60',
                    $numberUniqueRule,
                ],
                default => ['required', 'string', 'max:5000'],
            };
        }
        if ($type === 'surat_berita_acara_pemeriksaan') {
            $fieldRules['data_surat.barang_bukti'] = ['nullable', 'string', 'max:5000'];
        }

        // Memastikan bentuk dan batas input sebelum data diproses.
        $request->validate($fieldRules);

        foreach ($validated['foto_bukti'] ?? [] as $index => $photo) {
            $field = "foto_bukti.{$index}";
            if ($photo['source'] === 'berita_acara' && ! isset($photo['index'])) {
                throw ValidationException::withMessages([
                    "{$field}.index" => ['Pilih foto berita acara yang valid.'],
                ]);
            }
            if ($photo['source'] === 'existing' && ! isset($photo['id'])) {
                throw ValidationException::withMessages([
                    "{$field}.id" => ['Foto surat yang dipilih tidak valid.'],
                ]);
            }
        }

        if (
            count($validated['foto_bukti'] ?? []) + count($request->file('foto_bukti_upload', [])) > 5
        ) {
            throw ValidationException::withMessages([
                'foto_bukti' => ['Maksimal 5 foto bukti dapat disertakan dalam surat BAP.'],
            ]);
        }

        if (
            $type !== 'surat_berita_acara_pemeriksaan'
            && (($validated['foto_bukti'] ?? []) !== [] || $request->hasFile('foto_bukti_upload'))
        ) {
            throw ValidationException::withMessages([
                'foto_bukti' => ['Foto bukti hanya dapat disertakan pada surat BAP.'],
            ]);
        }

        return $validated;
    }

    // Memastikan sumber foto bukti valid sebelum surat disimpan.
    private function resolveEvidencePhotos(
        Request $request,
        BeritaAcaraSidak $inspection,
        array $selections,
        ?SuratKasus $currentLetter,
        array &$storedPhotoPaths,
    ): array {
        $inspectionPhotos = $inspection->foto_hasil ?? [];
        $existingPhotos = $currentLetter?->foto_bukti ?? [];
        $resolvedPhotos = [];
        $seenSelections = [];

        foreach ($selections as $selection) {
            if ($selection['source'] === 'berita_acara') {
                $photoIndex = (int) $selection['index'];
                $sourcePath = $inspectionPhotos[$photoIndex] ?? null;
                $selectionKey = 'berita_acara:'.$photoIndex;

                if (
                    isset($seenSelections[$selectionKey])
                    || ! $sourcePath
                    || ! Storage::disk('local')->exists($sourcePath)
                ) {
                    throw ValidationException::withMessages([
                        'foto_bukti' => ['Salah satu foto berita acara yang dipilih tidak tersedia.'],
                    ]);
                }
                $seenSelections[$selectionKey] = true;

                $photoId = (string) Str::uuid();
                $resolvedPhotos[] = [
                    'id' => $photoId,
                    'source' => 'berita_acara',
                    'index' => $photoIndex,
                ];

                continue;
            }

            $photoId = (string) $selection['id'];
            $selectionKey = 'existing:'.$photoId;
            $existingPhoto = collect($existingPhotos)->firstWhere('id', $photoId);
            if (isset($seenSelections[$selectionKey]) || ! $existingPhoto) {
                throw ValidationException::withMessages([
                    'foto_bukti' => ['Salah satu foto surat yang dipilih tidak lagi tersedia.'],
                ]);
            }
            $seenSelections[$selectionKey] = true;
            $resolvedPhotos[] = $existingPhoto;
        }

        foreach ($request->file('foto_bukti_upload', []) as $upload) {
            $photoId = (string) Str::uuid();
            $path = $upload->storeAs(
                'case-letter-evidence',
                $photoId.'.'.$upload->extension(),
                'local',
            );
            if (! $path) {
                throw new RuntimeException('Foto bukti baru gagal disimpan.');
            }
            $storedPhotoPaths[] = $path;
            $resolvedPhotos[] = [
                'id' => $photoId,
                'source' => 'upload',
                'path' => $path,
            ];
        }

        return $resolvedPhotos;
    }

    // Menyimpan d photo paths dan menjaga catatan file terkait.
    private function storedPhotoPaths(array $photos): array
    {
        return array_values(array_filter(array_map(
            fn (array $photo): ?string => $photo['path'] ?? null,
            $photos,
        )));
    }

    // Memastikan berita acara yang dirujuk dapat diakses pemohon.
    private function findVisibleInspection(Request $request, int $inspectionId, bool $lockForUpdate = false): BeritaAcaraSidak
    {
        $query = BeritaAcaraSidak::query()->whereKey($inspectionId);
        if ($request->user()->role === 'petugas') {
            $query->where('id_pembuat', $request->user()->getKey());
        }
        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->firstOrFail();
    }

    // Memastikan pemohon memiliki peran petugas yang diizinkan.
    private function authorizeStaff(Request $request): void
    {
        abort_unless(in_array($request->user()->role, ['superadmin', 'petugas'], true), 403);
    }

    // Membatasi query surat pada data yang boleh dilihat pengguna.
    private function visibleLettersQuery(Request $request): Builder
    {
        $this->authorizeStaff($request);
        $query = SuratKasus::query();

        if ($request->user()->role === 'petugas') {
            $query->whereHas('beritaAcara', fn (Builder $inspectionQuery) => $inspectionQuery
                ->where('id_pembuat', $request->user()->getKey()));
        }

        return $query;
    }

    // Menyusun nomor surat dari data surat yang telah disimpan.
    private function generatedNumber(SuratKasus $letter): string
    {
        $type = match ($letter->jenis_surat) {
            'surat_peringatan' => 'SP',
            'surat_panggilan_klarifikasi' => 'PK',
            'surat_rujukan_konseling_rehab' => 'RK',
            'surat_pemanggilan' => 'PM',
            'surat_berita_acara_pemeriksaan' => 'BAP',
            'surat_pernyataan_wajib_lapor' => 'WL',
        };

        return sprintf(
            'SPN/%s/%s/%04d',
            $type,
            $letter->tanggal_surat->format('Y'),
            $letter->id_surat,
        );
    }

    // Menyusun data model dan relasi ke format response API.
    private function payload(SuratKasus $letter): array
    {
        return [
            'id_surat' => $letter->id_surat,
            'id_berita_acara' => $letter->id_berita_acara,
            'idTiket' => $letter->beritaAcara?->id_laporan
                ? 'SPN-'.str_pad((string) $letter->beritaAcara->id_laporan, 6, '0', STR_PAD_LEFT)
                : null,
            'jenis_surat' => $letter->jenis_surat,
            'nomor_surat' => $letter->nomor_surat,
            'tanggal_surat' => $letter->tanggal_surat->format('Y-m-d'),
            'data_surat' => $letter->data_surat,
            'foto_bukti' => collect($letter->foto_bukti ?? [])
                ->values()
                ->map(function (array $photo, int $index) use ($letter): array {
                    $sourceIndex = $photo['source'] === 'berita_acara'
                        ? ($photo['index'] ?? null)
                        : null;
                    $usesInspectionPhoto = $sourceIndex !== null && $letter->beritaAcara;

                    return [
                        'id' => $photo['id'],
                        'source' => $photo['source'],
                        'index' => $index,
                        'source_index' => $sourceIndex,
                        'url' => $usesInspectionPhoto
                            ? route('field-inspections.photos.show', [
                                'inspection' => $letter->id_berita_acara,
                                'photo' => $sourceIndex,
                            ])
                            : route('case-letters.photos.show', [
                                'letter' => $letter->id_surat,
                                'photo' => $index,
                            ]),
                    ];
                })
                ->all(),
            'berita_acara' => $letter->beritaAcara ? [
                'lokasi' => $letter->beritaAcara->lokasi_sidak,
                'tingkat_pelanggaran' => $letter->beritaAcara->tingkat_pelanggaran,
            ] : null,
            'laporan' => $letter->beritaAcara?->laporan ? [
                'lokasi' => trim($letter->beritaAcara->laporan->nama_tempat.' '.$letter->beritaAcara->laporan->detail_tempat),
                'kategori' => $letter->beritaAcara->laporan->jenis?->nama_jenis,
            ] : null,
            'pembuat' => $letter->pembuat?->name ?: $letter->pembuat?->username,
            'created_at' => $letter->created_at?->toIso8601String(),
            'updated_at' => $letter->updated_at?->toIso8601String(),
        ];
    }
}
