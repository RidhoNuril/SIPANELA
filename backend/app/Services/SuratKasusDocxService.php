<?php

namespace App\Services;

use App\Models\SuratKasus;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\Settings;
use PhpOffice\PhpWord\TemplateProcessor;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class SuratKasusDocxService
{
    private const TEMPLATE_DIRECTORY = 'templates';

    private const MAX_BAP_PHOTOS = 5;

    public function download(SuratKasus $letter): BinaryFileResponse
    {
        $relativePath = self::TEMPLATE_DIRECTORY.'/'.$letter->jenis_surat.'.docx';
        $disk = Storage::disk('local');
        abort_unless(
            $disk->exists($relativePath),
            404,
            'Template Word untuk jenis surat ini belum tersedia. Unggah template terlebih dahulu melalui menu Kelola Template Surat.',
        );

        $processor = new TemplateProcessor($disk->path($relativePath));
        $variables = $processor->getVariables();
        $temporaryPath = tempnam(sys_get_temp_dir(), 'case-letter-');
        if ($temporaryPath === false) {
            throw new RuntimeException('File sementara DOCX tidak dapat dibuat.');
        }

        $previousOutputEscaping = Settings::isOutputEscapingEnabled();
        try {
            Settings::setOutputEscapingEnabled(false);
            $values = $this->values($letter);
            foreach ($values as $name => $value) {
                $processor->setValue($name, $this->escapeXml($value));
            }
            $this->setEvidenceImages($processor, $letter, $variables);
            foreach ($variables as $variable) {
                $name = explode(':', $variable, 2)[0];
                if (! array_key_exists($name, $values)) {
                    $processor->setValue($name, '');
                }
            }
            $processor->saveAs($temporaryPath);

            if (! is_file($temporaryPath) || filesize($temporaryPath) === 0) {
                throw new RuntimeException('Dokumen Word gagal dibuat dari template.');
            }
        } catch (Throwable $exception) {
            if (is_file($temporaryPath) && ! unlink($temporaryPath)) {
                report(new RuntimeException('File sementara DOCX gagal dibersihkan.', 0, $exception));
            }

            throw $exception;
        } finally {
            Settings::setOutputEscapingEnabled($previousOutputEscaping);
        }

        $filename = $this->filename($letter);

        return response()->download(
            $temporaryPath,
            $filename,
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        )->deleteFileAfterSend(true);
    }

    private function values(SuratKasus $letter): array
    {
        $values = [];
        foreach ($letter->data_surat ?? [] as $name => $value) {
            if (is_array($value)) {
                $value = implode("\n", array_filter($value, 'is_scalar'));
            }
            $values[$name] = $value === null ? '' : (string) $value;
        }

        $report = $letter->beritaAcara?->laporan;
        $values['nomor_surat'] = $letter->nomor_surat;
        $values['tanggal_surat'] = $this->formatDate($letter->tanggal_surat);
        $values['id_tiket'] = $letter->beritaAcara?->id_laporan
            ? 'SPN-'.str_pad((string) $letter->beritaAcara->id_laporan, 6, '0', STR_PAD_LEFT)
            : '';
        $values['lokasi_kasus'] = $report
            ? trim($report->nama_tempat.' '.$report->detail_tempat)
            : '';
        $values['kategori_kasus'] = $report?->jenis?->nama_jenis ?? '';
        $values['jabatan_penandatangan'] = $values['jabatan_penandatangan'] ?? '';
        $values['isi_surat'] = $values['isi_surat'] ?? '';

        return $values;
    }

    private function setEvidenceImages(TemplateProcessor $processor, SuratKasus $letter, array $variables): void
    {
        $photos = $letter->jenis_surat === 'surat_berita_acara_pemeriksaan'
            ? ($letter->foto_bukti ?? [])
            : [];
        $disk = Storage::disk('local');

        for ($index = 1; $index <= self::MAX_BAP_PHOTOS; $index++) {
            $photo = $photos[$index - 1] ?? null;
            $macros = array_values(array_filter(
                ['foto_bukti_'.$index, $index === 1 ? 'foto_bukti' : null],
                fn (?string $macro): bool => $macro !== null && $this->hasVariable($variables, $macro),
            ));
            if ($macros === []) {
                continue;
            }

            $path = $photo ? $this->evidencePhotoPath($letter, $photo) : null;
            foreach ($macros as $macro) {
                if ($path === null) {
                    $processor->setValue($macro, '');

                    continue;
                }

                $processor->setImageValue($macro, [
                    'path' => $disk->path($path),
                    'width' => '250px',
                    'height' => '250px',
                    'ratio' => true,
                ]);
            }
        }
    }

    private function evidencePhotoPath(SuratKasus $letter, array $photo): string
    {
        $path = $photo['path'] ?? null;
        if (($photo['source'] ?? null) === 'berita_acara') {
            $path = $letter->beritaAcara?->foto_hasil[$photo['index'] ?? -1] ?? null;
        }

        if (! $path || ! Storage::disk('local')->exists($path)) {
            throw new RuntimeException('Salah satu foto barang bukti tidak tersedia untuk ekspor DOCX.');
        }

        return $path;
    }

    private function hasVariable(array $variables, string $name): bool
    {
        foreach ($variables as $variable) {
            if ($variable === $name || str_starts_with($variable, $name.':')) {
                return true;
            }
        }

        return false;
    }

    private function escapeXml(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_XML1 | ENT_SUBSTITUTE, 'UTF-8');
    }

    private function formatDate($date): string
    {
        return CarbonImmutable::parse($date, 'Asia/Jakarta')
            ->setTimezone('Asia/Jakarta')
            ->locale('id')
            ->translatedFormat('d F Y');
    }

    private function filename(SuratKasus $letter): string
    {
        $number = preg_replace('/[<>:"\/\\\\|?*\x00-\x1F]/u', '-', $letter->nomor_surat);
        $number = trim((string) $number, '. ');

        return ($number !== '' ? $number : 'surat-kasus').'.docx';
    }
}
