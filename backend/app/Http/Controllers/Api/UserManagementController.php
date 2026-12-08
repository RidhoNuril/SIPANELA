<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use RuntimeException;

class UserManagementController extends Controller
{
    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        $this->authorizeSuperadmin($request);

        return ApiResponse::success([
            'users' => User::query()
                ->orderBy('name')
                ->get(['id_users', 'name', 'username', 'jabatan', 'email', 'no_hp', 'role']),
        ], 'Data pengguna berhasil diambil.');
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $user): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $user = User::query()->findOrFail($user);

        return ApiResponse::success([
            'user' => $user->only(['id_users', 'name', 'username', 'jabatan', 'email', 'no_hp', 'role']),
        ], 'Detail pengguna berhasil diambil.');
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:75'],
            'jabatan' => ['nullable', 'string', 'max:25'],
            'username' => ['required', 'string', 'max:30', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:75', 'unique:users,email'],
            'no_hp' => ['nullable', 'string', 'regex:/^[0-9]+$/', 'min:9', 'max:13'],
            'role' => ['required', Rule::in(['superadmin', 'petugas', 'pelapor'])],
            'password' => ['required', 'string', 'min:8', 'max:255'],
        ]);

        $user = User::query()->create(Arr::except($validated, ['role']));
        $user->role = $validated['role'];
        $user->save();

        return ApiResponse::success([
            'user' => $user->only(['id_users', 'name', 'username', 'jabatan', 'email', 'no_hp', 'role']),
        ], 'Pengguna berhasil ditambahkan.', 201);
    }

    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $user): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $user = User::query()->findOrFail($user);
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:75'],
            'jabatan' => ['sometimes', 'nullable', 'string', 'max:25'],
            'username' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                'alpha_dash',
                Rule::unique('users', 'username')->ignore($user->id_users, 'id_users'),
            ],
            'email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:75',
                Rule::unique('users', 'email')->ignore($user->id_users, 'id_users'),
            ],
            'no_hp' => ['sometimes', 'nullable', 'string', 'regex:/^[0-9]+$/', 'min:9', 'max:13'],
            'role' => ['sometimes', 'required', Rule::in(['superadmin', 'petugas', 'pelapor'])],
            'password' => ['sometimes', 'required', 'string', 'min:8', 'max:255'],
        ]);

        $user->fill(Arr::except($validated, ['role']));
        if (array_key_exists('role', $validated)) {
            $user->role = $validated['role'];
        }
        $user->save();

        return ApiResponse::success([
            'user' => $user->only(['id_users', 'name', 'username', 'jabatan', 'email', 'no_hp', 'role']),
        ], 'Pengguna berhasil diperbarui.');
    }

    // Menghapus data yang dipilih sesuai izin pengguna dan mengembalikan response API.
    public function destroy(Request $request, int $user): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $user = User::query()->findOrFail($user);

        abort_if(
            $request->user()->is($user),
            409,
            'Akun yang sedang digunakan tidak dapat dihapus.',
        );

        $caseLetterPhotoPaths = [];

        // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
        DB::transaction(function () use ($user, &$caseLetterPhotoPaths): void {
            $userId = $user->getKey();
            $reportIds = DB::table('laporan')
                ->select('id_laporan')
                ->where('id_user', $userId)
                ->orWhere('id_petugas', $userId);
            $letters = DB::table('surat_kasus')
                ->where('id_pembuat', $userId)
                ->orWhereIn('id_berita_acara', DB::table('berita_acara_sidak')
                    ->select('id_berita_acara')
                    ->whereIn('id_laporan', $reportIds))
                ->get(['foto_bukti']);

            foreach ($letters as $letter) {
                $photos = is_array($letter->foto_bukti)
                    ? $letter->foto_bukti
                    : json_decode($letter->foto_bukti ?? '[]', true);
                foreach (is_array($photos) ? $photos : [] as $photo) {
                    if (isset($photo['path'])) {
                        $caseLetterPhotoPaths[] = $photo['path'];
                    }
                }
            }

            DB::table('bukti_pendukung')->whereIn('id_laporan', $reportIds)->delete();
            DB::table('survey')
                ->where('id_users', $userId)
                ->orWhereIn('id_laporan', $reportIds)
                ->delete();
            DB::table('verifikasi_laporan')
                ->where('id_user', $userId)
                ->orWhereIn('id_laporan', $reportIds)
                ->delete();
            DB::table('notifikasi')
                ->where('id_users', $userId)
                ->orWhereIn('id_laporan', $reportIds)
                ->delete();
            DB::table('surat_kasus')
                ->where('id_pembuat', $userId)
                ->orWhereIn('id_berita_acara', DB::table('berita_acara_sidak')
                    ->select('id_berita_acara')
                    ->whereIn('id_laporan', $reportIds))
                ->delete();
            DB::table('laporan')->whereIn('id_laporan', $reportIds)->delete();
            DB::table('artikel')->where('id_user', $userId)->delete();

            $user->tokens()->delete();
            DB::table('sessions')->where('user_id', $userId)->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            $user->delete();
        });

        if ($caseLetterPhotoPaths !== [] && ! Storage::disk('local')->delete($caseLetterPhotoPaths)) {
            throw new RuntimeException('Foto bukti surat pengguna gagal dihapus dari penyimpanan.');
        }

        return ApiResponse::success(null, 'Pengguna berhasil dihapus.');
    }

    // Memastikan pemohon memiliki peran superadmin.
    private function authorizeSuperadmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'superadmin', 403, 'Akses hanya untuk superadmin.');
    }
}
