<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('surat_kasus', function (Blueprint $table) {
            $table->json('foto_bukti')->nullable()->after('data_surat');
        });
    }

    public function down(): void
    {
        Schema::table('surat_kasus', function (Blueprint $table) {
            $table->dropColumn('foto_bukti');
        });
    }
};
