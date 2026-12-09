<div class="sidebar">
    <div class="sidebar-inner">
        @if($senderName)<div class="sidebar-name">{{ $senderName }}</div>@endif
        @if($senderProfession)<div class="sidebar-sub">{{ $senderProfession }}</div>@endif
        @foreach($contacts as $contact)<div class="sidebar-line">{{ $contact }}</div>@endforeach
    </div>
</div>