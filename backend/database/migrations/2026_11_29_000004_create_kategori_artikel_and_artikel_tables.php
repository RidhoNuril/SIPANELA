<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('kategori_artikel', function (Blueprint $table) {
            $table->increments('id_category');
            $table->string('nama_kategori', 50);
        });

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

    public function down(): void
    {
        Schema::dropIfExists('artikel');
        Schema::dropIfExists('kategori_artikel');
    }
};
