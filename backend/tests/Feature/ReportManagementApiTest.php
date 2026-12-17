<?php

namespace Tests\Feature;

use App\Models\BeritaAcaraSidak;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ReportManagementApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_incoming_reports(): void
    {
        $this->getJson('/api/reports')
            ->assertUnauthorized()
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('data', null);
    }

    public function test_report_and_verification_tables_have_the_refactored_columns(): void
    {
        $this->assertTrue(Schema::hasColumn('laporan', 'tingkat_pelanggaran'));
        $this->assertFalse(Schema::hasColumn('laporan', 'catatan_penanganan'));
        $this->assertFalse(Schema::hasColumn('laporan', 'hasil_akhir'));
        $this->assertFalse(Schema::hasColumn('verifikasi_laporan', 'catatan'));
        $this->assertTrue(Schema::hasColumn('verifikasi_laporan', 'catatan_pelapor'));
        $this->assertTrue(Schema::hasColumn('verifikasi_laporan', 'catatan_petugas'));
    }

    public function test_superadmin_can_list_all_reports(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $jenis = $this->createJenis();
        $this->createReport($reporter, $jenis, null);
        $this->createReport($reporter, $jenis, $petugas);

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonCount(2, 'data.reports');
    }

    public function test_report_list_can_filter_out_reports_with_a_field_inspection(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $jenis = $this->createJenis();
        $reportWithInspection = $this->createReport($reporter, $jenis, null);
        $reportWithoutInspection = $this->createReport($reporter, $jenis, null);
        $this->createBeritaAcara($reportWithInspection, $superadmin);

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports?without_berita_acara=1')
            ->assertOk()
            ->assertJsonCount(1, 'data.reports')
            ->assertJsonPath('data.reports.0.id_laporan', $reportWithoutInspection->id_laporan);
    }

    public function test_report_list_and_detail_include_the_violation_level(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);
        $report->update(['tingkat_pelanggaran' => 'sedang']);

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports')
            ->assertOk()
            ->assertJsonPath('data.reports.0.tingkat_pelanggaran', 'sedang');

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports/'.$report->id_laporan)
            ->assertOk()
            ->assertJsonPath('data.report.tingkat_pelanggaran', 'sedang');
    }

    public function test_assignment_saves_and_validates_the_violation_level(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => $petugas->getKey(),
                'tingkat_pelanggaran' => 'berat',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.tingkat_pelanggaran', 'berat');

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'tingkat_pelanggaran' => 'berat',
        ]);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => $petugas->getKey(),
                'tingkat_pelanggaran' => 'invalid',
            ])
            ->assertUnprocessable();
    }

    public function test_report_update_can_set_or_clear_the_violation_level(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'tingkat_pelanggaran' => 'ringan',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.tingkat_pelanggaran', 'ringan');

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'tingkat_pelanggaran' => null,
            ])
            ->assertOk()
            ->assertJsonPath('data.report.tingkat_pelanggaran', null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'tingkat_pelanggaran' => 'invalid',
            ])
            ->assertUnprocessable();

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'tingkat_pelanggaran' => null,
        ]);
    }

    public function test_petugas_only_sees_and_opens_assigned_reports(): void
    {
        $petugas = User::factory()->create(['role' => 'petugas']);
        $anotherPetugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $jenis = $this->createJenis();
        $assignedReport = $this->createReport($reporter, $jenis, $petugas);
        $otherReport = $this->createReport($reporter, $jenis, $anotherPetugas);

        $this->actingAs($petugas, 'web')
            ->getJson('/api/reports')
            ->assertOk()
            ->assertJsonCount(1, 'data.reports')
            ->assertJsonPath('data.reports.0.id_laporan', $assignedReport->id_laporan);

        $this->actingAs($petugas, 'web')
            ->getJson('/api/reports/'.$otherReport->id_laporan)
            ->assertNotFound();
    }

    public function test_superadmin_can_assign_a_report_to_a_petugas(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => $petugas->getKey(),
            ])
            ->assertOk()
            ->assertJsonPath('data.report.id_petugas', $petugas->getKey());

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'id_petugas' => $petugas->getKey(),
        ]);
        $this->assertDatabaseHas('notifikasi', [
            'id_users' => $petugas->getKey(),
            'id_laporan' => $report->id_laporan,
            'judul' => 'Laporan ditugaskan kepada Anda',
            'status_baca' => false,
        ]);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => null,
            ])
            ->assertOk()
            ->assertJsonPath('data.report.id_petugas', null)
            ->assertJsonPath('data.report.status', 'menunggu');
    }

    public function test_superadmin_can_read_phone_numbers_for_petugas_assignees(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create([
            'role' => 'petugas',
            'no_hp' => '08123456789',
        ]);

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports/assignees')
            ->assertOk()
            ->assertJsonPath('data.users.0.id_users', $petugas->getKey())
            ->assertJsonPath('data.users.0.no_hp', $petugas->no_hp);
    }

    public function test_superadmin_does_not_notify_a_petugas_when_report_is_not_assigned(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'diverifikasi',
                'catatan_pelapor' => 'Laporan sedang ditinjau.',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('notifikasi', [
            'id_users' => $petugas->getKey(),
            'id_laporan' => $report->id_laporan,
        ]);
    }

    public function test_petugas_can_update_status_but_cannot_assign_reports(): void
    {
        $petugas = User::factory()->create([
            'role' => 'petugas',
            'no_hp' => '08123456789',
        ]);
        $anotherPetugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), $petugas);

        $this->actingAs($petugas, 'web')
            ->getJson('/api/reports/'.$report->id_laporan)
            ->assertOk()
            ->assertJsonPath('data.report.petugas_no_hp', $petugas->no_hp);

        $this->actingAs($petugas, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'diverifikasi',
                'catatan_pelapor' => 'Laporan sedang diverifikasi.',
            ])
            ->assertOk();

        $this->actingAs($petugas, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'investigasi',
                'catatan_pelapor' => 'Pemeriksaan sedang berlangsung.',
                'catatan_petugas' => 'Koordinasikan pemeriksaan lanjutan.',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.status', 'investigasi')
            ->assertJsonPath('data.report.petugas_no_hp', $petugas->no_hp)
            ->assertJsonPath('data.report.riwayat_verifikasi.0.catatan_pelapor', 'Pemeriksaan sedang berlangsung.')
            ->assertJsonPath('data.report.riwayat_verifikasi.0.catatan_petugas', 'Koordinasikan pemeriksaan lanjutan.');

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'status' => 'investigasi',
            'id_petugas' => $petugas->getKey(),
        ]);

        $this->actingAs($petugas, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'ditolak',
                'catatan_pelapor' => 'Laporan ditolak.',
            ])
            ->assertForbidden();

        $this->actingAs($petugas, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => $anotherPetugas->getKey(),
            ])
            ->assertForbidden();
    }

    public function test_status_update_does_not_process_assignment_input(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $anotherPetugas = User::factory()->create(['role' => 'petugas']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), $petugas);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'diverifikasi',
                'catatan_pelapor' => 'Laporan sedang diperiksa.',
                'id_petugas' => $anotherPetugas->getKey(),
            ])
            ->assertOk()
            ->assertJsonPath('data.report.status', 'diverifikasi')
            ->assertJsonPath('data.report.id_petugas', $petugas->getKey());

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'id_petugas' => $petugas->getKey(),
        ]);
    }

    public function test_status_updates_follow_the_ordered_progression_and_append_audit_rows(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'investigasi',
                'catatan_pelapor' => 'Mencoba melompati tahap verifikasi.',
            ])
            ->assertUnprocessable();

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'diverifikasi',
                'catatan_pelapor' => 'Laporan sedang diverifikasi.',
            ])
            ->assertOk();

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'investigasi',
                'catatan_pelapor' => 'Penanganan sedang berlangsung.',
                'catatan_petugas' => 'Periksa bukti tambahan.',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.status', 'investigasi');

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'diverifikasi',
                'catatan_pelapor' => 'Mencoba kembali ke tahap sebelumnya.',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Status laporan hanya dapat diubah ke tahap berikutnya secara berurutan.');

        $this->assertDatabaseCount('verifikasi_laporan', 2);
        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'status' => 'investigasi',
        ]);
        $this->assertDatabaseHas('verifikasi_laporan', [
            'id_laporan' => $report->id_laporan,
            'id_user' => $superadmin->getKey(),
            'status_verifikasi' => 'investigasi',
            'catatan_pelapor' => 'Penanganan sedang berlangsung.',
        ]);
        $this->assertDatabaseHas('verifikasi_laporan', [
            'id_laporan' => $report->id_laporan,
            'status_verifikasi' => 'diverifikasi',
            'catatan_pelapor' => 'Laporan sedang diverifikasi.',
        ]);
    }

    public function test_superadmin_can_reject_an_active_report(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'ditolak',
                'catatan_pelapor' => 'Laporan tidak valid.',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.status', 'ditolak');
    }

    public function test_report_cannot_be_completed_without_a_field_inspection(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);
        $report->update(['status' => 'investigasi']);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'selesai',
                'catatan_pelapor' => 'Laporan telah selesai ditangani.',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Berita Acara wajib dibuat terlebih dahulu sebelum menyelesaikan laporan.');

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'status' => 'investigasi',
        ]);
        $this->assertDatabaseCount('verifikasi_laporan', 0);
    }

    public function test_report_can_be_completed_when_a_field_inspection_exists(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);
        $report->update(['status' => 'investigasi']);
        $inspection = $this->createBeritaAcara($report, $superadmin);

        $this->actingAs($superadmin, 'web')
            ->getJson('/api/reports/'.$report->id_laporan)
            ->assertOk()
            ->assertJsonPath('data.report.berita_acara_sidak.0.id_berita_acara', $inspection->id_berita_acara);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan, [
                'status' => 'selesai',
                'catatan_pelapor' => 'Laporan telah selesai ditangani.',
            ])
            ->assertOk()
            ->assertJsonPath('data.report.status', 'selesai')
            ->assertJsonPath('data.report.riwayat_verifikasi.0.catatan_pelapor', 'Laporan telah selesai ditangani.');

        $this->assertDatabaseHas('laporan', [
            'id_laporan' => $report->id_laporan,
            'status' => 'selesai',
        ]);
    }

    public function test_superadmin_cannot_assign_a_report_to_a_non_petugas(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $report = $this->createReport($reporter, $this->createJenis(), null);

        $this->actingAs($superadmin, 'web')
            ->patchJson('/api/reports/'.$report->id_laporan.'/assignment', [
                'id_petugas' => $reporter->getKey(),
            ])
            ->assertUnprocessable()
            ->assertJsonPath('status', 'error');
    }

    private function createJenis(): JenisLaporan
    {
        return JenisLaporan::query()->create([
            'nama_jenis' => 'Penyalahgunaan Narkotika',
            'deskripsi' => 'Laporan dugaan penyalahgunaan narkotika.',
        ]);
    }

    private function createReport(User $reporter, JenisLaporan $jenis, ?User $petugas): Laporan
    {
        return Laporan::query()->create([
            'id_user' => $reporter->getKey(),
            'id_petugas' => $petugas?->getKey(),
            'id_jenis' => $jenis->id_jenis,
            'deskripsi_kejadian' => 'Aktivitas mencurigakan di area kampus.',
            'nama_tempat' => 'Gedung GSG POLINELA',
            'detail_tempat' => 'Sisi tangga dekat gerbang utama',
            'waktu_kejadian' => now(),
            'status' => 'menunggu',
            'tanggal_laporan' => now(),
        ]);
    }

    private function createBeritaAcara(Laporan $report, User $creator): BeritaAcaraSidak
    {
        return BeritaAcaraSidak::query()->create([
            'id_laporan' => $report->id_laporan,
            'id_pembuat' => $creator->getKey(),
            'tanggal_sidak' => '2026-12-03',
            'waktu_sidak' => '10:30:00',
            'lokasi_sidak' => 'Gedung Utama lantai 1',
            'anggota_sidak' => ['Petugas A'],
            'pihak_ditemui' => 'Pengurus Gedung',
            'kontak_pihak' => null,
            'uraian_temuan' => 'Pemeriksaan selesai.',
            'barang_bukti' => [],
            'saksi' => [],
            'tingkat_pelanggaran' => 'ringan',
            'foto_hasil' => [],
        ]);
    }
}
