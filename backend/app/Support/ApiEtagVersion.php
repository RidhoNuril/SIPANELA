<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class ApiEtagVersion
{
    private const CACHE_KEY = 'api:etag-version';

    // Menghasilkan penanda versi response berdasarkan konteks request dan cache saat ini.
    public static function for(Request $request): string
    {
        $version = Cache::get(self::CACHE_KEY);
        if ($version === null) {
            $version = (string) Str::uuid();
            Cache::forever(self::CACHE_KEY, $version);
        }

        if ($request->is('api/public/articles', 'api/public/articles/*')) {
            $version .= "\0".PublicArticleEtagVersion::current();
        }

        $identity = $request->user()
            ? 'user:'.$request->user()->getAuthIdentifier()
            : 'public';
        $representation = implode("\0", [
            $version,
            $identity,
            $request->getRequestUri(),
            (string) $request->header('Accept'),
        ]);

        return '"'.hash('sha256', $representation).'"';
    }

    // Mengubah versi cache agar response lama tidak digunakan kembali.
    public static function invalidate(): void
    {
        Cache::forever(self::CACHE_KEY, (string) Str::uuid());
    }
}
