<?php

namespace App\Observers;

use App\Models\User;
use App\Support\PublicArticleEtagVersion;
use Illuminate\Database\Eloquent\Model;

class PublicArticleObserver
{
    // Memperbarui versi cache setelah model artikel publik disimpan.
    public function saved(Model $model): void
    {
        if ($model instanceof User && ! $model->wasChanged(['name', 'username'])) {
            return;
        }

        PublicArticleEtagVersion::invalidate();
    }

    // Memperbarui versi cache setelah model artikel publik dihapus.
    public function deleted(Model $model): void
    {
        PublicArticleEtagVersion::invalidate();
    }

    // Memperbarui versi cache setelah model artikel publik dipulihkan.
    public function restored(Model $model): void
    {
        PublicArticleEtagVersion::invalidate();
    }
}
