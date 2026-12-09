<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\LetterType;
use App\Models\Template;
use Illuminate\Database\Seeder;

/**
 * CatalogSeeder — importe dans MySQL le catalogue du prototype React
 * (5 catégories, 17 modèles avec leurs champs de formulaire).
 *
 * Idempotent : on peut le relancer sans créer de doublons (updateOrCreate sur le slug).
 * Lancer : docker compose exec app php artisan db:seed --class=CatalogSeeder
 */
class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['emploi', 'Emploi', 'bi-briefcase-fill', 'Lettre de motivation, demande d\'emploi, candidature spontanée, lettre de stage…', 0],
            ['scolaire', 'Scolaire & Universitaire', 'bi-mortarboard-fill', 'Demande d\'inscription, bourse, attestation, relevé de notes…', 1],
            ['administratif', 'Administratif', 'bi-buildings-fill', 'Demande administrative, réclamation, autorisation, attestation…', 2],
            ['professionnel', 'Professionnel', 'bi-graph-up-arrow', 'Lettre commerciale, partenariat, collaboration, devis, relance…', 3],
            ['personnel', 'Personnel', 'bi-heart-fill', 'Remerciement, excuses, félicitations, invitation, condoléances…', 4],
        ];

        foreach ($categories as [$slug, $name, $icon, $description, $position]) {
            Category::updateOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'icon' => $icon, 'description' => $description, 'position' => $position, 'is_active' => true]
            );
        }

        // [slug, nom, catégorie, description, layout, premium, populaire, champs]
        $templates = [
            [
                'slug' => 'lettre-motivation', 'name' => 'Lettre de motivation', 'category' => 'emploi',
                'description' => 'Une lettre de motivation percutante et professionnelle pour augmenter vos chances d’obtenir un entretien.',
                'layout' => 'minimal', 'premium' => false, 'popular' => true,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'profession', 'label' => 'Profession ou titre (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. Développeur web'],
                ['name' => 'poste', 'label' => 'Poste visé', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Développeur web'],
                ['name' => 'entreprise', 'label' => 'Entreprise', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Société Générale Cameroun'],
                ['name' => 'experience', 'label' => 'Votre expérience (optionnel)', 'type' => 'textarea', 'placeholder' => 'Ex. 2 ans d’expérience en développement web, un stage de 6 mois…'],
                ['name' => 'points_forts', 'label' => 'Points forts (optionnel)', 'type' => 'textarea', 'placeholder' => 'Ex. Rigueur, esprit d’équipe, maîtrise de React…'],
                ['name' => 'motivation', 'label' => 'Votre motivation', 'type' => 'textarea', 'required' => true, 'placeholder' => 'Pourquoi ce poste et cette entreprise vous intéressent-ils ?'],
                ],
            ],
            [
                'slug' => 'demande-emploi', 'name' => 'Demande d\'emploi', 'category' => 'emploi',
                'description' => 'Proposez votre candidature de manière claire et directe pour un poste précis.',
                'layout' => 'classic', 'premium' => false, 'popular' => true,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'profession', 'label' => 'Profession ou titre (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. Développeur web'],
                ['name' => 'poste', 'label' => 'Poste recherché', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Assistant comptable'],
                ['name' => 'entreprise', 'label' => 'Entreprise ou organisme', 'type' => 'text', 'required' => true],
                ['name' => 'experience', 'label' => 'Expérience (optionnel)', 'type' => 'textarea'],
                ['name' => 'competences', 'label' => 'Compétences principales (optionnel)', 'type' => 'textarea'],
                ['name' => 'disponibilite', 'label' => 'Disponibilité (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. Immédiate'],
                ],
            ],
            [
                'slug' => 'candidature-spontanee', 'name' => 'Candidature spontanée', 'category' => 'emploi',
                'description' => 'Contactez une entreprise qui ne recrute pas officiellement avec une mise en page moderne.',
                'layout' => 'sidebar', 'premium' => true, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'profession', 'label' => 'Profession ou titre (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. Développeur web'],
                ['name' => 'poste', 'label' => 'Type de poste souhaité', 'type' => 'text', 'required' => true],
                ['name' => 'entreprise', 'label' => 'Entreprise ciblée', 'type' => 'text', 'required' => true],
                ['name' => 'experience', 'label' => 'Votre parcours (optionnel)', 'type' => 'textarea'],
                ['name' => 'motivation', 'label' => 'Votre motivation', 'type' => 'textarea', 'required' => true],
                ],
            ],
            [
                'slug' => 'demande-stage', 'name' => 'Demande de stage', 'category' => 'emploi',
                'description' => 'Pour les étudiants qui cherchent un stage académique ou professionnel.',
                'layout' => 'minimal', 'premium' => false, 'popular' => true,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'etablissement', 'label' => 'Établissement', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Institut Universitaire de la Côte'],
                ['name' => 'filiere', 'label' => 'Filière et niveau', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Licence 3 Informatique'],
                ['name' => 'entreprise', 'label' => 'Entreprise visée', 'type' => 'text', 'required' => true],
                ['name' => 'poste', 'label' => 'Domaine ou poste de stage', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. développement web'],
                ['name' => 'duree', 'label' => 'Durée (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. 3 mois', 'half_width' => true],
                ['name' => 'periode', 'label' => 'Période (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. à partir de janvier', 'half_width' => true],
                ['name' => 'motivation', 'label' => 'Votre motivation', 'type' => 'textarea', 'required' => true],
                ],
            ],
            [
                'slug' => 'lettre-recommandation', 'name' => 'Lettre de recommandation', 'category' => 'emploi',
                'description' => 'Recommandez un collègue, un étudiant ou un collaborateur avec une présentation soignée.',
                'layout' => 'band', 'premium' => true, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'fonction', 'label' => 'Votre fonction (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Votre organisation (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'personne', 'label' => 'Personne recommandée', 'type' => 'text', 'required' => true],
                ['name' => 'relation', 'label' => 'Nature de la relation', 'type' => 'select', 'required' => true, 'options' => ['Collègue', 'Supérieur hiérarchique', 'Enseignant', 'Client', 'Autre'], 'half_width' => true],
                ['name' => 'duree', 'label' => 'Depuis combien de temps (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. 3 ans', 'half_width' => true],
                ['name' => 'qualites', 'label' => 'Qualités observées', 'type' => 'textarea', 'required' => true],
                ['name' => 'destinataire', 'label' => 'Nom du destinataire (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. M. le Directeur des ressources humaines', 'half_width' => true],
                ],
            ],
            [
                'slug' => 'lettre-demission', 'name' => 'Lettre de démission', 'category' => 'emploi',
                'description' => 'Annoncez votre départ de façon claire et respectueuse.',
                'layout' => 'classic', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'poste', 'label' => 'Poste actuel', 'type' => 'text', 'required' => true],
                ['name' => 'entreprise', 'label' => 'Entreprise', 'type' => 'text', 'required' => true],
                ['name' => 'date_depart', 'label' => 'Date de départ souhaitée (optionnel)', 'type' => 'date', 'half_width' => true],
                ['name' => 'preavis', 'label' => 'Préavis', 'type' => 'select', 'options' => ['Préavis effectué en totalité', 'Préavis à définir ensemble', 'Dispense de préavis demandée'], 'half_width' => true],
                ['name' => 'motif', 'label' => 'Motif (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'demande-bourse', 'name' => 'Demande de bourse', 'category' => 'scolaire',
                'description' => 'Présentez votre situation et vos résultats pour obtenir une bourse ou une aide.',
                'layout' => 'classic', 'premium' => false, 'popular' => true,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'etablissement', 'label' => 'Établissement', 'type' => 'text', 'required' => true],
                ['name' => 'filiere', 'label' => 'Filière et niveau', 'type' => 'text', 'required' => true],
                ['name' => 'organisme', 'label' => 'Organisme ou service concerné', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Direction des affaires académiques'],
                ['name' => 'type_bourse', 'label' => 'Type de demande', 'type' => 'select', 'required' => true, 'options' => ['Bourse d\'études', 'Bourse d\'excellence', 'Aide financière']],
                ['name' => 'resultats', 'label' => 'Résultats scolaires (optionnel)', 'type' => 'textarea', 'placeholder' => 'Ex. Moyenne de 14/20 au dernier semestre'],
                ['name' => 'situation', 'label' => 'Raisons de la demande', 'type' => 'textarea', 'required' => true],
                ],
            ],
            [
                'slug' => 'demande-inscription', 'name' => 'Demande d\'inscription', 'category' => 'scolaire',
                'description' => 'Demandez votre inscription ou réinscription auprès d’un établissement.',
                'layout' => 'minimal', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Établissement visé', 'type' => 'text', 'required' => true],
                ['name' => 'formation', 'label' => 'Formation et niveau demandés', 'type' => 'text', 'required' => true],
                ['name' => 'diplome', 'label' => 'Dernier diplôme obtenu (optionnel)', 'type' => 'text'],
                ['name' => 'motivation', 'label' => 'Votre motivation', 'type' => 'textarea', 'required' => true],
                ],
            ],
            [
                'slug' => 'demande-attestation', 'name' => 'Demande d’attestation ou de relevé', 'category' => 'scolaire',
                'description' => 'Attestation de scolarité, relevé de notes, certificat ou duplicata de diplôme.',
                'layout' => 'classic', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Établissement', 'type' => 'text', 'required' => true],
                ['name' => 'document', 'label' => 'Document demandé', 'type' => 'select', 'required' => true, 'options' => ['Attestation de scolarité', 'Relevé de notes', 'Certificat de scolarité', 'Duplicata de diplôme']],
                ['name' => 'filiere', 'label' => 'Filière et niveau (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'annee', 'label' => 'Année académique (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. 2025-2026', 'half_width' => true],
                ['name' => 'motif', 'label' => 'Motif de la demande (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'lettre-administrative', 'name' => 'Lettre administrative', 'category' => 'administratif',
                'description' => 'Une demande formelle adressée à une administration ou à un service public.',
                'layout' => 'classic', 'premium' => false, 'popular' => true,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'destinataire', 'label' => 'Nom du destinataire (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. M. le Directeur des ressources humaines', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Administration ou service', 'type' => 'text', 'required' => true, 'half_width' => true],
                ['name' => 'objet', 'label' => 'Objet de la demande', 'type' => 'text', 'required' => true],
                ['name' => 'demande', 'label' => 'Détail de la demande', 'type' => 'textarea', 'required' => true],
                ['name' => 'pieces', 'label' => 'Pièces jointes (optionnel)', 'type' => 'text', 'placeholder' => 'Ex. copie de la carte d’identité, justificatif de domicile'],
                ],
            ],
            [
                'slug' => 'lettre-reclamation', 'name' => 'Lettre de réclamation', 'category' => 'administratif',
                'description' => 'Exposez un problème et demandez une solution de manière claire et argumentée.',
                'layout' => 'classic', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Entreprise ou service concerné', 'type' => 'text', 'required' => true],
                ['name' => 'objet', 'label' => 'Objet', 'type' => 'text', 'required' => true],
                ['name' => 'date_faits', 'label' => 'Date des faits (optionnel)', 'type' => 'date', 'half_width' => true],
                ['name' => 'reference', 'label' => 'Numéro de dossier ou de commande (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'faits', 'label' => 'Description des faits', 'type' => 'textarea', 'required' => true],
                ['name' => 'demande', 'label' => 'Ce que vous demandez', 'type' => 'textarea', 'required' => true],
                ],
            ],
            [
                'slug' => 'demande-devis', 'name' => 'Demande de devis', 'category' => 'professionnel',
                'description' => 'Sollicitez un devis auprès d’un fournisseur avec une présentation professionnelle.',
                'layout' => 'band', 'premium' => true, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'entreprise', 'label' => 'Votre entreprise (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Fournisseur', 'type' => 'text', 'required' => true],
                ['name' => 'produit', 'label' => 'Produit ou service demandé', 'type' => 'textarea', 'required' => true],
                ['name' => 'quantite', 'label' => 'Quantité (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'delai', 'label' => 'Délai souhaité (optionnel)', 'type' => 'text', 'half_width' => true],
                ],
            ],
            [
                'slug' => 'proposition-partenariat', 'name' => 'Proposition de partenariat', 'category' => 'professionnel',
                'description' => 'Proposez une collaboration à une autre entreprise ou organisation.',
                'layout' => 'sidebar', 'premium' => true, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'entreprise', 'label' => 'Votre entreprise', 'type' => 'text', 'required' => true],
                ['name' => 'organisme', 'label' => 'Entreprise destinataire', 'type' => 'text', 'required' => true],
                ['name' => 'proposition', 'label' => 'Proposition de collaboration', 'type' => 'textarea', 'required' => true],
                ['name' => 'avantages', 'label' => 'Bénéfices pour les deux parties (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'lettre-relance', 'name' => 'Lettre de relance', 'category' => 'professionnel',
                'description' => 'Relancez poliment un interlocuteur qui n’a pas encore répondu.',
                'layout' => 'classic', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Nom complet', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'email', 'label' => 'E-mail', 'type' => 'email', 'placeholder' => 'jean@exemple.com', 'half_width' => true],
                ['name' => 'telephone', 'label' => 'Téléphone', 'type' => 'tel', 'placeholder' => 'Ex. +237 6 12 34 56 78', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville', 'type' => 'text', 'placeholder' => 'Ex. Douala', 'half_width' => true],
                ['name' => 'organisme', 'label' => 'Destinataire ou entreprise', 'type' => 'text', 'required' => true],
                ['name' => 'objet', 'label' => 'Sujet de la relance', 'type' => 'text', 'required' => true],
                ['name' => 'date_envoi', 'label' => 'Date du premier envoi (optionnel)', 'type' => 'date'],
                ['name' => 'details', 'label' => 'Précisions (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'lettre-remerciement', 'name' => 'Lettre de remerciement', 'category' => 'personnel',
                'description' => 'Exprimez votre gratitude avec sincérité.',
                'layout' => 'minimal', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'destinataire', 'label' => 'Personne remerciée', 'type' => 'text', 'required' => true, 'half_width' => true],
                ['name' => 'raison', 'label' => 'Pourquoi la remercier ?', 'type' => 'textarea', 'required' => true],
                ['name' => 'message', 'label' => 'Message personnel (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'lettre-excuses', 'name' => 'Lettre d\'excuses', 'category' => 'personnel',
                'description' => 'Présentez vos excuses avec tact et proposez une solution.',
                'layout' => 'minimal', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'destinataire', 'label' => 'Destinataire', 'type' => 'text', 'required' => true, 'half_width' => true],
                ['name' => 'raison', 'label' => 'Motif des excuses', 'type' => 'textarea', 'required' => true],
                ['name' => 'engagement', 'label' => 'Ce que vous comptez faire (optionnel)', 'type' => 'textarea'],
                ],
            ],
            [
                'slug' => 'lettre-invitation', 'name' => 'Lettre d’invitation', 'category' => 'personnel',
                'description' => 'Invitez vos proches ou vos collègues à un événement.',
                'layout' => 'minimal', 'premium' => false, 'popular' => false,
                'fields' => [
                ['name' => 'nom', 'label' => 'Votre nom', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Jean Dupont', 'half_width' => true],
                ['name' => 'ville', 'label' => 'Ville (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'destinataire', 'label' => 'Personne invitée (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'evenement', 'label' => 'Événement', 'type' => 'text', 'required' => true, 'placeholder' => 'Ex. Ma soutenance de licence'],
                ['name' => 'date_evenement', 'label' => 'Date (optionnel)', 'type' => 'date', 'half_width' => true],
                ['name' => 'lieu', 'label' => 'Lieu (optionnel)', 'type' => 'text', 'half_width' => true],
                ['name' => 'details', 'label' => 'Précisions (optionnel)', 'type' => 'textarea'],
                ],
            ],
        ];

        foreach ($templates as $data) {
            $category = Category::where('slug', $data['category'])->firstOrFail();

            // Chaque catégorie a un "type de lettre" générique (voir Admin\TemplateController).
            $letterType = LetterType::firstOrCreate(
                ['category_id' => $category->id, 'slug' => $category->slug.'-general'],
                ['name' => $category->name, 'position' => 0]
            );

            $template = Template::updateOrCreate(
                ['slug' => $data['slug']],
                [
                    'letter_type_id' => $letterType->id,
                    'name' => $data['name'],
                    'description' => $data['description'],
                    'layout' => $data['layout'],
                    'is_premium' => $data['premium'],
                    'is_popular' => $data['popular'],
                    'is_active' => true,
                    'rating' => 4.7,
                    'rating_count' => 0,
                ]
            );

            foreach ($data['fields'] as $position => $field) {
                $template->fields()->updateOrCreate(
                    ['name' => $field['name']],
                    $field + ['position' => $position, 'required' => false, 'half_width' => false, 'placeholder' => null, 'options' => null]
                );
            }
        }
    }
}
