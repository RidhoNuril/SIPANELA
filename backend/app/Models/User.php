<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'jabatan', 'username', 'email', 'password', 'no_hp'])]
#[Hidden(['password'])]
class User extends Authenticatable
{
    // Menyediakan token API, factory, dan notifikasi untuk akun pengguna.
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    // Tabel pengguna tidak menyimpan waktu pembaruan standar.
    public const UPDATED_AT = null;

    // Kunci utama disesuaikan dengan nama kolom pada tabel pengguna.
    protected $primaryKey = 'id_users';

    protected $keyType = 'int';

    // Peran bawaan untuk akun yang baru dibuat.
    public const DEFAULT_ROLE = 'pelapor';

    /**
     * Menentukan tipe dan perlakuan atribut saat model dibaca.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'no_hp' => 'integer',
        ];
    }
}
