<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpWord\IOFactory;
use PhpOffice\PhpWord\PhpWord;
use Tests\TestCase;

class CaseLetterTemplateApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_case_letter_templates_can_be_created_listed_downloaded_updated_and_deleted(): void
    {
        Storage::fake('local');
        $staff = User::factory()->create(['role' => 'superadmin']);

        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letter-templates')
            ->assertOk()
            ->assertJsonCount(6, 'data.templates')
            ->assertJsonPath('data.templates.0.available', false);

        $this->actingAs($staff, 'web')
            ->post('/api/case-letter-templates', [
                'jenis_surat' => 'surat_peringatan',
                'template' => $this->createDocxUpload(),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.jenis_surat', 'surat_peringatan');

        Storage::disk('local')->assertExists('templates/surat_peringatan.docx');
        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letter-templates')
            ->assertOk()
            ->assertJsonPath('data.templates.0.available', true)
            ->assertJsonStructure(['data' => ['templates' => [['updated_at']]]]);

        $this->actingAs($staff, 'web')
            ->get('/api/case-letter-templates/surat_peringatan/download')
            ->assertOk()
            ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

        $this->actingAs($staff, 'web')
            ->post('/api/case-letter-templates', [
                'jenis_surat' => 'surat_peringatan',
                'template' => $this->createDocxUpload(),
            ], ['Accept' => 'application/json'])
            ->assertConflict();

        $this->actingAs($staff, 'web')
            ->post('/api/case-letter-templates/surat_peringatan', [
                '_method' => 'PUT',
                'template' => $this->createDocxUpload('updated-template.docx'),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.jenis_surat', 'surat_peringatan');

        $this->actingAs($staff, 'web')
            ->deleteJson('/api/case-letter-templates/surat_peringatan')
            ->assertOk();
        Storage::disk('local')->assertMissing('templates/surat_peringatan.docx');
    }

    public function test_template_upload_requires_a_valid_docx_file_and_known_letter_type(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);

        $this->actingAs($staff, 'web')
            ->post('/api/case-letter-templates', [
                'jenis_surat' => 'surat_peringatan',
                'template' => UploadedFile::fake()->create('template.doc', 1, 'application/msword'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['template']]]);

        $this->actingAs($staff, 'web')
            ->post('/api/case-letter-templates', [
                'jenis_surat' => 'invalid_letter',
                'template' => UploadedFile::fake()->createWithContent('invalid.docx', 'not a Word document'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['jenis_surat']]]);
    }

    public function test_reporter_cannot_manage_case_letter_templates(): void
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);

        $this->actingAs($reporter, 'web')
            ->getJson('/api/case-letter-templates')
            ->assertForbidden();
    }

    private function createDocxUpload(string $name = 'template.docx'): UploadedFile
    {
        $document = new PhpWord;
        $section = $document->addSection();
        $section->addText('${nomor_surat}');
        $path = tempnam(sys_get_temp_dir(), 'letter-template-');
        $this->assertNotFalse($path);
        IOFactory::createWriter($document, 'Word2007')->save($path);
        $contents = file_get_contents($path);
        unlink($path);
        $this->assertIsString($contents);

        return UploadedFile::fake()->createWithContent($name, $contents);
    }
}
