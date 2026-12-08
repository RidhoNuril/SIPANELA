<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk kategori untuk pengelompokan artikel.
        Schema::create('kategori_artikel', function (Blueprint $table) {
            $table->increments('id_category');
            $table->string('nama_kategori', 50);
        });

        // Membuat tabel untuk konten artikel dan metadata publikasinya.
        Schema::create('artikel', function (Blueprint $table) {
            $table->increments('id_artikel');
            $table->unsignedInteger('id_user');
            $table->unsignedInteger('id_category');
            $table->string('judul', 150);
            $table->text('deskripsi');
            $table->string('file_foto', 75);
            $table->timestamp('tanggal_upload');
            $table->boolean('is_public');

            $table->foreign('id_user')->references('id_users')->on('users');
            $table->foreign('id_category')->references('id_category')->on('kategori_artikel');
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('artikel');
        Schema::dropIfExists('kategori_artikel');
    }
};
