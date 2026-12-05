<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SuratKasus extends Model
{
    protected $table = 'surat_kasus';

    protected $primaryKey = 'id_surat';

    protected $fillable = [
        'id_berita_acara',
        'id_pembuat',
        'jenis_surat',
        'nomor_surat',
        'tanggal_surat',
        'data_surat',
        'foto_bukti',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_surat' => 'date:Y-m-d',
            'data_surat' => 'array',
            'foto_bukti' => 'array',
        ];
    }

    public function beritaAcara(): BelongsTo
    {
        return $this->belongsTo(BeritaAcaraSidak::class, 'id_berita_acara', 'id_berita_acara');
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_pembuat', 'id_users');
    }
}
