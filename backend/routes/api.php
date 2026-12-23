<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CalibrationController;
use App\Http\Controllers\Api\EquipmentController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SampleController;
use App\Http\Controllers\Api\SystemController;
use App\Http\Controllers\Api\TestRequestController;
use App\Http\Controllers\Api\TestResultController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - LIMS PT Bumi Menara Internusa
|--------------------------------------------------------------------------
*/

Route::get('/health', function () {
    return response()->json([
        'success' => true,
        'message' => 'LIMS BMI API is running.',
        'data' => [
            'service' => 'lims-bmi-backend',
            'version' => '1.0.0',
        ],
    ]);
});

// Authentication (Sanctum) — supports both /login and /auth/login
Route::post('/login', [AuthController::class, 'login']);
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'me']);

    // Samples
    Route::get('/samples', [SampleController::class, 'index']);
    Route::post('/samples', [SampleController::class, 'store']);
    Route::get('/samples/{sample}', [SampleController::class, 'show']);
    Route::put('/samples/{sample}', [SampleController::class, 'update']);
    Route::post('/samples/{sample}/assign-testing', [SampleController::class, 'assignTesting']);

    // Testing & Approvals
    Route::get('/test-requests', [TestRequestController::class, 'index']);
    Route::post('/test-requests', [TestRequestController::class, 'store']);

    Route::get('/test-results', [TestResultController::class, 'index']);
    Route::post('/test-results', [TestResultController::class, 'store']);
    Route::get('/test-results/{testResult}', [TestResultController::class, 'show']);
    Route::put('/test-results/{testResult}', [TestResultController::class, 'update']);
    Route::post('/test-results/{testResult}/submit', [TestResultController::class, 'submit']);
    Route::post('/test-results/{testResult}/verify', [TestResultController::class, 'verify']);
    Route::post('/test-results/{testResult}/return', [TestResultController::class, 'returnResult']);
    Route::post('/test-results/{testResult}/approve', [TestResultController::class, 'approve']);
    Route::post('/test-results/{testResult}/request-retest', [TestResultController::class, 'requestRetest']);

    // Equipment, Calibration & Maintenance
    Route::get('/equipment', [EquipmentController::class, 'index']);
    Route::post('/equipment', [EquipmentController::class, 'store']);
    Route::get('/equipment/{equipment}', [EquipmentController::class, 'show']);
    Route::put('/equipment/{equipment}', [EquipmentController::class, 'update']);
    Route::delete('/equipment/{equipment}', [EquipmentController::class, 'destroy']);
    Route::get('/equipment/{equipment}/usage', [EquipmentController::class, 'usageHistory']);

    Route::get('/calibrations', [CalibrationController::class, 'index']);
    Route::post('/calibrations', [CalibrationController::class, 'store']);
    Route::put('/calibrations/{calibration}', [CalibrationController::class, 'update']);
    Route::delete('/calibrations/{calibration}', [CalibrationController::class, 'destroy']);
    Route::get('/calibrations/{calibration}/attachment', [CalibrationController::class, 'downloadAttachment']);
    Route::get('/calibration-schedules', [CalibrationController::class, 'schedules']);
    Route::get('/maintenance', [CalibrationController::class, 'maintenanceIndex']);
    Route::post('/maintenance', [CalibrationController::class, 'storeMaintenance']);
    Route::put('/maintenance/{maintenance}', [CalibrationController::class, 'updateMaintenance']);
    Route::delete('/maintenance/{maintenance}', [CalibrationController::class, 'destroyMaintenance']);
    Route::get('/maintenance/{maintenance}/attachment', [CalibrationController::class, 'downloadMaintenanceAttachment']);

    // Reporting
    Route::get('/reports', [ReportController::class, 'index']);
    Route::post('/reports/generate', [ReportController::class, 'generate']);
    Route::get('/reports/{report}', [ReportController::class, 'show']);
    Route::get('/reports/{report}/pdf', [ReportController::class, 'downloadPdf']);

    // Common System Services
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{user}', [UserController::class, 'update']);
    Route::get('/roles', [UserController::class, 'roles']);
    Route::put('/roles/{role}/permissions', [UserController::class, 'updateRolePermissions']);
    Route::get('/permissions', [UserController::class, 'permissions']);

    Route::get('/dashboard', [SystemController::class, 'dashboard']);
    Route::get('/notifications', [SystemController::class, 'notifications']);
    Route::post('/notifications/send', [SystemController::class, 'sendNotification']);
    Route::patch('/notifications/{id}/read', [SystemController::class, 'markNotificationRead']);
    Route::post('/notifications/mark-all-read', [SystemController::class, 'markAllNotificationsRead']);
    Route::get('/audit-logs', [SystemController::class, 'auditLogs']);
    Route::get('/audit-logs/export', [SystemController::class, 'exportAuditLogs']);
    Route::get('/audit-logs/{auditLog}', [SystemController::class, 'showAuditLog']);
    Route::get('/master-data', [SystemController::class, 'masterData']);
    Route::post('/master-data/specifications', [SystemController::class, 'storeSpecificationVersion']);
});
