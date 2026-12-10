<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk jawaban survei kepuasan terkait laporan.
        Schema::create('survey', function (Blueprint $table) {
            $table->increments('id_survey');
            $table->unsignedInteger('id_users');
            $table->unsignedInteger('id_laporan');
            $table->json('jawaban_detail');
            $table->timestamp('tanggal_pengisian');

            $table->foreign('id_users')->references('id_users')->on('users');
            $table->foreign('id_laporan')->references('id_laporan')->on('laporan');
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('survey');
    }
};
