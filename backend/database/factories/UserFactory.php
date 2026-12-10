<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * Menyimpan hash kata sandi yang dipakai ulang selama proses factory.
     */
    protected static ?string $password;

    /**
     * Menyusun atribut acak untuk akun pengguna pada data uji.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'username' => fake()->unique()->userName(),
            'email' => fake()->unique()->safeEmail(),
            'jabatan' => null,
            'no_hp' => null,
            'role' => User::DEFAULT_ROLE,
            'password' => static::$password ??= Hash::make('password'),
        ];
    }

    /**
     * Menghasilkan akun dengan email yang belum diverifikasi.
     */
}
