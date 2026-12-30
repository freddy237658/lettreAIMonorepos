<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>{{ $title }}</title>
    <style>
        {{-- DomPDF ne comprend que le CSS 2.1 : pas de flexbox ni de grid, d'où les tables et les positions fixes. --}}
        {{-- Polices du design (catalogue OFL) : fichiers TTF dans resources/fonts, lus par DomPDF. --}}
        @foreach($fontFaces as $face)
        @font-face { font-family: '{{ $face['family'] }}'; font-weight: {{ $face['weight'] }}; font-style: {{ $face['style'] }}; src: url('{{ $face['path'] }}') format('truetype'); }
        @endforeach
        {{-- @page définit les marges de la feuille A4 ; les bandeaux "débordent" dans les marges grâce à des marges négatives. --}}
        @page { margin: {{ $pageMargin }}; }
        body { margin: 0; font-family: '{{ $font }}', sans-serif; font-size: {{ $fontSize }}pt; line-height: {{ $lineHeight }}; color: #1f2937; }
        p { margin: 0 0 {{ round($fontSize * 0.8, 1) }}pt 0; }

        /* Bloc commun : destinataire, lieu et date, objet, signature */
        table.recipient { width: 100%; margin: 0 0 {{ round($fontSize * 1.2, 1) }}pt 0; }
        .place-date { text-align: right; margin-bottom: {{ round($fontSize * 1.4, 1) }}pt; }
        .subject { margin-bottom: {{ round($fontSize * 1.2, 1) }}pt; }
        .signature { margin: 2pt 0 2pt 0; }

        /* Mise en page "minimal" */
        .min { margin-bottom: 16pt; }
        .min-name { font-size: {{ round($fontSize * 1.2, 1) }}pt; font-weight: bold; color: {{ $primary }}; }
        .min-line { font-size: {{ round($fontSize * 0.82, 1) }}pt; color: #6b7280; }

        /* Mise en page "classic" */
        .classic { text-align: center; margin-bottom: 18pt; }
        .classic-name { font-size: {{ round($fontSize * 1.8, 1) }}pt; font-weight: bold; letter-spacing: 3pt; text-transform: uppercase; color: {{ $primary }}; }
        .classic-sub { margin-top: 3pt; font-size: {{ round($fontSize * 0.78, 1) }}pt; letter-spacing: 2pt; text-transform: uppercase; color: #6b7280; }
        .classic-rule { width: 38mm; margin: 9pt auto; border-top: 2pt solid {{ $accent }}; }
        .classic-contacts { font-size: {{ round($fontSize * 0.8, 1) }}pt; color: #6b7280; padding-bottom: 10pt; border-bottom: 0.5pt solid #d1d5db; }

        /* Mise en page "band" : bandeau coloré pleine largeur (1 mm de débord en plus à droite : évite un filet blanc dû à l'arrondi) */
        .band { margin: -{{ $margin }}mm -{{ $margin + 1 }}mm 0 -{{ $margin }}mm; padding: {{ $margin }}mm {{ $margin + 1 }}mm 7mm {{ $margin }}mm; background-color: {{ $primary }}; color: #ffffff; }
        .band table { width: 100%; }
        .band td { vertical-align: middle; }
        .band-name { font-size: {{ round($fontSize * 1.5, 1) }}pt; font-weight: bold; }
        .band-sub { font-size: {{ round($fontSize * 0.85, 1) }}pt; color: #e5e7eb; }
        .band-contacts { text-align: right; font-size: {{ round($fontSize * 0.8, 1) }}pt; color: #ffffff; }
        .band-accent { margin: 0 -{{ $margin + 1 }}mm 10mm -{{ $margin }}mm; height: 2.5mm; background-color: {{ $accent }}; }

        /* Mise en page "sidebar" : bande latérale fixe, répétée sur chaque page */
        .sidebar { position: fixed; left: -{{ $margin }}mm; top: -{{ $margin }}mm; width: {{ $sidebarWidth }}mm; height: 297mm; background-color: {{ $tint }}; border-right: 2pt solid {{ $accent }}; }
        .sidebar-inner { padding: {{ $margin }}mm 6mm 0 {{ $margin }}mm; }
        .sidebar-name { font-size: {{ round($fontSize * 1.25, 1) }}pt; font-weight: bold; color: {{ $primary }}; }
        .sidebar-sub { margin: 2pt 0 14pt 0; font-size: {{ round($fontSize * 0.8, 1) }}pt; text-transform: uppercase; letter-spacing: 1pt; color: #6b7280; }
        .sidebar-line { margin-bottom: 6pt; font-size: {{ round($fontSize * 0.78, 1) }}pt; color: #374151; }
        .with-sidebar { margin-left: 54mm; }

        /* Mise en page "canvas" : éléments libres créés dans l'éditeur de modèles (positions en mm, déjà calculées) */
        .cv-page { position: fixed; z-index: -1; }
        .cv-img { display: block; width: 100%; height: 100%; }
    </style>
</head>
<body>
    {{-- En-tête propre à chaque mise en page : on inclut le bon fichier selon $layout. --}}
    @include('pdf.layouts.'.$layout)

    <div class="{{ $layout === 'sidebar' ? 'with-sidebar' : '' }}">
        @if(count($recipient) > 0)
            <table class="recipient">
                <tr>
                    <td style="width: 50%;">&nbsp;</td>
                    <td>@foreach($recipient as $line)<div>{{ $line }}</div>@endforeach</td>
                </tr>
            </table>
        @endif

        <p class="place-date">{{ $placeDate }}</p>

        @if($subject)
            <p class="subject"><strong>Objet :</strong> {{ $subject }}</p>
        @endif

        @foreach($paragraphs as $i => $html)
            @if($signature && $signatureAt === $i)
                <div class="signature"><img src="{{ $signature }}" style="height: 16mm;"></div>
            @endif
            {{-- {!! !!} n'échappe pas : sûr ici car chaque ligne a déjà été échappée par LetterViewModel. --}}
            <p>{!! $html !!}</p>
        @endforeach

        @if($signature && $signatureAt === count($paragraphs))
            <div class="signature"><img src="{{ $signature }}" style="height: 16mm;"></div>
        @endif
    </div>
</body>
</html>