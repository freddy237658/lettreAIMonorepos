<div class="min">
    @if($senderName)<div class="min-name">{{ $senderName }}</div>@endif
    @if($senderProfession)<div class="min-line">{{ $senderProfession }}</div>@endif
    @foreach($contacts as $contact)<div class="min-line">{{ $contact }}</div>@endforeach
</div>