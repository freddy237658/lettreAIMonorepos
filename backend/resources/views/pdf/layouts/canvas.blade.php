{{-- Mise en page libre : tous les styles ont été construits par LetterViewModel à partir d'un design nettoyé. --}}
@if($canvas['background'])
    <div class="cv-page" style="left:-{{ $canvas['originLeft'] }}mm; top:-{{ $canvas['originTop'] }}mm; width:210mm; height:297mm; background-color:{{ $canvas['background'] }};"></div>
@endif

@foreach($canvas['elements'] as $el)
    @if($el['type'] === 'text')
        <div style="{{ $el['style'] }}">@foreach($el['lines'] as $line){{ $line }}@if(! $loop->last)<br>@endif @endforeach</div>
    @elseif($el['type'] === 'image')
        <div style="{{ $el['style'] }}"><img class="cv-img" src="{{ $el['src'] }}"></div>
    @else
        <div style="{{ $el['style'] }}"></div>
    @endif
@endforeach

{{-- La marge haute de la 1re page est plus grande que celle des suivantes : cet espaceur la compense. --}}
@if($headSpacer > 0)
    <div style="height:{{ $headSpacer }}mm;"></div>
@endif
