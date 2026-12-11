<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Laporan extends Model
{
    protected $table = 'laporan';

    protected $primaryKey = 'id_laporan';

    public $timestamps = false;

    protected $fillable = [
        'id_user',
        'id_petugas',
        'id_jenis',
        'deskripsi_kejadian',
        'nama_tempat',
        'detail_tempat',
        'waktu_kejadian',
        'status',
        'tanggal_laporan',
        'tingkat_penanganan',
    ];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'waktu_kejadian' => 'datetime',
            'tanggal_laporan' => 'datetime',
        ];
    }

    // Mendefinisikan relasi model dengan jenis laporan.
    public function jenis(): BelongsTo
    {
        return $this->belongsTo(JenisLaporan::class, 'id_jenis', 'id_jenis');
    }

    // Mendefinisikan relasi model dengan pengguna pelapor.
    public function pelapor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_user', 'id_users');
    }

    // Mendefinisikan relasi model dengan petugas penanganan.
    public function petugas(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_petugas', 'id_users');
    }

    // Mendefinisikan relasi model dengan bukti pendukung.
    public function buktiPendukung(): HasMany
    {
        return $this->hasMany(BuktiPendukung::class, 'id_laporan', 'id_laporan');
    }

    // Mendefinisikan relasi model dengan berita acara sidak.
    public function beritaAcaraSidak(): HasMany
    {
        return $this->hasMany(BeritaAcaraSidak::class, 'id_laporan', 'id_laporan')
            ->latest('tanggal_sidak')
            ->latest('id_berita_acara');
    }

    // Mendefinisikan relasi model dengan riwayat verifikasi.
    public function verifikasiLaporan(): HasMany
    {
        return $this->hasMany(VerifikasiLaporan::class, 'id_laporan', 'id_laporan')
            ->latest('tanggal_verifikasi')
            ->latest('id_verifikasi');
    }

    // Mendefinisikan relasi model dengan survei kepuasan.
    public function survey(): HasOne
    {
        return $this->hasOne(Survey::class, 'id_laporan', 'id_laporan')
            ->latestOfMany('tanggal_pengisian');
    }

    // Mendefinisikan relasi model dengan surat kasus.
    public function suratKasus(): HasManyThrough
    {
        return $this->hasManyThrough(
            SuratKasus::class,
            BeritaAcaraSidak::class,
            'id_laporan',
            'id_berita_acara',
            'id_laporan',
            'id_berita_acara',
        );
    }
}
