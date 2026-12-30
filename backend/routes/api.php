<?php

use App\Http\Controllers\Api\AuthController;
use Illuminate\Support\Facades\Route;


use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\ProfileController;


use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\TemplateController as AdminTemplateController;
use App\Http\Controllers\Api\Admin\TemplateFieldController as AdminTemplateFieldController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\TemplateController;

use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\LetterController;

use App\Http\Controllers\Api\LetterPdfController;
use App\Http\Controllers\Api\Admin\AiSupervisionController;
use App\Http\Controllers\Api\AIController;
  use App\Http\Controllers\Api\Admin\DesignAssetController;
use App\Http\Controllers\Api\PasswordController;

use App\Http\Controllers\Api\Admin\CreditCostController;
use App\Http\Controllers\Api\Admin\PlanController as AdminPlanController;
use App\Http\Controllers\Api\Admin\UserCreditController;
use App\Http\Controllers\Api\Admin\UserSubscriptionController;
use App\Http\Controllers\Api\CreditController;
use App\Http\Controllers\Api\PlanController;
use App\Http\Controllers\Api\SubscriptionController;


use App\Http\Controllers\Api\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PaymentMethodController;
use App\Http\Controllers\Api\PaymentWebhookController;

// --- Module 8 : public ---
Route::get('/payment-methods', [PaymentMethodController::class, 'methods']);
Route::get('/credit-packs', [PaymentMethodController::class, 'packs']);

// Le webhook est PUBLIC (le prestataire n'a pas de compte) mais protégé par sa signature.
Route::post('/webhooks/payments/{provider}', PaymentWebhookController::class)
    ->middleware('throttle:webhooks');

Route::middleware('auth:sanctum')->group(function () {
    // ... routes existantes ...

    // --- Module 8 : mes paiements ---
    Route::post('/payments', [PaymentController::class, 'store'])->middleware('throttle:payments');
    Route::get('/payments', [PaymentController::class, 'index']);
    Route::get('/payments/{payment}', [PaymentController::class, 'show']);

    Route::prefix('admin')->middleware('admin')->group(function () {
        // ... routes admin existantes ...

        // --- Module 8 : vue admin des transactions ---
        Route::get('/payments', [AdminPaymentController::class, 'index']);
        Route::get('/payments/{payment}', [AdminPaymentController::class, 'show']);
    });
});
// --- Module 7 : plans (public) ---
Route::get('/plans', [PlanController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    // ... routes existantes ...

    // --- Module 7 : mon abonnement et mes crédits ---
    Route::get('/subscription', [SubscriptionController::class, 'show']);
    Route::post('/subscription/cancel', [SubscriptionController::class, 'cancel']);
    Route::get('/credits/transactions', [CreditController::class, 'index']);

    Route::prefix('admin')->middleware('admin')->group(function () {
        // ... routes admin existantes ...
      

Route::put('/user/password', [PasswordController::class, 'update']);

        // --- Module 7 : administration ---
        Route::get('/plans', [AdminPlanController::class, 'index']);
        Route::put('/plans/{plan}', [AdminPlanController::class, 'update']);
        Route::get('/settings/credit-costs', [CreditCostController::class, 'show']);
        Route::put('/settings/credit-costs', [CreditCostController::class, 'update']);
        Route::post('/users/{user}/subscription', [UserSubscriptionController::class, 'store']);
        Route::delete('/users/{user}/subscription', [UserSubscriptionController::class, 'destroy']);
        Route::post('/users/{user}/credits', [UserCreditController::class, 'store']);
    });
});


Route::middleware('auth:sanctum')->group(function () {
    // ... routes existantes ...


    // --- Module 6 : PDF ---
    Route::get('/letters/{letter}/pdf', [LetterPdfController::class, 'show'])
        ->middleware('throttle:pdf');
    // --- Module 5 : IA (§9 du cahier des charges) ---
    Route::prefix('ai')->middleware('throttle:ai')->group(function () {
        Route::post('/generate', [AIController::class, 'generate']);
        Route::post('/rewrite', [AIController::class, 'rewrite']);
        Route::post('/correct', [AIController::class, 'correct']);
        Route::post('/shorten', [AIController::class, 'shorten']);
        Route::post('/expand', [AIController::class, 'expand']);
    });

    Route::prefix('admin')->middleware('admin')->group(function () {
        // ... routes admin existantes ...

        // --- Module 5 : supervision IA ---
        Route::get('/ai/providers', [AiSupervisionController::class, 'providers']);
        Route::get('/ai/logs', [AiSupervisionController::class, 'logs']);
    });
});



Route::middleware('auth:sanctum')->group(function () {
    // ... routes existantes (profil, admin...) ...

    // --- Module 4 : Lettres ---
    // apiResource génère automatiquement index/store/show/update/destroy
    // avec les bonnes méthodes HTTP (GET/POST/PUT/DELETE), sur le modèle
    // des conventions REST déjà listées au §9 du cahier des charges.
    Route::apiResource('letters', LetterController::class);
    Route::post('/letters/{letter}/duplicate', [LetterController::class, 'duplicate']);
    Route::get('/letters/{letter}/versions', [LetterController::class, 'versions']);

    // --- Module 4 : Favoris ---
    Route::get('/favorites', [FavoriteController::class, 'index']);
    Route::post('/templates/{template}/favorite', [FavoriteController::class, 'toggle']);
});

