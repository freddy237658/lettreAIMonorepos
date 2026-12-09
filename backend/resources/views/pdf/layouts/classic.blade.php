<div class="classic">
    @if($senderName)<div class="classic-name">{{ $senderName }}</div>@endif
    @if($senderProfession)<div class="classic-sub">{{ $senderProfession }}</div>@endif
    <div class="classic-rule"></div>
    @if(count($contacts) > 0)<div class="classic-contacts">{{ implode('   |   ', $contacts) }}</div>@endif
</div>