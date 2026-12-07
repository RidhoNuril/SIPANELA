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

    protected function casts(): array
    {
        return ['tanggal_verifikasi' => 'datetime'];
    }

    public function laporan(): BelongsTo
    {
        return $this->belongsTo(Laporan::class, 'id_laporan', 'id_laporan');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_user', 'id_users');
    }
}
