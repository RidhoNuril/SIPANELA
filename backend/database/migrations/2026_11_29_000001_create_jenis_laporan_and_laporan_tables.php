<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk daftar kategori jenis laporan.
        Schema::create('jenis_laporan', function (Blueprint $table) {
            $table->increments('id_jenis');
            $table->string('nama_jenis', 30);
            $table->text('deskripsi');
        });

        // Membuat tabel untuk data laporan beserta status dan penugasannya.
        Schema::create('laporan', function (Blueprint $table) {
            $table->increments('id_laporan');
            $table->unsignedInteger('id_user');
            $table->unsignedInteger('id_jenis');
            $table->text('deskripsi_kejadian');
            $table->string('nama_tempat', 100);
            $table->string('detail_tempat', 150)->nullable();
            $table->timestamp('waktu_kejadian');
            $table->enum('status', ['menunggu', 'diverifikasi', 'investigasi', 'selesai', 'ditolak']);
            $table->timestamp('tanggal_laporan');
            $table->unsignedInteger('id_petugas')->nullable();
            $table->enum('tingkat_penanganan', ['rendah', 'sedang', 'tinggi'])->nullable()->default(null);

            $table->foreign('id_user')->references('id_users')->on('users');
            $table->foreign('id_jenis')->references('id_jenis')->on('jenis_laporan');
            $table->foreign('id_petugas')->references('id_users')->on('users')->nullOnDelete();
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('laporan');
        Schema::dropIfExists('jenis_laporan');
    }
};
