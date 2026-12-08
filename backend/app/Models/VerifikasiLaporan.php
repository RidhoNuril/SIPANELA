<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VerifikasiLaporan extends Model
{
    protected $table = 'verifikasi_laporan';

    protected $primaryKey = 'id_verifikasi';

    public $timestamps = false;

    protected $fillable = [
        'id_laporan',
        'id_user',
        'status_verifikasi',
        'catatan_pelapor',
        'catatan_petugas',
        'tanggal_verifikasi',
    ];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return ['tanggal_verifikasi' => 'datetime'];
    }

    // Mendefinisikan relasi model dengan laporan terkait.
    public function laporan(): BelongsTo
    {
        return $this->belongsTo(Laporan::class, 'id_laporan', 'id_laporan');
    }

    // Mendefinisikan relasi model dengan petugas penanganan.
    public function petugas(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_user', 'id_users');
    }
}
