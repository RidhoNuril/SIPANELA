<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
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

    public function down(): void
    {
        Schema::dropIfExists('surat_kasus');
    }
};
