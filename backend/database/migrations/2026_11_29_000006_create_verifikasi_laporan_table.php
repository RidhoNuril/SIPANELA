<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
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

    public function down(): void
    {
        Schema::dropIfExists('verifikasi_laporan');
    }
};
