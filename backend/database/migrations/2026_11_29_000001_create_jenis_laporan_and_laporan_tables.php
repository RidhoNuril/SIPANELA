<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jenis_laporan', function (Blueprint $table) {
            $table->increments('id_jenis');
            $table->string('nama_jenis', 30);
            $table->text('deskripsi');
        });

        Schema::create('laporan', function (Blueprint $table) {
            $table->increments('id_laporan');
            $table->unsignedInteger('id_user');
            $table->unsignedInteger('id_jenis');
            $table->text('deskripsi_kejadian');
            $table->string('nama_tempat', 100);
            $table->string('detail_tempat', 150);
            $table->timestamp('waktu_kejadian');
            $table->enum('status', ['menunggu', 'diverifikasi', 'investigasi', 'selesai', 'ditolak']);
            $table->timestamp('tanggal_laporan');
            $table->unsignedInteger('id_petugas')->nullable();

            $table->foreign('id_user')->references('id_users')->on('users');
            $table->foreign('id_jenis')->references('id_jenis')->on('jenis_laporan');
            $table->foreign('id_petugas')->references('id_users')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('laporan');
        Schema::dropIfExists('jenis_laporan');
    }
};
