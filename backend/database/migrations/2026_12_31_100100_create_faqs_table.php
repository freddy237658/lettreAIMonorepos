<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->string('category', 60)->default('Général');
            $table->string('question');
            $table->text('answer');
            $table->unsignedInteger('position')->default(0);
            $table->boolean('is_published')->default(true);
            $table->timestamps();

            $table->index(['is_published', 'position']);
        });

        // Contenu de départ : la FAQ n'est jamais vide sur une installation neuve (pas besoin de seeder).
        $rows = [
            ['Général', 'Comment créer une lettre ?', "Choisissez un type de lettre, sélectionnez un modèle, remplissez le formulaire, puis laissez l'IA rédiger. Vous pouvez ensuite modifier le texte et télécharger le PDF."],
            ['Général', "L'IA invente-t-elle des informations à mon sujet ?", "Non. LettreAI n'utilise que les informations saisies dans le formulaire. Si une information n'est pas renseignée, elle n'apparaît pas dans la lettre."],
            ['Général', 'Puis-je modifier la lettre avant de la télécharger ?', "Oui. L'éditeur permet de modifier le texte, la police, la taille, l'interligne, les marges et d'ajouter une signature."],
            ['Général', 'Mes lettres sont-elles privées ?', "Vos lettres sont rattachées à votre compte et ne sont visibles que par vous. Vous pouvez les supprimer à tout moment depuis l'historique."],
            ['Modèles et crédits', 'Quelle est la différence entre les modèles gratuits et premium ?', 'Les modèles gratuits sont accessibles à tous les comptes. Les modèles premium offrent des mises en page supplémentaires et sont réservés aux abonnés.'],
            ['Modèles et crédits', "Qu'est-ce qu'un crédit ?", "Une génération, une correction ou une reformulation par l'IA consomme un crédit. Le plan gratuit inclut quelques crédits par mois ; le plan Premium n'est pas limité."],
            ['Paiement', 'Quels moyens de paiement sont acceptés ?', "Carte bancaire, PayPal, Orange Money et MTN Mobile Money sont prévus. Le paiement est confirmé côté serveur avant l'activation de votre abonnement."],
            ['Paiement', 'Puis-je annuler mon abonnement ?', "Oui, depuis Mon compte > Abonnement. Vous conservez vos avantages jusqu'à la fin de la période payée."],
        ];
        foreach ($rows as $i => [$category, $question, $answer]) {
            DB::table('faqs')->insert(['category' => $category, 'question' => $question, 'answer' => $answer, 'position' => $i + 1, 'is_published' => true, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('faqs');
    }
};
