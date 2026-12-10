<?php

namespace Tests\Feature;

use App\Models\BeritaAcaraSidak;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\SuratKasus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BeritaAcaraSidakApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_field_inspections(): void
    {
        $this->getJson('/api/field-inspections')
            ->assertUnauthorized()
            ->assertJsonPath('status', 'error');
    }

    public function test_reporter_cannot_create_a_field_inspection(): void
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);

        $this->actingAs($reporter, 'web')
            ->postJson('/api/field-inspections', $this->validPayload())
            ->assertForbidden();
    }

    public function test_superadmin_can_create_a_standalone_inspection_with_photos(): void
    {
        Storage::fake('local');
        $superadmin = User::factory()->create(['role' => 'superadmin']);

        $response = $this->actingAs($superadmin, 'web')
            ->post('/api/field-inspections', $this->validPayload([
                'foto_hasil' => [UploadedFile::fake()->image('hasil-sidak.jpg')],
            ]), ['Accept' => 'application/json']);

        $response->assertCreated()
            ->assertJsonPath('data.berita_acara.id_laporan', null)
            ->assertJsonPath('data.berita_acara.tingkat_pelanggaran', 'sedang')
            ->assertJsonCount(1, 'data.berita_acara.foto_hasil');

        $inspection = $response->json('data.berita_acara');
        $storedPhoto = BeritaAcaraSidak::query()->findOrFail($inspection['id_berita_acara'])->foto_hasil[0];
        Storage::disk('local')->assertExists($storedPhoto);

        $this->actingAs($superadmin, 'web')
            ->get('/api/field-inspections/'.$inspection['id_berita_acara'].'/photos/0')
            ->assertOk();
    }

    public function test_heic_upload_reports_missing_runtime_support(): void
    {
        if (
            class_exists(\Imagick::class)
            && (\Imagick::queryFormats('HEIC') !== [] || \Imagick::queryFormats('HEIF') !== [])
        ) {
            $this->markTestSkipped('This runtime supports HEIC conversion.');
        }

        Storage::fake('local');
        $superadmin = User::factory()->create(['role' => 'superadmin']);

        $this->actingAs($superadmin, 'web')
            ->post('/api/field-inspections', $this->validPayload([
                'foto_hasil' => [UploadedFile::fake()->create('hasil-sidak.heic', 100, 'image/heic')],
            ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['foto_hasil']]]);
    }

    public function test_edit_can_remove_a_saved_photo_and_add_a_replacement(): void
    {
        Storage::fake('local');
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $firstPhoto = UploadedFile::fake()->image('first.jpg')
            ->storeAs('field-inspections', 'first.jpg', 'local');
        $secondPhoto = UploadedFile::fake()->image('second.jpg')
            ->storeAs('field-inspections', 'second.jpg', 'local');
        $inspection = BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $superadmin->getKey(),
            'foto_hasil' => [$firstPhoto, $secondPhoto],
        ]);

        $response = $this->actingAs($superadmin, 'web')
            ->post('/api/field-inspections/'.$inspection->id_berita_acara, [
                '_method' => 'PUT',
                ...$this->validPayload(),
                'foto_hasil_hapus' => json_encode([0]),
                'foto_hasil' => [UploadedFile::fake()->image('replacement.jpg')],
            ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonCount(2, 'data.berita_acara.foto_hasil');

        $updatedInspection = $inspection->fresh();
        $this->assertSame($secondPhoto, $updatedInspection->foto_hasil[0]);
        Storage::disk('local')->assertMissing($firstPhoto);
        Storage::disk('local')->assertExists($secondPhoto);
        Storage::disk('local')->assertExists($updatedInspection->foto_hasil[1]);
    }

    public function test_edit_rejects_photo_deletion_indexes_not_owned_by_the_record(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $inspection = BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $superadmin->getKey(),
            'foto_hasil' => ['field-inspections/photo.jpg'],
        ]);

        $this->actingAs($superadmin, 'web')
            ->putJson('/api/field-inspections/'.$inspection->id_berita_acara, [
                ...$this->validPayload(),
                'foto_hasil_hapus' => [7],
            ])
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['foto_hasil_hapus.0']]]);

        $this->assertSame(['field-inspections/photo.jpg'], $inspection->fresh()->foto_hasil);
    }

    public function test_petugas_can_link_an_assigned_report_but_not_an_unassigned_report(): void
    {
        $petugas = User::factory()->create(['role' => 'petugas']);
        $otherPetugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $assignedReport = $this->createReport($reporter, $otherPetugas);
        $assignedReport->update(['id_petugas' => $petugas->getKey()]);
        $unassignedReport = $this->createReport($reporter, $otherPetugas);

        $this->actingAs($petugas, 'web')
            ->postJson('/api/field-inspections', $this->validPayload([
                'id_laporan' => $assignedReport->id_laporan,
            ]))
            ->assertCreated()
            ->assertJsonPath('data.berita_acara.id_laporan', $assignedReport->id_laporan);

        $this->actingAs($petugas, 'web')
            ->postJson('/api/field-inspections', $this->validPayload([
                'id_laporan' => $unassignedReport->id_laporan,
            ]))
            ->assertNotFound();

        $this->assertDatabaseHas('berita_acara_sidak', [
            'id_laporan' => $assignedReport->id_laporan,
            'id_pembuat' => $petugas->getKey(),
        ]);
    }

    public function test_petugas_only_sees_and_edits_their_own_inspections(): void
    {
        $petugas = User::factory()->create(['role' => 'petugas']);
        $anotherPetugas = User::factory()->create(['role' => 'petugas']);
        $ownInspection = BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $petugas->getKey(),
        ]);
        $otherInspection = BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $anotherPetugas->getKey(),
        ]);

        $this->actingAs($petugas, 'web')
            ->getJson('/api/field-inspections')
            ->assertOk()
            ->assertJsonCount(1, 'data.berita_acara')
            ->assertJsonPath('data.berita_acara.0.id_berita_acara', $ownInspection->id_berita_acara);

        $this->actingAs($petugas, 'web')
            ->getJson('/api/field-inspections/'.$otherInspection->id_berita_acara)
            ->assertNotFound();

        $this->actingAs($petugas, 'web')
            ->putJson('/api/field-inspections/'.$ownInspection->id_berita_acara, $this->validPayload([
                'tingkat_pelanggaran' => 'berat',
            ]))
            ->assertOk()
            ->assertJsonPath('data.berita_acara.tingkat_pelanggaran', 'berat');
    }

    public function test_user_with_field_inspections_cannot_be_deleted(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $petugas->getKey(),
        ]);

        $this->actingAs($superadmin, 'web')
            ->deleteJson('/api/users/'.$petugas->getKey())
            ->assertStatus(409);

        $this->assertDatabaseHas('users', ['id_users' => $petugas->getKey()]);
    }

    public function test_inspection_with_case_letters_cannot_be_deleted(): void
    {
        $staff = User::factory()->create(['role' => 'superadmin']);
        $inspection = BeritaAcaraSidak::query()->create([
            ...$this->validPayload(),
            'id_pembuat' => $staff->getKey(),
        ]);
        SuratKasus::query()->create([
            'id_berita_acara' => $inspection->id_berita_acara,
            'id_pembuat' => $staff->getKey(),
            'jenis_surat' => 'surat_peringatan',
            'nomor_surat' => 'SPN/SP/2026/3001',
            'tanggal_surat' => '2026-12-04',
            'data_surat' => [
                'pihak_terkait' => 'Mahasiswa Contoh',
                'tingkat_peringatan' => 'Pertama',
                'tindakan_perbaikan' => 'Mengikuti pembinaan.',
                'isi_surat' => 'Isi surat peringatan.',
            ],
        ]);

        $this->actingAs($staff, 'web')
            ->deleteJson('/api/field-inspections/'.$inspection->id_berita_acara)
            ->assertStatus(409)
            ->assertJsonPath('message', 'Berita acara tidak dapat dihapus karena sudah memiliki surat kasus.');

        $this->assertDatabaseHas('berita_acara_sidak', [
            'id_berita_acara' => $inspection->id_berita_acara,
        ]);
    }

    public function test_record_fields_and_severity_are_validated(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);

        $this->actingAs($superadmin, 'web')
            ->postJson('/api/field-inspections', $this->validPayload([
                'tingkat_pelanggaran' => 'kritis',
                'anggota_sidak' => [],
            ]))
            ->assertUnprocessable()
            ->assertJsonStructure(['data' => ['errors' => ['tingkat_pelanggaran', 'anggota_sidak']]]);
    }

    private function validPayload(array $overrides = []): array
    {
        return array_replace([
            'tanggal_sidak' => '2026-12-03',
            'waktu_sidak' => '10:30',
            'lokasi_sidak' => 'Gedung Utama lantai 1',
            'anggota_sidak' => ['Petugas A', 'Petugas B'],
            'pihak_ditemui' => 'Pengurus Gedung',
            'kontak_pihak' => '08123456789',
            'uraian_temuan' => 'Ditemukan barang yang perlu diperiksa.',
            'barang_bukti' => ['Satu unit barang'],
            'saksi' => ['Saksi A'],
            'tingkat_pelanggaran' => 'sedang',
        ], $overrides);
    }

    private function createReport(User $reporter, User $petugas): Laporan
    {
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Pelanggaran',
            'deskripsi' => 'Laporan dugaan pelanggaran.',
        ]);

        return Laporan::query()->create([
            'id_user' => $reporter->getKey(),
            'id_petugas' => $petugas->getKey(),
            'id_jenis' => $jenis->id_jenis,
            'deskripsi_kejadian' => 'Laporan terkait kejadian.',
            'nama_tempat' => 'Gedung Utama',
            'detail_tempat' => 'Lantai satu',
            'waktu_kejadian' => now(),
            'status' => 'menunggu',
            'tanggal_laporan' => now(),
        ]);
    }
}
