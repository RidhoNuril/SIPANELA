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

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'tanggal_surat' => 'date:Y-m-d',
            'data_surat' => 'array',
            'foto_bukti' => 'array',
        ];
    }

    // Mendefinisikan relasi surat dengan berita acara yang menjadi dasarnya.
    public function beritaAcara(): BelongsTo
    {
        return $this->belongsTo(BeritaAcaraSidak::class, 'id_berita_acara', 'id_berita_acara');
    }

    // Mendefinisikan relasi model dengan pembuat berita acara.
    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_pembuat', 'id_users');
    }
}
