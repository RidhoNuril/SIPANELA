<?php

namespace Tests\Feature;

use App\Http\Middleware\ConditionalApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class ConditionalApiResponseTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
    }

    public function test_matching_etag_returns_empty_304_without_running_the_get_handler(): void
    {
        $middleware = new ConditionalApiResponse;
        $firstRequest = Request::create('/api/articles?status=public', 'GET');
        $firstResponse = $middleware->handle(
            $firstRequest,
            fn () => response()->json(['articles' => ['example']]),
        );
        $etag = $firstResponse->headers->get('ETag');

        $this->assertNotEmpty($etag);
        $this->assertStringContainsString('no-cache', $firstResponse->headers->get('Cache-Control'));

        $request = Request::create('/api/articles?status=public', 'GET', server: [
            'HTTP_IF_NONE_MATCH' => $etag,
        ]);
        $handlerCalled = false;
        $response = $middleware->handle($request, function () use (&$handlerCalled) {
            $handlerCalled = true;

            return response()->json(['articles' => ['example']]);
        });

        $this->assertFalse($handlerCalled);
        $this->assertSame(304, $response->getStatusCode());
        $this->assertSame('', $response->getContent());
        $this->assertSame($etag, $response->headers->get('ETag'));
        $this->assertStringContainsString('no-cache', $response->headers->get('Cache-Control'));
    }

    public function test_successful_mutation_invalidates_the_api_etag_version(): void
    {
        $middleware = new ConditionalApiResponse;
        $get = fn () => $middleware->handle(
            Request::create('/api/articles', 'GET'),
            fn () => response()->json(['articles' => []]),
        );
        $originalEtag = $get()->headers->get('ETag');

        $middleware->handle(
            Request::create('/api/articles/1', 'PUT'),
            fn () => response()->json(['article' => ['id' => 1]]),
        );

        $request = Request::create('/api/articles', 'GET', server: [
            'HTTP_IF_NONE_MATCH' => $originalEtag,
        ]);
        $handlerCalled = false;
        $response = $middleware->handle($request, function () use (&$handlerCalled) {
            $handlerCalled = true;

            return response()->json(['articles' => [['id' => 1]]]);
        });

        $this->assertTrue($handlerCalled);
        $this->assertSame(200, $response->getStatusCode());
        $this->assertNotSame($originalEtag, $response->headers->get('ETag'));
    }

    public function test_wildcard_etag_does_not_turn_a_missing_resource_into_a_304(): void
    {
        $response = (new ConditionalApiResponse)->handle(
            Request::create('/api/articles/999', 'GET', server: [
                'HTTP_IF_NONE_MATCH' => '*',
            ]),
            fn () => response()->json(['message' => 'Not found'], 404),
        );

        $this->assertSame(404, $response->getStatusCode());
    }
}
