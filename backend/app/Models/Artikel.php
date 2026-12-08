<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Artikel extends Model
{
    protected $table = 'artikel';

    protected $primaryKey = 'id_artikel';

    public $timestamps = false;

    protected $fillable = [
        'id_user',
        'id_category',
        'judul',
        'deskripsi',
        'file_foto',
        'tanggal_upload',
        'is_public',
    ];

    // Menentukan konversi tipe untuk atribut model saat dibaca atau disimpan.
    protected function casts(): array
    {
        return [
            'tanggal_upload' => 'datetime',
            'is_public' => 'boolean',
        ];
    }

    // Mendefinisikan relasi model dengan kategori artikel.
    public function kategori(): BelongsTo
    {
        return $this->belongsTo(KategoriArtikel::class, 'id_category', 'id_category');
    }

    // Mendefinisikan relasi model dengan penulis artikel.
    public function penulis(): BelongsTo
    {
        return $this->belongsTo(User::class, 'id_user', 'id_users');
    }
}
