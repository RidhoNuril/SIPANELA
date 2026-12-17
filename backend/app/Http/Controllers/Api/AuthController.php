<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class AuthController extends Controller
{
    // Jumlah digit identitas dan labelnya untuk tiap jabatan pengguna.
    private const IDENTITY_DIGITS = [
        'mahasiswa' => 8,
        'dosen' => 18,
        'karyawan' => 16,
    ];

    private const IDENTITY_LABELS = [
        'mahasiswa' => 'NPM',
        'dosen' => 'NIP',
        'karyawan' => 'NIK',
    ];

    // Memvalidasi data pendaftaran, membuat akun, lalu menyusun response autentikasi.
    public function register(Request $request): JsonResponse
    {
        $jabatan = $request->input('jabatan');
        $identityDigits = self::IDENTITY_DIGITS[$jabatan] ?? 8;
        $identityLabel = self::IDENTITY_LABELS[$jabatan] ?? 'NPM / NIP / NIK';

        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:75'],
            'jabatan' => ['required', 'string', 'in:mahasiswa,dosen,karyawan'],
            'username' => [
                'required',
                'string',
                "digits:{$identityDigits}",
                'regex:/^[0-9]+$/',
                'unique:users,username',
            ],
            'email' => ['required', 'string', 'email', 'max:75', 'unique:users,email'],
            'no_hp' => ['required', 'string', 'regex:/^[0-9]+$/', 'min:9', 'max:13'],
            'password' => ['required', 'string', 'min:8', 'max:255'],
        ], [
            'required' => ':attribute wajib diisi.',
            'string' => ':attribute harus berupa teks.',
            'email' => 'Format :attribute tidak valid.',
            'in' => ':attribute harus salah satu dari: :values.',
            'digits' => ':attribute harus tepat :digits digit.',
            'unique' => ':attribute sudah terdaftar, silakan gunakan yang lain.',
            'regex' => ':attribute hanya boleh berisi angka.',
            'min.string' => ':attribute minimal :min karakter.',
            'max.string' => ':attribute maksimal :max karakter.',
        ], [
            'name' => 'Nama lengkap',
            'jabatan' => 'Jabatan',
            'username' => $identityLabel,
            'email' => 'Email',
            'no_hp' => 'Nomor HP',
            'password' => 'Password',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'jabatan' => $validated['jabatan'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'no_hp' => $validated['no_hp'] ?? null,
            'password' => $validated['password'],
        ]);

        $user->role = User::DEFAULT_ROLE;
        $user->save();

        return ApiResponse::success(
            ['user' => $this->userData($user)],
            'Anda telah berhasil daftar.',
            201,
        );
    }

    // Memeriksa kredensial dan membuat sesi pengguna jika data cocok.
    public function login(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'username' => ['required', 'string', 'max:75'],
            'password' => ['required', 'string', 'max:255'],
        ]);

        $user = User::query()
            ->where('email', $validated['username'])
            ->orWhere('username', $validated['username'])
            ->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return ApiResponse::error('Username dan password tidak sesuai.', null, 401);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return ApiResponse::success(
            ['user' => $this->userData($user)],
            'Anda telah berhasil login.',
        );
    }

    // Mengakhiri sesi pengguna dan menyiapkan response logout.
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return ApiResponse::success(null, 'Logout berhasil.');
    }

    // Mengembalikan data pengguna yang sedang terautentikasi.
    public function user(Request $request): JsonResponse
    {
        return ApiResponse::success(
            ['user' => $this->userData($request->user())],
            'Data pengguna berhasil diambil.',
        );
    }

    // Memvalidasi email dan memulai proses pengiriman kode pemulihan.
    public function forgotPassword(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:75'],
        ], [
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
        ]);

        $email = Str::lower(trim($validated['email']));
        $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user) {
            return ApiResponse::error('Email tidak terdaftar.', null, 404);
        }

        if ($user) {
            $otp = (string) random_int(100000, 999999);
            $otpKey = $this->passwordResetOtpKey($email);

            Cache::put($otpKey, [
                'otp_hash' => Hash::make($otp),
                'attempts' => 0,
            ], now()->addMinutes(10));

            try {
                Mail::raw(
                    "Kode OTP reset password SIPANELA Anda adalah {$otp}. Kode berlaku selama 10 menit.",
                    function ($message) use ($email, $user): void {
                        $message->to($email)
                            ->subject('Kode OTP Reset Password SIPANELA');
                    }
                );
            } catch (Throwable $exception) {
                report($exception);
                return ApiResponse::error('Kode OTP gagal dikirim melalui email.', null, 500);
            }
        }else {
            return ApiResponse::error('Email tidak terdaftar.', null, 404);
        }

        return ApiResponse::success(
            null,
            'Jika email terdaftar, kode verifikasi telah dikirim.',
        );
    }

    // Memeriksa kode OTP dan menyiapkan token penggantian kata sandi.
    public function verifyPasswordResetOtp(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:75'],
            'otp' => ['required', 'string', 'size:6', 'regex:/^[0-9]{6}$/'],
        ], [
            'otp.required' => 'Kode OTP wajib diisi.',
            'otp.size' => 'Kode OTP harus terdiri dari 6 digit.',
            'otp.regex' => 'Kode OTP hanya boleh berisi angka.',
        ]);

        $email = Str::lower(trim($validated['email']));
        $otpKey = $this->passwordResetOtpKey($email);
        $otpData = Cache::get($otpKey);

        if (!is_array($otpData) || !Hash::check($validated['otp'], $otpData['otp_hash'])) {
            if (is_array($otpData)) {
                $otpData['attempts'] = ($otpData['attempts'] ?? 0) + 1;
                if ($otpData['attempts'] >= 5) {
                    Cache::forget($otpKey);
                } else {
                    Cache::put($otpKey, $otpData, now()->addMinutes(10));
                }
            }

            return ApiResponse::error('Kode OTP tidak valid atau sudah kedaluwarsa.', null, 422);
        }

        $resetToken = Str::random(64);
        Cache::put(
            $this->passwordResetTokenKey($resetToken),
            $email,
            now()->addMinutes(10),
        );
        Cache::forget($otpKey);

        return ApiResponse::success([
            'reset_token' => $resetToken,
        ], 'Kode OTP berhasil diverifikasi.');
    }

    // Memvalidasi token pemulihan dan menyimpan kata sandi baru.
    public function resetPassword(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'reset_token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'max:255', 'confirmed'],
        ], [
            'reset_token.required' => 'Token reset password tidak tersedia.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak sama.',
        ]);

        $tokenKey = $this->passwordResetTokenKey($validated['reset_token']);
        $email = Cache::get($tokenKey);

        if (!is_string($email)) {
            return ApiResponse::error('Token reset password tidak valid atau sudah kedaluwarsa.', null, 422);
        }

        $user = User::query()->whereRaw('LOWER(email) = ?', [Str::lower($email)])->first();
        if (!$user) {
            Cache::forget($tokenKey);
            return ApiResponse::error('Pengguna tidak ditemukan.', null, 422);
        }

        $user->password = $validated['password'];
        $user->save();
        Cache::forget($tokenKey);

        return ApiResponse::success(
            null,
            'Password baru berhasil disimpan. Silakan login kembali.',
        );
    }

    // Memeriksa kata sandi lama dan menyimpan kata sandi pengganti.
    public function changePassword(Request $request): JsonResponse
    {
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'current_password' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'max:255', 'confirmed'],
        ], [
            'current_password.required' => 'Password lama wajib diisi.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password baru tidak sama.',
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password)) {
            return ApiResponse::error('Password lama tidak sesuai.', null, 422);
        }

        if (Hash::check($validated['password'], $user->password)) {
            return ApiResponse::error('Password baru harus berbeda dari password lama.', null, 422);
        }

        $user->password = $validated['password'];
        $user->save();

        return ApiResponse::success(
            null,
            'Password akun Anda telah diperbarui.',
        );
    }

    // Membentuk kunci penyimpanan OTP berdasarkan alamat email.
    private function passwordResetOtpKey(string $email): string
    {
        return 'password-reset:otp:'.hash('sha256', Str::lower(trim($email)));
    }

    // Membentuk kunci penyimpanan token reset kata sandi.
    private function passwordResetTokenKey(string $token): string
    {
        return 'password-reset:token:'.hash('sha256', $token);
    }

    /**
     * @return array<string, mixed>
     */
    private function userData(User $user): array
    {
        return $user->only([
            'id_users',
            'name',
            'jabatan',
            'username',
            'email',
            'no_hp',
            'role',
            'created_at',
        ]);
    }
}
