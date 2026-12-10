<?php

namespace Tests\Feature;

use App\Models\BuktiPendukung;
use App\Models\JenisLaporan;
use App\Models\Laporan;
use App\Models\User;
use App\Models\VerifikasiLaporan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MyReportApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_read_their_report(): void
    {
        $this->getJson('/api/my-reports')
            ->assertUnauthorized();
    }

    public function test_guest_cannot_read_evidence(): void
    {
        $this->getJson('/api/my-reports/evidence/1')
            ->assertUnauthorized();
    }

    public function test_user_receives_only_their_latest_report(): void
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $anotherReporter = User::factory()->create(['role' => 'pelapor']);
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Penyalahgunaan Narkotika',
            'deskripsi' => 'Laporan dugaan penyalahgunaan narkotika.',
        ]);

        $ownedReport = $this->createReport($reporter, $jenis, '2026-11-29 17:00:00');
        $latestOwnedReport = $this->createReport($reporter, $jenis, '2026-11-29 18:00:00');
        $this->createReport($anotherReporter, $jenis, '2026-11-29 20:00:00');

        $this->actingAs($reporter, 'web')
            ->getJson('/api/my-reports')
            ->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.report.id_laporan', $latestOwnedReport->id_laporan)
            ->assertJsonPath('data.report.kategori', $jenis->nama_jenis);

        $this->assertNotSame($ownedReport->id_laporan, $latestOwnedReport->id_laporan);
    }

    public function test_user_without_reports_receives_an_empty_result(): void
    {
        $user = User::factory()->create(['role' => 'pelapor']);

        $this->actingAs($user, 'web')
            ->getJson('/api/my-reports')
            ->assertOk()
            ->assertJsonPath('data.report', null);
    }

    public function test_reporter_can_read_all_public_verification_notes_but_not_internal_notes(): void
    {
        $reporter = User::factory()->create(['role' => 'pelapor']);
        $petugas = User::factory()->create(['role' => 'petugas']);
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Penyalahgunaan Narkotika',
            'deskripsi' => 'Laporan dugaan penyalahgunaan narkotika.',
        ]);
        $report = $this->createReport($reporter, $jenis, '2026-11-29 18:00:00');
        VerifikasiLaporan::query()->create([
            'id_laporan' => $report->id_laporan,
            'id_user' => $petugas->getKey(),
            'status_verifikasi' => 'menunggu',
            'catatan_pelapor' => 'Laporan telah diterima.',
            'catatan_petugas' => 'Catatan internal pertama.',
            'tanggal_verifikasi' => now()->subMinute(),
        ]);
        VerifikasiLaporan::query()->create([
            'id_laporan' => $report->id_laporan,
            'id_user' => $petugas->getKey(),
            'status_verifikasi' => 'diverifikasi',
            'catatan_pelapor' => 'Laporan sedang ditinjau.',
            'catatan_petugas' => 'Catatan internal rahasia.',
            'tanggal_verifikasi' => now(),
        ]);

        $this->actingAs($reporter, 'web')
            ->getJson('/api/my-reports')
            ->assertOk()
            ->assertJsonCount(2, 'data.report.riwayat_verifikasi')
            ->assertJsonPath('data.report.riwayat_verifikasi.0.status_verifikasi', 'diverifikasi')
            ->assertJsonPath('data.report.riwayat_verifikasi.0.catatan_pelapor', 'Laporan sedang ditinjau.')
            ->assertJsonPath('data.report.riwayat_verifikasi.1.status_verifikasi', 'menunggu')
            ->assertJsonPath('data.report.riwayat_verifikasi.1.catatan_pelapor', 'Laporan telah diterima.')
            ->assertJsonMissingPath('data.report.riwayat_verifikasi.0.catatan_petugas')
            ->assertJsonMissingPath('data.report.riwayat_verifikasi.1.catatan_petugas')
            ->assertJsonMissing(['Catatan internal pertama.'])
            ->assertJsonMissing(['Catatan internal rahasia.']);
    }

    public function test_user_can_read_evidence_from_their_report(): void
    {
        Storage::fake('local');

        $user = User::factory()->create(['role' => 'pelapor']);
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Penyalahgunaan Narkotika',
            'deskripsi' => 'Laporan dugaan penyalahgunaan narkotika.',
        ]);
        $report = $this->createReport($user, $jenis, '2026-11-29 18:00:00');
        $evidence = $this->createEvidence($report);

        $response = $this->actingAs($user, 'web')
            ->get('/api/my-reports/evidence/'.$evidence->id_bukti)
            ->assertOk()
            ->assertHeader('content-type', 'image/jpeg')
            ->assertHeader('x-content-type-options', 'nosniff');
        $this->assertStringContainsString('private', $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        $this->actingAs($user, 'web')
            ->get('/api/my-reports/evidence/'.$evidence->id_bukti, [
                'If-None-Match' => $response->headers->get('ETag'),
            ])
            ->assertOk();
    }

    public function test_user_cannot_read_another_users_evidence(): void
    {
        Storage::fake('local');

        $owner = User::factory()->create(['role' => 'pelapor']);
        $otherUser = User::factory()->create(['role' => 'pelapor']);
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Penyalahgunaan Narkotika',
            'deskripsi' => 'Laporan dugaan penyalahgunaan narkotika.',
        ]);
        $report = $this->createReport($owner, $jenis, '2026-11-29 18:00:00');
        $evidence = $this->createEvidence($report);

        $this->actingAs($otherUser, 'web')
            ->getJson('/api/my-reports/evidence/'.$evidence->id_bukti)
            ->assertNotFound();
    }

    private function createReport(User $user, JenisLaporan $jenis, string $createdAt): Laporan
    {
        return Laporan::query()->create([
            'id_user' => $user->getKey(),
            'id_jenis' => $jenis->id_jenis,
            'deskripsi_kejadian' => 'Aktivitas mencurigakan di area kampus.',
            'nama_tempat' => 'Gedung GSG POLINELA',
            'detail_tempat' => 'Sisi tangga dekat gerbang utama',
            'waktu_kejadian' => $createdAt,
            'status' => 'menunggu',
            'tanggal_laporan' => $createdAt,
        ]);
    }

    private function createEvidence(Laporan $report): BuktiPendukung
    {
        $path = 'reports/evidence/'.fake()->uuid().'.jpg';
        Storage::disk('local')->put($path, 'test image');

        return BuktiPendukung::query()->create([
            'id_laporan' => $report->id_laporan,
            'file_path' => $path,
            'tanggal_upload' => now(),
        ]);
    }
}
