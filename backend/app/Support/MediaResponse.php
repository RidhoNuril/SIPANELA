<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaResponse
{
    // Menyiapkan response streaming media lokal beserta metadata kontennya.
    public static function fromLocalDisk(
        Request $request,
        string $path,
        bool $public = false,
        bool $noStore = false,
    ): StreamedResponse {
        $disk = Storage::disk('local');
        $lastModified = $disk->lastModified($path);
        $etag = hash('sha256', implode("\0", [
            $path,
            (string) $disk->size($path),
            (string) $lastModified,
        ]));
        $response = $disk->response($path, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => $public
                ? 'public, max-age=86400'
                : ($noStore ? 'private, no-store' : 'private, max-age=86400'),
        ]);

        $response->setEtag($etag);
        $response->setLastModified(Carbon::createFromTimestampUTC($lastModified));
        if (! $noStore) {
            $response->isNotModified($request);
        }

        return $response;
    }
}
