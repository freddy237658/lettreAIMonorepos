<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\FaqResource;
use App\Models\Faq;

class FaqController extends Controller
{
    /** Public : uniquement les questions publiées, dans l'ordre choisi par l'admin. */
    public function index()
    {
        return FaqResource::collection(Faq::published()->ordered()->get());
    }
}
