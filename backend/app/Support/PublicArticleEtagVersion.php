<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PublicArticleEtagVersion
{
    private const CACHE_KEY = 'api:public-articles-etag-version';

    public static function current(): string
    {
        $version = Cache::get(self::CACHE_KEY);
        if ($version === null) {
            $version = (string) Str::uuid();
            Cache::forever(self::CACHE_KEY, $version);
        }

        return $version;
    }

    public static function invalidate(): void
    {
        Cache::forever(self::CACHE_KEY, (string) Str::uuid());
    }
}
