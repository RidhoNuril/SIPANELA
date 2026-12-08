<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk hasil sidak lapangan dan dokumentasinya.
        Schema::create('berita_acara_sidak', function (Blueprint $table) {
            $table->increments('id_berita_acara');
            $table->unsignedInteger('id_laporan')->nullable();
            $table->unsignedInteger('id_pembuat');
            $table->date('tanggal_sidak');
            $table->time('waktu_sidak');
            $table->string('lokasi_sidak', 255);
            $table->json('anggota_sidak');
            $table->string('pihak_ditemui', 150);
            $table->string('kontak_pihak', 30)->nullable();
            $table->text('uraian_temuan');
            $table->json('barang_bukti');
            $table->json('saksi');
            $table->enum('tingkat_pelanggaran', ['ringan', 'sedang', 'berat']);
            $table->json('foto_hasil')->nullable();
            $table->timestamps();

            $table->foreign('id_laporan')->references('id_laporan')->on('laporan')->nullOnDelete();
            $table->foreign('id_pembuat')->references('id_users')->on('users')->restrictOnDelete();
            $table->index(['id_pembuat', 'tanggal_sidak']);
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('berita_acara_sidak');
    }
};
