<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk berkas bukti yang terkait dengan laporan.
        Schema::create('bukti_pendukung', function (Blueprint $table) {
            $table->increments('id_bukti');
            $table->unsignedInteger('id_laporan');
            $table->string('file_path', 65);
            $table->timestamp('tanggal_upload');

            $table->foreign('id_laporan')->references('id_laporan')->on('laporan');
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('bukti_pendukung');
    }
};
