<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    // Membungkus data dan pesan sukses dengan struktur response API yang konsisten.
    public static function success(mixed $data, string $message, int $httpStatus = 200): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => $data,
        ], $httpStatus);
    }

    // Membungkus pesan dan data kesalahan dengan struktur response API yang konsisten.
    public static function error(
        string $message,
        mixed $data = null,
        int $httpStatus = 400,
        array $headers = [],
    ): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => $message,
            'data' => $data,
        ], $httpStatus, $headers);
    }
}