// --- Module 3 : Catalogue public (aucune authentification requise) ---
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/{category:slug}', [CategoryController::class, 'show']);
Route::get('/templates', [TemplateController::class, 'index']);
Route::get('/templates/{template:slug}', [TemplateController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    // ... routes existantes (logout, profil, admin/users...) ...

    Route::prefix('admin')->middleware('admin')->group(function () {
        // ... routes existantes (users) ...

        // --- Module 3 : Catalogue admin ---
        Route::post('/categories', [AdminCategoryController::class, 'store']);
        Route::put('/categories/{category}', [AdminCategoryController::class, 'update']);
        Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy']);

        // --- Éditeur de modèles : brouillon → publié ---
        Route::get('/templates', [AdminTemplateController::class, 'index']);
        Route::get('/templates/{template}', [AdminTemplateController::class, 'show']);
        Route::post('/templates', [AdminTemplateController::class, 'store']);
        Route::put('/templates/{template}', [AdminTemplateController::class, 'update']);
        Route::put('/templates/{template}/design', [AdminTemplateController::class, 'updateDesign']);
        Route::post('/templates/{template}/publish', [AdminTemplateController::class, 'publish']);
        Route::post('/templates/{template}/unpublish', [AdminTemplateController::class, 'unpublish']);
        Route::post('/templates/{template}/duplicate', [AdminTemplateController::class, 'duplicate']);
        Route::delete('/templates/{template}', [AdminTemplateController::class, 'destroy']);

        // Images de décoration (logos, motifs) utilisables dans l'éditeur.
        Route::post('/design-assets', [DesignAssetController::class, 'store']);

        Route::post('/templates/{template}/fields', [AdminTemplateFieldController::class, 'store']);
        Route::put('/templates/{template}/fields/{field}', [AdminTemplateFieldController::class, 'update']);
        Route::delete('/templates/{template}/fields/{field}', [AdminTemplateFieldController::class, 'destroy']);
    });
});



Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/email/verification-notification', [AuthController::class, 'sendVerificationEmail']);
    Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
        ->middleware('signed')
        ->name('verification.verify');
});



// ... (groupe 'auth' existant inchangé) ...

Route::middleware('auth:sanctum')->group(function () {
    // ... (routes existantes : logout, /user, vérification email) ...

    // --- Module 2 : Profil utilisateur ---
    Route::put('/user/profile', [ProfileController::class, 'update']);
    Route::put('/user/preferences', [ProfileController::class, 'updatePreferences']);
    Route::post('/user/photo', [ProfileController::class, 'uploadPhoto']);
    Route::post('/user/signature', [ProfileController::class, 'uploadSignature']);

    // --- Module 2 : Administration des utilisateurs ---
    // Double middleware : 'auth:sanctum' (déjà posé par le groupe parent)
    // ET 'admin' (notre middleware personnalisé) — il faut être connecté
    // ET être administrateur pour accéder à ce qui suit.
    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::patch('/users/{user}/suspend', [AdminUserController::class, 'suspend']);
        Route::patch('/users/{user}/reactivate', [AdminUserController::class, 'reactivate']);
        Route::patch('/users/{user}/role', [AdminUserController::class, 'updateRole']);
    });
});

// --- Module 9 : notifications internes ---
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/notifications', [\App\Http\Controllers\Api\NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [\App\Http\Controllers\Api\NotificationController::class, 'unreadCount']);
    Route::post('/notifications/read-all', [\App\Http\Controllers\Api\NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{id}/read', [\App\Http\Controllers\Api\NotificationController::class, 'markRead'])->whereNumber('id');
    Route::delete('/notifications/{id}', [\App\Http\Controllers\Api\NotificationController::class, 'destroy'])->whereNumber('id');

    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::post('/notifications/broadcast', [\App\Http\Controllers\Api\Admin\NotificationController::class, 'broadcast']);
        Route::get('/notifications/broadcasts', [\App\Http\Controllers\Api\Admin\NotificationController::class, 'broadcasts']);

        // --- Module 10 : FAQ (gestion) ---
        Route::get('/faqs', [\App\Http\Controllers\Api\Admin\FaqController::class, 'index']);
        Route::post('/faqs', [\App\Http\Controllers\Api\Admin\FaqController::class, 'store']);
        Route::put('/faqs/reorder', [\App\Http\Controllers\Api\Admin\FaqController::class, 'reorder']);
        Route::put('/faqs/{faq}', [\App\Http\Controllers\Api\Admin\FaqController::class, 'update']);
        Route::delete('/faqs/{faq}', [\App\Http\Controllers\Api\Admin\FaqController::class, 'destroy']);
    });
});

// --- Module 10 : FAQ publique ---
Route::get('/faqs', [\App\Http\Controllers\Api\FaqController::class, 'index']);
