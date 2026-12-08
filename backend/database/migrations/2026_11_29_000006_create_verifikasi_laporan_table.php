<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk riwayat verifikasi dan catatan penanganan laporan.
        Schema::create('verifikasi_laporan', function (Blueprint $table) {
            $table->increments('id_verifikasi');
            $table->unsignedInteger('id_laporan');
            $table->unsignedInteger('id_user');
            $table->string('status_verifikasi', 20);
            $table->text('catatan_pelapor');
            $table->text('catatan_petugas')->nullable();
            $table->timestamp('tanggal_verifikasi');

            $table->foreign('id_laporan')->references('id_laporan')->on('laporan');
            $table->foreign('id_user')->references('id_users')->on('users');
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('verifikasi_laporan');
    }
};
