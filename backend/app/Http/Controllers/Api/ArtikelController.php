<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Artikel;
use App\Support\ApiResponse;
use App\Support\MediaResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ArtikelController extends Controller
{
    // Mengambil daftar artikel yang tersedia untuk publik beserta data tampilannya.
    public function publicIndex(): JsonResponse
    {
        $articles = Artikel::query()
            ->where('is_public', true)
            ->with([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])
            ->latest('tanggal_upload')
            ->get();

        return ApiResponse::success([
            'articles' => $articles->map(fn (Artikel $article): array => $this->publicArticlePayload($article)),
        ], 'Artikel publik berhasil diambil.');
    }

    // Mengirim gambar artikel publik dengan header media yang sesuai.
    public function publicImage(Request $request, int $article): StreamedResponse
    {
        $article = Artikel::query()
            ->where('is_public', true)
            ->findOrFail($article);
        abort_unless(Storage::disk('local')->exists($article->file_foto), 404, 'Thumbnail artikel tidak ditemukan.');

        return MediaResponse::fromLocalDisk($request, $article->file_foto, public: true);
    }

    // Mengambil detail artikel yang boleh dibaca publik.
    public function publicShow(int $article): JsonResponse
    {
        $article = Artikel::query()
            ->where('is_public', true)
            ->with([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])
            ->findOrFail($article);

        return ApiResponse::success([
            'article' => $this->publicArticlePayload($article),
        ], 'Artikel publik berhasil diambil.');
    }

    // Mengambil daftar data yang boleh diakses pengguna dan mengembalikannya dalam response API.
    public function index(Request $request): JsonResponse
    {
        $this->authorizeManager($request);

        $articles = $this->visibleArticles($request)
            ->with([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])
            ->latest('tanggal_upload')
            ->get();

        return ApiResponse::success([
            'articles' => $articles->map(fn (Artikel $article): array => $this->articlePayload($article)),
        ], 'Data artikel berhasil diambil.');
    }

    // Mengambil detail satu data yang boleh diakses dan mengembalikannya dalam response API.
    public function show(Request $request, int $article): JsonResponse
    {
        $this->authorizeManager($request);
        $article = $this->visibleArticles($request)
            ->with([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])
            ->findOrFail($article);

        return ApiResponse::success([
            'article' => $this->articlePayload($article),
        ], 'Detail artikel berhasil diambil.');
    }

    // Mengirim gambar artikel setelah memastikan pemohon berhak mengaksesnya.
    public function image(Request $request, int $article): StreamedResponse
    {
        $this->authorizeManager($request);
        $article = $this->visibleArticles($request)->findOrFail($article);
        abort_unless(Storage::disk('local')->exists($article->file_foto), 404, 'Thumbnail artikel tidak ditemukan.');

        return MediaResponse::fromLocalDisk($request, $article->file_foto);
    }

    // Memvalidasi input, menyimpan data baru, lalu mengembalikan hasil melalui response API.
    public function store(Request $request): JsonResponse
    {
        $this->authorizeManager($request);
        $canSetVisibility = $request->user()->role === 'superadmin';
        $rules = [
            'judul' => ['required', 'string', 'max:150'],
            'id_category' => ['required', 'integer', 'exists:kategori_artikel,id_category'],
            'deskripsi' => ['required', 'string'],
            'thumbnail' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'visibility' => $canSetVisibility
                ? ['required', Rule::in(['publik', 'privasi'])]
                : ['prohibited'],
        ];
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate($rules);

        $path = $request->file('thumbnail')->store('articles', 'local');
        if (!$path || strlen($path) > 75) {
            if ($path) {
                Storage::disk('local')->delete($path);
            }

            throw new RuntimeException('Thumbnail artikel gagal disimpan.');
        }

        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            $article = DB::transaction(fn (): Artikel => Artikel::query()->create([
                'id_user' => $request->user()->getKey(),
                'id_category' => $validated['id_category'],
                'judul' => $validated['judul'],
                'deskripsi' => $validated['deskripsi'],
                'file_foto' => $path,
                'tanggal_upload' => now(),
                'is_public' => $canSetVisibility && ($validated['visibility'] ?? 'privasi') === 'publik',
            ]));
        } catch (Throwable $exception) {
            if (!Storage::disk('local')->delete($path)) {
                Log::warning('Gagal membersihkan thumbnail artikel setelah penyimpanan database gagal.', [
                    'path' => $path,
                ]);
            }
            throw $exception;
        }

        return ApiResponse::success([
            'article' => $this->articlePayload($article->load([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])),
        ], 'Artikel berhasil ditambahkan.', 201);
    }

    // Memvalidasi perubahan, memperbarui data yang dipilih, lalu mengembalikan response API.
    public function update(Request $request, int $article): JsonResponse
    {
        $this->authorizeManager($request);
        $article = $this->visibleArticles($request)->findOrFail($article);
        $canSetVisibility = $request->user()->role === 'superadmin';
        // Memastikan bentuk dan batas input sebelum data diproses.
        $validated = $request->validate([
            'judul' => ['sometimes', 'required', 'string', 'max:150'],
            'id_category' => ['sometimes', 'required', 'integer', 'exists:kategori_artikel,id_category'],
            'deskripsi' => ['sometimes', 'required', 'string'],
            'thumbnail' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'visibility' => $canSetVisibility
                ? ['sometimes', 'required', Rule::in(['publik', 'privasi'])]
                : ['prohibited'],
        ]);

        $newPath = null;
        if ($request->hasFile('thumbnail')) {
            $newPath = $request->file('thumbnail')->store('articles', 'local');
            if (!$newPath || strlen($newPath) > 75) {
                if ($newPath) {
                    Storage::disk('local')->delete($newPath);
                }

                throw new RuntimeException('Thumbnail artikel gagal disimpan.');
            }
        }

        $previousPath = $article->file_foto;
        try {
            // Menjaga operasi database dalam satu kesatuan: semua berhasil atau dibatalkan.
            DB::transaction(function () use ($article, $validated, $newPath): void {
                $updates = collect($validated)->except(['visibility', 'thumbnail'])->all();
                if ($newPath) {
                    $updates['file_foto'] = $newPath;
                }
                if (array_key_exists('visibility', $validated)) {
                    $updates['is_public'] = $validated['visibility'] === 'publik';
                }

                $article->fill($updates)->save();
            });
        } catch (Throwable $exception) {
            if ($newPath && !Storage::disk('local')->delete($newPath)) {
                Log::warning('Gagal membersihkan thumbnail artikel baru setelah pembaruan database gagal.', [
                    'path' => $newPath,
                ]);
            }

            throw $exception;
        }

        if ($newPath) {
            if (!Storage::disk('local')->delete($previousPath)) {
                Log::warning('Gagal menghapus thumbnail artikel lama setelah pembaruan.', [
                    'path' => $previousPath,
                    'article_id' => $article->id_artikel,
                ]);
            }
        }

        return ApiResponse::success([
            'article' => $this->articlePayload($article->refresh()->load([
                'kategori:id_category,nama_kategori',
                'penulis:id_users,name,username',
            ])),
        ], 'Artikel berhasil diperbarui.');
    }

    // Menghapus data yang dipilih sesuai izin pengguna dan mengembalikan response API.
    public function destroy(Request $request, int $article): JsonResponse
    {
        $this->authorizeManager($request);
        $article = $this->visibleArticles($request)->findOrFail($article);
        $path = $article->file_foto;
        $article->delete();
        if (!Storage::disk('local')->delete($path)) {
            Log::warning('Gagal menghapus thumbnail artikel setelah artikel dihapus.', [
                'path' => $path,
                'article_id' => $article->id_artikel,
            ]);
        }

        return ApiResponse::success(null, 'Artikel berhasil dihapus.');
    }

    // Memastikan pemohon berhak mengelola artikel.
    private function authorizeManager(Request $request): void
    {
        abort_unless(
            in_array($request->user()?->role, ['superadmin', 'petugas'], true),
            403,
            'Akses hanya untuk superadmin atau petugas.',
        );
    }

    // Membatasi query artikel sesuai peran dan visibilitas pemohon.
    private function visibleArticles(Request $request): Builder
    {
        $query = Artikel::query();
        if ($request->user()->role === 'petugas') {
            $query->where('id_user', $request->user()->getKey());
        }

        return $query;
    }

    // Menyusun data artikel untuk response API yang telah diautentikasi.
    private function articlePayload(Artikel $article): array
    {
        return [
            'id_artikel' => $article->id_artikel,
            'id_category' => $article->id_category,
            'judul' => $article->judul,
            'kategori' => $article->kategori?->nama_kategori,
            'status' => $article->is_public ? 'Diterbitkan' : 'Draf',
            'penulis' => $article->penulis?->name ?: $article->penulis?->username,
            'deskripsi' => $article->deskripsi,
            'visibility' => $article->is_public ? 'publik' : 'privasi',
            'tanggal_upload' => $article->tanggal_upload?->toIso8601String(),
            'image_url' => $this->imageUrl($article),
        ];
    }

    // Menyusun data artikel dengan format yang aman untuk response publik.
    private function publicArticlePayload(Artikel $article): array
    {
        return [
            'id_artikel' => $article->id_artikel,
            'judul' => $article->judul,
            'kategori' => $article->kategori?->nama_kategori,
            'penulis' => $article->penulis?->name ?: $article->penulis?->username,
            'deskripsi' => $article->deskripsi,
            'tanggal_upload' => $article->tanggal_upload?->toIso8601String(),
            'image_url' => $this->imageUrl($article, public: true),
        ];
    }

    // Menyusun URL gambar sesuai akses publik atau privat dan versi berkasnya.
    private function imageUrl(Artikel $article, bool $public = false): string
    {
        $path = $public ? '/public/articles/' : '/articles/';

        return $path.$article->id_artikel.'/image?v='.substr(hash('sha256', $article->file_foto), 0, 16);
    }
}
