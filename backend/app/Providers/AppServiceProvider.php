<?php

namespace App\Providers;

use App\Models\Artikel;
use App\Models\KategoriArtikel;
use App\Models\User;
use App\Observers\PublicArticleObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    // Mendaftarkan binding layanan yang digunakan aplikasi.
    public function register(): void
    {
        //
    }

    // Menghubungkan observer agar perubahan model memperbarui cache artikel publik.
    public function boot(): void
    {
        Artikel::observe(PublicArticleObserver::class);
        KategoriArtikel::observe(PublicArticleObserver::class);
        User::observe(PublicArticleObserver::class);
    }
}
