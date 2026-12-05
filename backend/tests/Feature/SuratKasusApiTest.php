<?php

namespace Tests\Feature;

use App\Models\BeritaAcaraSidak;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\SuratKasus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SuratKasusApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_case_letters_reference_field_inspections_instead_of_reports(): void
    {
        $this->assertTrue(Schema::hasColumn('surat_kasus', 'id_berita_acara'));
        $this->assertFalse(Schema::hasColumn('surat_kasus', 'id_laporan'));
    }

    public function test_superadmin_can_create_edit_list_and_delete_a_case_letter(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $payload = $this->validPayload($inspection->id_berita_acara);

        $created = $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $payload)
            ->assertCreated()
            ->assertJsonPath('data.surat.jenis_surat', 'surat_peringatan')
            ->assertJsonPath('data.surat.id_berita_acara', $inspection->id_berita_acara)
            ->assertJsonPath('data.surat.data_surat.pihak_terkait', 'Mahasiswa Contoh');

        $letterId = $created->json('data.surat.id_surat');
        $this->assertDatabaseHas('surat_kasus', [
            'id_surat' => $letterId,
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
        ]);

        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letters')
            ->assertOk()
            ->assertJsonPath('data.surat.0.id_surat', $letterId);

        $this->actingAs($staff, 'web')
            ->putJson('/api/case-letters/'.$letterId, [
                ...$payload,
                'jenis_surat' => 'surat_pemanggilan',
                'data_surat' => $this->validData('surat_pemanggilan'),
            ])
            ->assertOk()
            ->assertJsonPath('data.surat.jenis_surat', 'surat_pemanggilan');

        $this->actingAs($staff, 'web')
            ->deleteJson('/api/case-letters/'.$letterId)
            ->assertOk();

        $this->assertDatabaseMissing('surat_kasus', ['id_surat' => $letterId]);
    }

    public function test_case_letter_can_be_created_for_a_standalone_inspection(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $inspection = $this->createInspection(null, $staff);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($inspection->id_berita_acara))
            ->assertCreated()
            ->assertJsonPath('data.surat.id_berita_acara', $inspection->id_berita_acara)
            ->assertJsonPath('data.surat.idTiket', null)
            ->assertJsonPath('data.surat.berita_acara.lokasi', 'Gedung Utama');
    }

    public function test_petugas_can_only_create_letters_for_assigned_reports(): void
    {
        $petugas = User::factory()->create(['role' => 'petugas']);
        $otherPetugas = User::factory()->create(['role' => 'petugas']);
        $assignedReport = $this->createReport($petugas);
        $unassignedReport = $this->createReport($otherPetugas);
        $assignedInspection = $this->createInspection($assignedReport, $petugas);
        $unassignedInspection = $this->createInspection($unassignedReport, $otherPetugas);

        $this->actingAs($petugas, 'web')
            ->postJson('/api/case-letters', $this->validPayload($assignedInspection->id_berita_acara))
            ->assertCreated();

        $this->actingAs($petugas, 'web')
            ->postJson('/api/case-letters', $this->validPayload($unassignedInspection->id_berita_acara))
            ->assertNotFound();

        $this->actingAs($petugas, 'web')
            ->getJson('/api/case-letters')
            ->assertOk()
            ->assertJsonCount(1, 'data.surat');

        $this->actingAs($petugas, 'web')
            ->getJson('/api/case-letters?id_berita_acara='.$assignedInspection->id_berita_acara)
            ->assertOk()
            ->assertJsonCount(1, 'data.surat');

        $this->actingAs($petugas, 'web')
            ->getJson('/api/case-letters?id_berita_acara='.$unassignedInspection->id_berita_acara)
            ->assertNotFound();
    }

    public function test_archive_filter_returns_only_letters_for_the_requested_inspection(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $firstReport = $this->createReport($staff);
        $secondReport = $this->createReport($staff);
        $firstInspection = $this->createInspection($firstReport, $staff);
        $secondInspection = $this->createInspection($secondReport, $staff);
        $firstLetter = SuratKasus::query()->create([
            'id_berita_acara' => $firstInspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_peringatan',
            'nomor_surat' => 'SPN/SP/2026/0201',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData(),
        ]);
        SuratKasus::query()->create([
            'id_berita_acara' => $secondInspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_peringatan',
            'nomor_surat' => 'SPN/SP/2026/0202',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData(),
        ]);

        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letters?id_berita_acara='.$firstInspection->id_berita_acara)
            ->assertOk()
            ->assertJsonCount(1, 'data.surat')
            ->assertJsonPath('data.surat.0.id_surat', $firstLetter->id_surat)
            ->assertJsonPath('data.surat.0.id_berita_acara', $firstInspection->id_berita_acara);
    }

    public function test_an_inspection_can_only_have_one_letter_of_each_type(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $payload = $this->validPayload($inspection->id_berita_acara);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $payload)
            ->assertCreated();

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $payload)
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['jenis_surat']]]);
    }

    public function test_a_report_can_have_the_same_letter_type_for_distinct_inspections(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $firstInspection = $this->createInspection($report, $staff);
        $secondInspection = $this->createInspection($report, $staff);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($firstInspection->id_berita_acara))
            ->assertCreated();

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($secondInspection->id_berita_acara))
            ->assertCreated();
    }

    public function test_bap_letter_uses_the_entered_document_number(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($inspection->id_berita_acara, [
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
                'data_surat' => $this->validData('surat_berita_acara_pemeriksaan'),
            ]))
            ->assertCreated()
            ->assertJsonPath('data.surat.nomor_surat', '0001/BAP/SATGAS-AN/2026');
    }

    public function test_bap_number_suggestion_uses_the_next_available_sequence(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $year = now()->year;
        SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_berita_acara_pemeriksaan',
            'nomor_surat' => sprintf('0007/BAP/SATGAS-AN/%d', $year),
            'tanggal_surat' => $year.'-12-04',
            'data_surat' => [
                ...$this->validData('surat_berita_acara_pemeriksaan'),
                'nomor_surat' => sprintf('0007/BAP/SATGAS-AN/%d', $year),
            ],
        ]);

        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letters/next-number?jenis_surat=surat_berita_acara_pemeriksaan')
            ->assertOk()
            ->assertJsonPath('data.nomor_surat', sprintf('0008/BAP/SATGAS-AN/%d', $year));

        SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_pernyataan_wajib_lapor',
            'nomor_surat' => sprintf('SPN/WL/%d/0002', $year),
            'tanggal_surat' => $year.'-12-04',
            'data_surat' => [
                ...$this->validData('surat_pernyataan_wajib_lapor'),
                'nomor_surat' => sprintf('SPN/WL/%d/0002', $year),
            ],
        ]);

        $this->actingAs($staff, 'web')
            ->getJson('/api/case-letters/next-number?jenis_surat=surat_pernyataan_wajib_lapor')
            ->assertOk()
            ->assertJsonPath('data.nomor_surat', sprintf('SPN/WL/%d/0003', $year));
    }

    public function test_bap_number_is_unique_and_can_be_edited(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $firstReport = $this->createReport($staff);
        $secondReport = $this->createReport($staff);
        $firstInspection = $this->createInspection($firstReport, $staff);
        $secondInspection = $this->createInspection($secondReport, $staff);
        $payload = $this->validPayload($firstInspection->id_berita_acara, [
            'jenis_surat' => 'surat_berita_acara_pemeriksaan',
            'data_surat' => $this->validData('surat_berita_acara_pemeriksaan'),
        ]);
        $created = $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $payload)
            ->assertCreated();
        $letterId = $created->json('data.surat.id_surat');

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($secondInspection->id_berita_acara, [
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
                'data_surat' => $this->validData('surat_berita_acara_pemeriksaan'),
            ]))
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['data_surat.nomor_surat']]]);

        $updatedData = [
            ...$this->validData('surat_berita_acara_pemeriksaan'),
            'nomor_surat' => '0002/BAP/SATGAS-AN/2026',
        ];
        $this->actingAs($staff, 'web')
            ->putJson('/api/case-letters/'.$letterId, [
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
                'tanggal_surat' => '2026-12-04',
                'data_surat' => $updatedData,
            ])
            ->assertOk()
            ->assertJsonPath('data.surat.nomor_surat', '0002/BAP/SATGAS-AN/2026');
    }

    public function test_bap_references_inspection_photos_and_cleans_up_removed_uploads(): void
    {
        Storage::fake('local');
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $sourcePath = UploadedFile::fake()->image('inspection.jpg')->store('field-inspection-photos', 'local');
        $inspection->update(['foto_hasil' => [$sourcePath]]);
        $payload = $this->validPayload($inspection->id_berita_acara, [
            'jenis_surat' => 'surat_berita_acara_pemeriksaan',
            'data_surat' => $this->validData('surat_berita_acara_pemeriksaan'),
            'foto_bukti' => json_encode([['source' => 'berita_acara', 'index' => 0]]),
            'foto_bukti_upload' => [UploadedFile::fake()->image('replacement.jpg')],
        ]);

        $created = $this->actingAs($staff, 'web')
            ->post('/api/case-letters', $payload, ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonCount(2, 'data.surat.foto_bukti');

        $letterId = $created->json('data.surat.id_surat');
        $letter = SuratKasus::query()->findOrFail($letterId);
        $inspectionPhoto = $letter->foto_bukti[0];
        $uploadedPhoto = $letter->foto_bukti[1];
        $this->assertSame('berita_acara', $inspectionPhoto['source']);
        $this->assertSame(0, $inspectionPhoto['index']);
        $this->assertArrayNotHasKey('path', $inspectionPhoto);
        Storage::disk('local')->assertExists($sourcePath);
        Storage::disk('local')->assertExists($uploadedPhoto['path']);

        $this->actingAs($staff, 'web')
            ->get($created->json('data.surat.foto_bukti.0.url'))
            ->assertOk();

        $updated = $this->actingAs($staff, 'web')
            ->post('/api/case-letters/'.$letterId, [
                '_method' => 'PUT',
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
                'tanggal_surat' => '2026-12-04',
                'data_surat' => json_encode($this->validData('surat_berita_acara_pemeriksaan')),
                'foto_bukti' => json_encode([['source' => 'existing', 'id' => $uploadedPhoto['id']]]),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.surat.foto_bukti');

        Storage::disk('local')->assertExists($sourcePath);
        Storage::disk('local')->assertExists($uploadedPhoto['path']);

        $reselected = $this->actingAs($staff, 'web')
            ->post('/api/case-letters/'.$letterId, [
                '_method' => 'PUT',
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
                'tanggal_surat' => '2026-12-04',
                'data_surat' => json_encode($this->validData('surat_berita_acara_pemeriksaan')),
                'foto_bukti' => json_encode([['source' => 'berita_acara', 'index' => 0]]),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(1, 'data.surat.foto_bukti')
            ->assertJsonPath('data.surat.foto_bukti.0.source', 'berita_acara');

        $reselectedPhoto = SuratKasus::query()->findOrFail($letterId)->foto_bukti[0];
        $this->assertSame('berita_acara', $reselectedPhoto['source']);
        $this->assertSame(0, $reselectedPhoto['index']);
        $this->assertArrayNotHasKey('path', $reselectedPhoto);
        Storage::disk('local')->assertMissing($uploadedPhoto['path']);
        Storage::disk('local')->assertExists($sourcePath);

        $this->actingAs($staff, 'web')
            ->deleteJson('/api/case-letters/'.$letterId)
            ->assertOk();

        Storage::disk('local')->assertExists($sourcePath);
    }

    public function test_wajib_lapor_letter_can_be_created_with_its_template_fields(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($inspection->id_berita_acara, [
                'jenis_surat' => 'surat_pernyataan_wajib_lapor',
                'data_surat' => $this->validData('surat_pernyataan_wajib_lapor'),
            ]))
            ->assertCreated()
            ->assertJsonPath('data.surat.jenis_surat', 'surat_pernyataan_wajib_lapor')
            ->assertJsonPath('data.surat.nomor_surat', 'SPN/WL/'.now()->year.'/0001')
            ->assertJsonPath('data.surat.data_surat.hari_wajib_lapor', 'Senin dan Kamis')
            ->assertJsonPath('data.surat.data_surat.waktu_wajib_lapor', '09:00');
    }

    public function test_an_inspection_cannot_have_more_than_six_letters(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $types = [
            'surat_peringatan',
            'surat_panggilan_klarifikasi',
            'surat_rujukan_konseling_rehab',
            'surat_pemanggilan',
            'surat_berita_acara_pemeriksaan',
            'surat_pernyataan_wajib_lapor',
        ];

        foreach ($types as $index => $type) {
            SuratKasus::query()->create([
                'id_berita_acara' => $inspection->id_berita_acara,
                'id_pembuat' => $staff->getKey(),
                'jenis_surat' => $type,
                'nomor_surat' => $type === 'surat_berita_acara_pemeriksaan'
                    ? $this->validData($type)['nomor_surat']
                    : 'SPN/TEST/2026/'.($index + 1),
                'tanggal_surat' => '2026-12-04',
                'data_surat' => $this->validData($type),
            ]);
        }

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($inspection->id_berita_acara))
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['id_berita_acara']]]);
    }

    public function test_edit_cannot_change_a_letter_to_a_type_already_used_by_the_inspection(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);
        $warning = SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_peringatan',
            'nomor_surat' => 'SPN/SP/2026/0101',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData('surat_peringatan'),
        ]);
        $summons = SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_pemanggilan',
            'nomor_surat' => 'SPN/PM/2026/0102',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData('surat_pemanggilan'),
        ]);

        $this->actingAs($staff, 'web')
            ->putJson('/api/case-letters/'.$summons->id_surat, [
                'jenis_surat' => 'surat_peringatan',
                'tanggal_surat' => '2026-12-04',
                'data_surat' => $this->validData('surat_peringatan'),
            ])
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['jenis_surat']]]);

        $this->assertSame('surat_peringatan', $warning->fresh()->jenis_surat);
        $this->assertSame('surat_pemanggilan', $summons->fresh()->jenis_surat);
    }

    public function test_reporter_cannot_access_case_letters(): void
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);

        $this->actingAs($reporter, 'web')
            ->getJson('/api/case-letters')
            ->assertForbidden();

        $this->actingAs($reporter, 'web')
            ->getJson('/api/case-letters/next-number?jenis_surat=surat_berita_acara_pemeriksaan')
            ->assertForbidden();
    }

    public function test_case_letter_type_fields_are_validated(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $report = $this->createReport($staff);
        $inspection = $this->createInspection($report, $staff);

        $this->actingAs($staff, 'web')
            ->postJson('/api/case-letters', $this->validPayload($inspection->id_berita_acara, [
                'jenis_surat' => 'surat_berita_acara_pemeriksaan',
            ]))
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['data_surat.nama_mahasiswa']]]);
    }

    public function test_deleting_a_user_removes_their_case_letters_before_their_reports(): void
    {
        Storage::fake('local');
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $report = $this->createReport($petugas);
        $inspection = $this->createInspection($report, $superadmin);
        $photoPath = 'case-letter-evidence/user-deletion.jpg';
        Storage::disk('local')->put($photoPath, 'photo');
        $letter = SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $petugas->getKey(),
            'jenis_surat' => 'surat_peringatan',
            'nomor_surat' => 'SPN/SP/2026/9999',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData(),
            'foto_bukti' => [[
                'id' => 'user-deletion-photo',
                'source' => 'upload',
                'path' => $photoPath,
            ]],
        ]);

        $this->actingAs($superadmin, 'web')
            ->deleteJson('/api/users/'.$petugas->getKey())
            ->assertOk();

        $this->assertDatabaseMissing('surat_kasus', ['id_surat' => $letter->id_surat]);
        $this->assertDatabaseMissing('laporan', ['id_laporan' => $report->id_laporan]);
        Storage::disk('local')->assertMissing($photoPath);
    }

    private function createReport(User $assignee): Laporan
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $category = JenisLaporan::query()->create([
            'nama_jenis' => 'Pelanggaran',
            'deskripsi' => 'Kategori untuk pengujian.',
        ]);

        return Laporan::query()->create([
            'id_user' => $reporter->getKey(),
            'id_petugas' => $assignee->getKey(),
            'id_jenis' => $category->id_jenis,
            'deskripsi_kejadian' => 'Keterangan laporan uji.',
            'nama_tempat' => 'Kampus',
            'detail_tempat' => 'Gedung Utama',
            'waktu_kejadian' => now(),
            'status' => 'investigasi',
            'tanggal_laporan' => now(),
        ]);
    }

    private function createInspection(?Laporan $report, User $creator): BeritaAcaraSidak
    {
        return BeritaAcaraSidak::query()->create([
            'id_laporan' => $report?->id_laporan,
            'id_pembuat' => $creator->getKey(),
            'tanggal_sidak' => '2026-12-04',
            'waktu_sidak' => '10:30',
            'lokasi_sidak' => 'Gedung Utama',
            'anggota_sidak' => ['Petugas Contoh'],
            'pihak_ditemui' => 'Mahasiswa Contoh',
            'uraian_temuan' => 'Uraian hasil sidak.',
            'barang_bukti' => [],
            'saksi' => [],
            'tingkat_pelanggaran' => 'sedang',
        ]);
    }

    private function validPayload(int $inspectionId, array $overrides = []): array
    {
        return array_replace([
            'id_berita_acara' => $inspectionId,
            'jenis_surat' => 'surat_peringatan',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => $this->validData(),
        ], $overrides);
    }

    private function validData(string $type = 'surat_peringatan'): array
    {
        return match ($type) {
            'surat_peringatan' => [
                'pihak_terkait' => 'Mahasiswa Contoh',
                'tingkat_peringatan' => 'Pertama',
                'tindakan_perbaikan' => 'Mengikuti pembinaan.',
                'isi_surat' => 'Isi surat peringatan.',
                'penandatangan' => 'Petugas Contoh',
                'jabatan_penandatangan' => 'Petugas',
            ],
            'surat_pemanggilan' => [
                'pihak_terkait' => 'Mahasiswa Contoh',
                'alasan_pemanggilan' => 'Klarifikasi laporan.',
                'tanggal_agenda' => '2026-12-05',
                'waktu_agenda' => '09:00',
                'lokasi_agenda' => 'Ruang Konseling',
                'isi_surat' => 'Isi surat panggilan.',
                'penandatangan' => 'Petugas Contoh',
                'jabatan_penandatangan' => 'Petugas',
            ],
            'surat_panggilan_klarifikasi' => [
                'pihak_terkait' => 'Mahasiswa Contoh',
                'alasan_pemanggilan' => 'Klarifikasi laporan.',
                'tanggal_agenda' => '2026-12-05',
                'waktu_agenda' => '09:00',
                'lokasi_agenda' => 'Ruang Konseling',
                'isi_surat' => 'Isi surat klarifikasi.',
                'penandatangan' => 'Petugas Contoh',
                'jabatan_penandatangan' => 'Petugas',
            ],
            'surat_rujukan_konseling_rehab' => [
                'pihak_terkait' => 'Mahasiswa Contoh',
                'tujuan_rujukan' => 'Pusat Konseling',
                'alamat_rujukan' => 'Kampus POLINELA',
                'catatan_rujukan' => 'Mohon memberikan pendampingan.',
                'isi_surat' => 'Isi surat rujukan.',
                'penandatangan' => 'Petugas Contoh',
                'jabatan_penandatangan' => 'Petugas',
            ],
            'surat_berita_acara_pemeriksaan' => [
                'nomor_surat' => '0001/BAP/SATGAS-AN/2026',
                'nama_mahasiswa' => 'Mahasiswa Contoh',
                'npm_prodi' => '22141101 / Agribisnis',
                'kategori_temuan' => 'Sedang',
                'waktu_tempat_kejadian' => '04 Desember 2026, Gedung Utama.',
                'barang_bukti' => 'Tidak ada.',
                'keterangan_singkat' => 'Keterangan hasil pemeriksaan.',
                'pernyataan' => 'Terperiksa menjelaskan bahwa ...',
            ],
            'surat_pernyataan_wajib_lapor' => [
                'nomor_surat' => 'SPN/WL/'.now()->year.'/0001',
                'nama_mahasiswa' => 'Mahasiswa Contoh',
                'npm_prodi' => '22141101 / Agribisnis',
                'hari_wajib_lapor' => 'Senin dan Kamis',
                'waktu_wajib_lapor' => '09:00',
            ],
            default => [],
        };
    }
}
