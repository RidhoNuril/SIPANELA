<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk notifikasi yang diterima pengguna.
        Schema::create('notifikasi', function (Blueprint $table) {
            $table->increments('id_notifikasi');
            $table->unsignedInteger('id_users');
            $table->unsignedInteger('id_laporan');
            $table->string('judul', 75);
            $table->text('pesan');
            $table->boolean('status_baca');
            $table->timestamp('tanggal');

            $table->foreign('id_users')->references('id_users')->on('users');
            $table->foreign('id_laporan')->references('id_laporan')->on('laporan');
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('notifikasi');
    }
};
