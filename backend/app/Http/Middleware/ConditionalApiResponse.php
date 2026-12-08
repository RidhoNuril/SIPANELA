<?php

namespace App\Http\Middleware;

use App\Support\ApiEtagVersion;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ConditionalApiResponse
{
    // Menjalankan middleware dan meneruskan request sesuai header serta kondisi response.
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethod('GET') || $request->isMethod('HEAD')) {
            $etag = ApiEtagVersion::for($request);
            $cacheControl = $request->user() ? 'private, no-cache' : 'no-cache';
            $requestEtags = $request->getETags();

            if (! in_array('*', $requestEtags, true) && in_array($etag, $requestEtags, true)) {
                return response('', 304, [
                    'ETag' => $etag,
                    'Cache-Control' => $cacheControl,
                    'Vary' => 'Accept',
                ]);
            }

            $response = $next($request);
            if ($response->getStatusCode() === Response::HTTP_OK
                && in_array('*', $requestEtags, true)) {
                return response('', 304, [
                    'ETag' => $etag,
                    'Cache-Control' => $cacheControl,
                    'Vary' => 'Accept',
                ]);
            }

            if ($response->getStatusCode() === Response::HTTP_OK) {
                $response->headers->set('ETag', $etag);
                $response->headers->set('Cache-Control', $cacheControl);
                $response->headers->set('Vary', 'Accept');
            }

            return $response;
        }

        $response = $next($request);
        if (in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'], true)
            && $response->isSuccessful()) {
            ApiEtagVersion::invalidate();
        }

        return $response;
    }
}
