<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Survey extends Model
{
    protected $table = 'survey';

    protected $primaryKey = 'id_survey';

    public $timestamps = false;

    protected $fillable = ['id_users', 'id_laporan', 'jawaban_detail', 'tanggal_pengisian'];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'jawaban_detail' => 'array',
            'tanggal_pengisian' => 'datetime',
        ];
    }

    // Mendefinisikan relasi model dengan laporan terkait.
    public function laporan(): BelongsTo
    {
        return $this->belongsTo(Laporan::class, 'id_laporan', 'id_laporan');
    }

    // Mengembalikan data pengguna yang sedang terautentikasi.
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_users', 'id_users');
    }
}
