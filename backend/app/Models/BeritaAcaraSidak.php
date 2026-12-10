<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BeritaAcaraSidak extends Model
{
    protected $table = 'berita_acara_sidak';

    protected $primaryKey = 'id_berita_acara';

    protected $fillable = [
        'id_laporan',
        'id_pembuat',
        'tanggal_sidak',
        'waktu_sidak',
        'lokasi_sidak',
        'anggota_sidak',
        'pihak_ditemui',
        'kontak_pihak',
        'uraian_temuan',
        'barang_bukti',
        'saksi',
        'tingkat_pelanggaran',
        'foto_hasil',
    ];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'tanggal_sidak' => 'date:Y-m-d',
            'anggota_sidak' => 'array',
            'barang_bukti' => 'array',
            'saksi' => 'array',
            'foto_hasil' => 'array',
        ];
    }

    // Mendefinisikan relasi model dengan laporan terkait.
    public function laporan(): BelongsTo
    {
        return $this->belongsTo(Laporan::class, 'id_laporan', 'id_laporan');
    }

    // Mendefinisikan relasi model dengan pembuat berita acara.
    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_pembuat', 'id_users');
    }

    // Mendefinisikan relasi model dengan surat kasus.
    public function suratKasus(): HasMany
    {
        return $this->hasMany(SuratKasus::class, 'id_berita_acara', 'id_berita_acara');
    }
}
