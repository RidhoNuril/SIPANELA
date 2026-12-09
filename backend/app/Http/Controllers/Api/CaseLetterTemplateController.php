<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

class CaseLetterTemplateController extends Controller
{
    private const TEMPLATE_DIRECTORY = 'templates';

    private const TYPES = [
        'surat_peringatan' => 'Surat Peringatan',
        'surat_panggilan_klarifikasi' => 'Surat Panggilan Klarifikasi',
        'surat_rujukan_konseling_rehab' => 'Surat Rujukan Konseling / Rehabilitasi',
        'surat_pemanggilan' => 'Surat Pemanggilan Orang Tua',
        'surat_berita_acara_pemeriksaan' => 'Surat Berita Acara Pemeriksaan',
        'surat_pernyataan_wajib_lapor' => 'Surat Pernyataan Wajib Lapor',
    ];

    private const DOCX_CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    public function index(Request $request): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $disk = Storage::disk('local');
        $templates = collect(self::TYPES)
            ->map(function (string $label, string $type) use ($disk): array {
                $path = $this->templatePath($type);
                $exists = $disk->exists($path);

                return [
                    'jenis_surat' => $type,
                    'label' => $label,
                    'available' => $exists,
                    'updated_at' => $exists
                        ? date(DATE_ATOM, $disk->lastModified($path))
                        : null,
                ];
            })
            ->values()
            ->all();

        return ApiResponse::success(['templates' => $templates], 'Daftar template surat berhasil diambil.');
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $validated = $request->validate([
            'jenis_surat' => ['required', 'string', Rule::in(array_keys(self::TYPES))],
            'template' => ['required', 'file', 'extensions:docx', 'max:10240'],
        ]);
        $path = $this->templatePath($validated['jenis_surat']);

        abort_if(
            Storage::disk('local')->exists($path),
            409,
            'Template surat untuk jenis ini sudah tersedia. Gunakan aksi perbarui template.',
        );

        $this->storeTemplate($validated['template'], $path);

        return ApiResponse::success(
            ['jenis_surat' => $validated['jenis_surat']],
            'Template surat berhasil diunggah.',
            201,
        );
    }

    public function update(Request $request, string $jenisSurat): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $this->assertKnownType($jenisSurat);
        $path = $this->templatePath($jenisSurat);
        abort_unless(
            Storage::disk('local')->exists($path),
            404,
            'Template surat belum tersedia. Unggah template terlebih dahulu.',
        );

        $validated = $request->validate([
            'template' => ['required', 'file', 'extensions:docx', 'max:10240'],
        ]);
        $this->storeTemplate($validated['template'], $path);

        return ApiResponse::success(['jenis_surat' => $jenisSurat], 'Template surat berhasil diperbarui.');
    }

    public function download(Request $request, string $jenisSurat): StreamedResponse
    {
        $this->authorizeSuperadmin($request);
        $this->assertKnownType($jenisSurat);
        $path = $this->templatePath($jenisSurat);
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404, 'Template surat belum tersedia.');

        return $disk->download($path, $jenisSurat.'.docx', [
            'Content-Type' => self::DOCX_CONTENT_TYPE,
        ]);
    }

    public function destroy(Request $request, string $jenisSurat): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $this->assertKnownType($jenisSurat);
        $path = $this->templatePath($jenisSurat);
        $disk = Storage::disk('local');
        abort_unless($disk->exists($path), 404, 'Template surat belum tersedia.');

        if (! $disk->delete($path)) {
            throw new RuntimeException('Template surat gagal dihapus dari penyimpanan.');
        }

        return ApiResponse::success(null, 'Template surat berhasil dihapus.');
    }

    private function storeTemplate(UploadedFile $file, string $path): void
    {
        $this->validateDocxPackage($file);
        $storedPath = $file->storeAs(self::TEMPLATE_DIRECTORY, basename($path), 'local');
        if (! $storedPath) {
            throw new RuntimeException('Template surat gagal disimpan.');
        }
    }

    private function validateDocxPackage(UploadedFile $file): void
    {
        $archive = new ZipArchive;
        if ($archive->open($file->getRealPath()) !== true) {
            throw ValidationException::withMessages([
                'template' => ['File tidak dapat dibaca sebagai dokumen Word .docx.'],
            ]);
        }

        $isWordDocument = $archive->locateName('[Content_Types].xml') !== false
            && $archive->locateName('word/document.xml') !== false;
        $archive->close();

        if (! $isWordDocument) {
            throw ValidationException::withMessages([
                'template' => ['File harus berupa dokumen Word .docx yang valid.'],
            ]);
        }
    }

    private function authorizeSuperadmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'superadmin', 403, 'Akses hanya untuk superadmin.');
    }

    private function assertKnownType(string $type): void
    {
        abort_unless(array_key_exists($type, self::TYPES), 404, 'Jenis surat tidak dikenal.');
    }

    private function templatePath(string $type): string
    {
        return self::TEMPLATE_DIRECTORY.'/'.$type.'.docx';
    }
}
