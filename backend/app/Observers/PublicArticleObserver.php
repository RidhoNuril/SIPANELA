<?php

namespace App\Observers;

use App\Models\User;
use App\Support\PublicArticleEtagVersion;
use Illuminate\Database\Eloquent\Model;

class PublicArticleObserver
{
    public function saved(Model $model): void
    {
        if ($model instanceof User && ! $model->wasChanged(['name', 'username'])) {
            return;
        }

        PublicArticleEtagVersion::invalidate();
    }

    public function deleted(Model $model): void
    {
        PublicArticleEtagVersion::invalidate();
    }

    public function restored(Model $model): void
    {
        PublicArticleEtagVersion::invalidate();
    }
}
