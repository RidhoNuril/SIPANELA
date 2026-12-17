<?php

use App\Http\Controllers\Api\ArtikelController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BeritaAcaraSidakController;
use App\Http\Controllers\Api\CaseLetterTemplateController;
use App\Http\Controllers\Api\KategoriArtikelController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SuratKasusController;
use App\Http\Controllers\Api\SurveyController;
use App\Http\Controllers\Api\UserManagementController;
use App\Http\Middleware\ConditionalApiResponse;
use Illuminate\Support\Facades\Route;

// Endpoint autentikasi dan pemulihan akun dibatasi agar permintaan tidak disalahgunakan.
Route::middleware('throttle:6,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware(ConditionalApiResponse::class);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/verify-password-reset-otp', [AuthController::class, 'verifyPasswordResetOtp']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

// Endpoint artikel berikut hanya menyediakan konten yang boleh diakses publik.
Route::middleware(ConditionalApiResponse::class)->group(function () {
    Route::get('/public/articles', [ArtikelController::class, 'publicIndex']);
    Route::get('/public/articles/{article}', [ArtikelController::class, 'publicShow'])->whereNumber('article');
});

// Gambar artikel publik disajikan terpisah dari payload daftar dan detail.
Route::get('/public/articles/{article}/image', [ArtikelController::class, 'publicImage'])->whereNumber('article');

// Seluruh endpoint utama membutuhkan sesi autentikasi dan format response kondisional.
Route::middleware(['auth:sanctum', ConditionalApiResponse::class])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
    Route::get('/notifications', [ReportController::class, 'notifications']);
    Route::patch('/notifications/read', [ReportController::class, 'markNotificationsAsRead']);
    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/statistics', [ReportController::class, 'statistics']);
    Route::get('/reports/assignees', [ReportController::class, 'assignees']);
    Route::patch('/reports/{report}/assignment', [ReportController::class, 'assignPetugas'])->whereNumber('report');
    Route::get('/reports/{report}', [ReportController::class, 'show'])->whereNumber('report');
    Route::patch('/reports/{report}', [ReportController::class, 'update'])->whereNumber('report');
    Route::get('/field-inspections', [BeritaAcaraSidakController::class, 'index']);
    Route::post('/field-inspections', [BeritaAcaraSidakController::class, 'store']);
    Route::get('/field-inspections/{inspection}/photos/{photo}', [BeritaAcaraSidakController::class, 'showPhoto'])
        ->whereNumber(['inspection', 'photo'])
        ->name('field-inspections.photos.show');
    Route::get('/field-inspections/{inspection}', [BeritaAcaraSidakController::class, 'show'])->whereNumber('inspection');
    Route::put('/field-inspections/{inspection}', [BeritaAcaraSidakController::class, 'update'])->whereNumber('inspection');
    Route::delete('/field-inspections/{inspection}', [BeritaAcaraSidakController::class, 'destroy'])->whereNumber('inspection');
    Route::get('/case-letters', [SuratKasusController::class, 'index']);
    Route::post('/case-letters', [SuratKasusController::class, 'store']);
    Route::get('/case-letters/{letter}/photos/{photo}', [SuratKasusController::class, 'showPhoto'])
        ->whereNumber(['letter', 'photo'])
        ->name('case-letters.photos.show');
    Route::get('/case-letter-templates', [CaseLetterTemplateController::class, 'index']);
    Route::post('/case-letter-templates', [CaseLetterTemplateController::class, 'store']);
    Route::put('/case-letter-templates/{jenisSurat}', [CaseLetterTemplateController::class, 'update']);
    Route::get('/case-letter-templates/{jenisSurat}/download', [CaseLetterTemplateController::class, 'download']);
    Route::delete('/case-letter-templates/{jenisSurat}', [CaseLetterTemplateController::class, 'destroy']);
    Route::get('/case-letters/{letter}/docx', [SuratKasusController::class, 'downloadDocx'])->whereNumber('letter');
    Route::get('/case-letters/{letter}', [SuratKasusController::class, 'show'])->whereNumber('letter');
    Route::put('/case-letters/{letter}', [SuratKasusController::class, 'update'])->whereNumber('letter');
    Route::delete('/case-letters/{letter}', [SuratKasusController::class, 'destroy'])->whereNumber('letter');
    Route::get('/my-reports', [ReportController::class, 'myLatestReport']);
    Route::post('/reports', [ReportController::class, 'store']);
    Route::get('/surveys', [SurveyController::class, 'index']);
    Route::get('/surveys/{reportId}', [SurveyController::class, 'show'])->whereNumber('reportId');
    Route::post('/surveys/{reportId}', [SurveyController::class, 'store'])->whereNumber('reportId');

    Route::get('/categories', [KategoriArtikelController::class, 'index']);
    Route::post('/categories', [KategoriArtikelController::class, 'store']);
    Route::get('/categories/{category}', [KategoriArtikelController::class, 'show'])->whereNumber('category');
    Route::put('/categories/{category}', [KategoriArtikelController::class, 'update'])->whereNumber('category');
    Route::delete('/categories/{category}', [KategoriArtikelController::class, 'destroy'])->whereNumber('category');

    Route::get('/articles', [ArtikelController::class, 'index']);
    Route::post('/articles', [ArtikelController::class, 'store']);
    Route::get('/articles/{article}', [ArtikelController::class, 'show'])->whereNumber('article');
    Route::put('/articles/{article}', [ArtikelController::class, 'update'])->whereNumber('article');
    Route::delete('/articles/{article}', [ArtikelController::class, 'destroy'])->whereNumber('article');

    Route::get('/users', [UserManagementController::class, 'index']);
    Route::post('/users', [UserManagementController::class, 'store']);
    Route::get('/users/{user}', [UserManagementController::class, 'show'])->whereNumber('user');
    Route::put('/users/{user}', [UserManagementController::class, 'update'])->whereNumber('user');
    Route::delete('/users/{user}', [UserManagementController::class, 'destroy'])->whereNumber('user');
});

// Media privat memakai autentikasi; response gambar dilayani secara streaming.
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/reports/evidence/{evidence}', [ReportController::class, 'showEvidence'])->whereNumber('evidence');
    Route::get('/my-reports/evidence/{evidence}', [ReportController::class, 'showEvidence'])
        ->whereNumber('evidence')
        ->name('reports.evidence');
    Route::get('/articles/{article}/image', [ArtikelController::class, 'image'])->whereNumber('article');
});
