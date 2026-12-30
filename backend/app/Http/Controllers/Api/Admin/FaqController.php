<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\FaqResource;
use App\Models\Faq;
use Illuminate\Http\Request;

class FaqController extends Controller
{
    private const RULES = [
        'category' => ['sometimes', 'nullable', 'string', 'max:60'],
        'question' => ['required', 'string', 'max:255'],
        'answer' => ['required', 'string', 'max:3000'],
        'is_published' => ['sometimes', 'boolean'],
    ];

    public function index()
    {
        return FaqResource::collection(Faq::ordered()->get());
    }

    public function store(Request $request)
    {
        $data = $request->validate(self::RULES);
        $data['category'] = trim($data['category'] ?? '') ?: 'Général';
        $data['position'] = (int) Faq::max('position') + 1;

        return (new FaqResource(Faq::create($data)))->response()->setStatusCode(201);
    }

    public function update(Request $request, Faq $faq)
    {
        $data = $request->validate(self::RULES);
        if (array_key_exists('category', $data)) {
            $data['category'] = trim($data['category'] ?? '') ?: 'Général';
        }
        $faq->update($data);

        return new FaqResource($faq);
    }

    public function destroy(Faq $faq)
    {
        $faq->delete();

        return response()->noContent();
    }

    /** Reçoit la liste COMPLÈTE des ids dans le nouvel ordre. */
    public function reorder(Request $request)
    {
        $ids = $request->validate(['ids' => ['required', 'array', 'min:1'], 'ids.*' => ['integer', 'exists:faqs,id']])['ids'];
        foreach (array_values($ids) as $i => $id) {
            Faq::whereKey($id)->update(['position' => $i + 1]);
        }

        return FaqResource::collection(Faq::ordered()->get());
    }
}
