<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Artikel;
use App\Models\KategoriArtikel;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KategoriArtikelController extends Controller
{
    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        abort_unless(
            in_array($request->user()?->role, ['superadmin', 'petugas'], true),
            403,
            'Akses hanya untuk superadmin atau petugas.',
        );

        return ApiResponse::success([
            'categories' => KategoriArtikel::query()
                ->orderBy('nama_kategori')
                ->get(['id_category', 'nama_kategori']),
        ], 'Data kategori berhasil diambil.');
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $category): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $category = KategoriArtikel::query()->findOrFail($category);

        return ApiResponse::success([
            'category' => $category->only(['id_category', 'nama_kategori']),
        ], 'Detail kategori berhasil diambil.');
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'nama_kategori' => ['required', 'string', 'max:50', 'unique:kategori_artikel,nama_kategori'],
        ]);
        $category = KategoriArtikel::query()->create($validated);

        return ApiResponse::success([
            'category' => $category->only(['id_category', 'nama_kategori']),
        ], 'Kategori berhasil ditambahkan.', 201);
    }

    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $category): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $category = KategoriArtikel::query()->findOrFail($category);
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'nama_kategori' => [
                'required',
                'string',
                'max:50',
                Rule::unique('kategori_artikel', 'nama_kategori')->ignore($category->id_category, 'id_category'),
            ],
        ]);
        $category->update($validated);

        return ApiResponse::success([
            'category' => $category->only(['id_category', 'nama_kategori']),
        ], 'Kategori berhasil diperbarui.');
    }

    // Menghapus data yang dipilih sesuai izin pengguna dan mengembalikan response API.
    public function destroy(Request $request, int $category): JsonResponse
    {
        $this->authorizeSuperadmin($request);
        $category = KategoriArtikel::query()->findOrFail($category);

        if (Artikel::query()->where('id_category', $category->id_category)->exists()) {
            return ApiResponse::error(
                'Kategori tidak dapat dihapus karena masih digunakan oleh artikel.',
                null,
                409,
            );
        }

        $category->delete();

        return ApiResponse::success(null, 'Kategori berhasil dihapus.');
    }

    // Memastikan pengguna memiliki peran superadmin.
    private function authorizeSuperadmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'superadmin', 403, 'Akses hanya untuk superadmin.');
    }
}
