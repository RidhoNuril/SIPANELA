<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notifikasi extends Model
{
    protected $table = 'notifikasi';

    protected $primaryKey = 'id_notifikasi';

    public $timestamps = false;

    protected $fillable = [
        'id_users',
        'id_laporan',
        'judul',
        'pesan',
        'status_baca',
        'tanggal',
    ];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'status_baca' => 'boolean',
            'tanggal' => 'datetime',
        ];
    }

    // Mendefinisikan relasi model dengan laporan terkait.
    public function laporan(): BelongsTo
    {
        return $this->belongsTo(Laporan::class, 'id_laporan', 'id_laporan');
    }
}
