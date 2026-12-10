<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Membuat atau memperbarui struktur database sesuai kebutuhan aplikasi.
    public function up(): void
    {
        // Membuat tabel untuk akun pengguna dan atribut autentikasi.
        Schema::create('users', function (Blueprint $table) {
            $table->increments('id_users');
            $table->string('name', 75);
            $table->string('email', 75)->unique();
            $table->string('password');
            $table->timestamp('created_at')->nullable();
            $table->string('jabatan', 25)->nullable();
            $table->string('username', 30)->nullable();
            $table->bigInteger('no_hp')->nullable();
            $table->string('role', 30)->nullable();
        });
    }

    // Membatalkan perubahan struktur database dari migrasi ini.
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
