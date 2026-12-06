<?php

namespace App\Providers;

use App\Models\Artikel;
use App\Models\KategoriArtikel;
use App\Models\User;
use App\Observers\PublicArticleObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Artikel::observe(PublicArticleObserver::class);
        KategoriArtikel::observe(PublicArticleObserver::class);
        User::observe(PublicArticleObserver::class);
    }
}
