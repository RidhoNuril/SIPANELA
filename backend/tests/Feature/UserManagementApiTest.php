<?php

namespace Tests\Feature;

use App\Models\JenisLaporan;
use App\Models\KategoriArtikel;
use App\Models\Laporan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UserManagementApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_deleting_user_removes_related_records_recursively_and_preserves_shared_records(): void
    {
        $superadmin = User::factory()->create(['role' => 'superadmin']);
        $user = User::factory()->create(['role' => 'petugas']);
        $otherUser = User::factory()->create(['role' => 'pelapor']);
        $jenis = JenisLaporan::query()->create([
            'nama_jenis' => 'Pengaduan',
            'deskripsi' => 'Laporan pengaduan masyarakat.',
        ]);
        $category = KategoriArtikel::query()->create(['nama_kategori' => 'Edukasi']);

        $reportedByUser = $this->createReport($user, $jenis);
        $assignedToUser = $this->createReport($otherUser, $jenis, $user);
        $unrelatedReport = $this->createReport($otherUser, $jenis);

        foreach ([$reportedByUser, $assignedToUser, $unrelatedReport] as $report) {
            DB::table('bukti_pendukung')->insert([
                'id_laporan' => $report->id_laporan,
                'file_path' => 'evidence.jpg',
                'tanggal_upload' => now(),
            ]);
        }

        DB::table('survey')->insert([
            [
                'id_users' => $otherUser->getKey(),
                'id_laporan' => $assignedToUser->id_laporan,
                'jawaban_detail' => json_encode(['rating' => 5]),
                'tanggal_pengisian' => now(),
            ],
            [
                'id_users' => $user->getKey(),
                'id_laporan' => $unrelatedReport->id_laporan,
                'jawaban_detail' => json_encode(['rating' => 4]),
                'tanggal_pengisian' => now(),
            ],
        ]);

        DB::table('verifikasi_laporan')->insert([
            [
                'id_laporan' => $assignedToUser->id_laporan,
                'id_user' => $otherUser->getKey(),
                'status_verifikasi' => 'diverifikasi',
                'catatan_pelapor' => 'Terverifikasi.',
                'catatan_petugas' => null,
                'tanggal_verifikasi' => now(),
            ],
            [
                'id_laporan' => $unrelatedReport->id_laporan,
                'id_user' => $user->getKey(),
                'status_verifikasi' => 'diverifikasi',
                'catatan_pelapor' => 'Terverifikasi.',
                'catatan_petugas' => null,
                'tanggal_verifikasi' => now(),
            ],
        ]);

        DB::table('notifikasi')->insert([
            [
                'id_users' => $otherUser->getKey(),
                'id_laporan' => $assignedToUser->id_laporan,
                'judul' => 'Laporan diperbarui',
                'pesan' => 'Status laporan diperbarui.',
                'status_baca' => false,
                'tanggal' => now(),
            ],
            [
                'id_users' => $user->getKey(),
                'id_laporan' => $unrelatedReport->id_laporan,
                'judul' => 'Laporan diperbarui',
                'pesan' => 'Status laporan diperbarui.',
                'status_baca' => false,
                'tanggal' => now(),
            ],
        ]);

        DB::table('artikel')->insert([
            [
                'id_user' => $user->getKey(),
                'id_category' => $category->id_category,
                'judul' => 'Artikel user',
                'deskripsi' => 'Artikel yang akan dihapus.',
                'file_foto' => 'user.jpg',
                'tanggal_upload' => now(),
                'is_public' => false,
            ],
            [
                'id_user' => $otherUser->getKey(),
                'id_category' => $category->id_category,
                'judul' => 'Artikel user lain',
                'deskripsi' => 'Artikel yang tetap ada.',
                'file_foto' => 'other.jpg',
                'tanggal_upload' => now(),
                'is_public' => false,
            ],
        ]);

        DB::table('sessions')->insert([
            'id' => 'target-session',
            'user_id' => $user->getKey(),
            'ip_address' => '127.0.0.1',
            'user_agent' => 'test',
            'payload' => 'session',
            'last_activity' => now()->timestamp,
        ]);
        $user->createToken('test-token');
        DB::table('password_reset_tokens')->insert([
            'email' => $user->email,
            'token' => 'reset-token',
            'created_at' => now(),
        ]);

        $this->actingAs($superadmin, 'web')
            ->deleteJson('/api/users/'.$user->getKey())
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $this->assertDatabaseMissing('users', ['id_users' => $user->getKey()]);
        $this->assertDatabaseMissing('laporan', ['id_laporan' => $reportedByUser->id_laporan]);
        $this->assertDatabaseMissing('laporan', ['id_laporan' => $assignedToUser->id_laporan]);
        $this->assertDatabaseHas('laporan', ['id_laporan' => $unrelatedReport->id_laporan]);
        $this->assertDatabaseMissing('bukti_pendukung', ['id_laporan' => $reportedByUser->id_laporan]);
        $this->assertDatabaseMissing('bukti_pendukung', ['id_laporan' => $assignedToUser->id_laporan]);
        $this->assertDatabaseHas('bukti_pendukung', ['id_laporan' => $unrelatedReport->id_laporan]);
        $this->assertDatabaseMissing('survey', ['id_users' => $user->getKey()]);
        $this->assertDatabaseMissing('survey', ['id_laporan' => $assignedToUser->id_laporan]);
        $this->assertDatabaseMissing('verifikasi_laporan', ['id_user' => $user->getKey()]);
        $this->assertDatabaseMissing('verifikasi_laporan', ['id_laporan' => $assignedToUser->id_laporan]);
        $this->assertDatabaseMissing('notifikasi', ['id_users' => $user->getKey()]);
        $this->assertDatabaseMissing('notifikasi', ['id_laporan' => $assignedToUser->id_laporan]);
        $this->assertDatabaseMissing('artikel', ['judul' => 'Artikel user']);
        $this->assertDatabaseHas('artikel', ['judul' => 'Artikel user lain']);
        $this->assertDatabaseHas('kategori_artikel', ['id_category' => $category->id_category]);
        $this->assertDatabaseHas('jenis_laporan', ['id_jenis' => $jenis->id_jenis]);
        $this->assertDatabaseMissing('sessions', ['id' => 'target-session']);
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->getKey()]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    }

    private function createReport(User $reporter, JenisLaporan $jenis, ?User $petugas = null): Laporan
    {
        return Laporan::query()->create([
            'id_user' => $reporter->getKey(),
            'id_petugas' => $petugas?->getKey(),
            'id_jenis' => $jenis->id_jenis,
            'deskripsi_kejadian' => 'Aktivitas mencurigakan di area kampus.',
            'nama_tempat' => 'Gedung GSG POLINELA',
            'detail_tempat' => 'Dekat gerbang utama',
            'waktu_kejadian' => now(),
            'status' => 'menunggu',
            'tanggal_laporan' => now(),
        ]);
    }
}
