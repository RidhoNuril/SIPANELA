<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk surat yang diterbitkan berdasarkan berita acara sidak.
        Schema::create('surat_kasus', function (Blueprint $table) {
            $table->increments('id_surat');
            $table->unsignedInteger('id_berita_acara');
            $table->unsignedInteger('id_pembuat');
            $table->string('jenis_surat', 40);
            $table->string('nomor_surat', 60)->unique();
            $table->date('tanggal_surat');
            $table->json('data_surat');
            $table->json('foto_bukti')->nullable();
            $table->timestamps();

            $table->foreign('id_berita_acara')
                ->references('id_berita_acara')
                ->on('berita_acara_sidak')
                ->restrictOnDelete();
            $table->foreign('id_pembuat')->references('id_users')->on('users')->restrictOnDelete();
            $table->index(['id_berita_acara', 'tanggal_surat']);
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('surat_kasus');
    }
};
