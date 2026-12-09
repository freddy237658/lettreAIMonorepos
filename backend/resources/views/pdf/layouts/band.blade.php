<div class="band">
    <table>
        <tr>
            <td>
                @if($senderName)<div class="band-name">{{ $senderName }}</div>@endif
                @if($senderProfession)<div class="band-sub">{{ $senderProfession }}</div>@endif
            </td>
            <td class="band-contacts">
                @foreach($contacts as $contact)<div>{{ $contact }}</div>@endforeach
            </td>
        </tr>
    </table>
</div>
<div class="band-accent"></div>