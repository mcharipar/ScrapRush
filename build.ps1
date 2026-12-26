$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    New-Item -Path dist -ItemType Directory -Force | Out-Null
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    $effects = 'field2','field3','mix4','field5','field6','dispatch','call1','call2','call3','call4','call5','radio0','radio1','radio2','radio3','radio4','radio5','radio6','radio7','radio8','radio9','radio10','radio11','radio12','radio13','radio14','radio15','radio16','shift0','shift1','shift2','shift3','shift4','shift5','shift6','shift7','shift8','shift9','shift10','shift11','comms1','comms2','comms3','comms4','comms5','comms6','comms7','comms8','comms9','comms10','comms11','comms12','comms13','comms14','comms15','comms16','comms17','comms18','comms19','interns','reply0','reply1','reply2','reply3','reply4','reply5','reply6','reply7','reply8','reply9','reply10','reply11','reply12','reply13','reply14','reply15','reply16','reply17','reply18','reply19','reply20','reply21','reply22','reply23','reply24','reply25','reply26','reply27','reply28','reply29','reply30','reply31','reply32','reply33','reply34','reply35','reply36','reply37','reply38','reply39'
    $effects += 0..79 | ForEach-Object { 'bark'+$_ }
    $effects += 0..59 | ForEach-Object { 'spec'+$_ }
    $effects += 'rivet','tesla'
    $clips = foreach ($file in $effects) {
        "'" + [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PSScriptRoot\audio\$file.wav")) + "'"
    }
    $template = [IO.File]::ReadAllText("$PSScriptRoot\src\index.html")
    $script = [IO.File]::ReadAllText("$PSScriptRoot\src\game.js").Replace([string][char]13, '').Replace('__SFX__', '[' + ($clips -join ', ') + ']')
    foreach ($name in 'materials','horizon','facades') {
        $script = $script.Replace('__'+$name+'__',[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PSScriptRoot/src/$name.png")))
    }
    $page = $template.Replace('__GAME_JS__', $script)
    [IO.File]::WriteAllText("$PSScriptRoot\dist\game.html",$page,$utf8)
    $tests = [IO.File]::ReadAllText("$PSScriptRoot\tests\check.js")
    $check = $page.Replace('<script>', '<script>onerror=(m,src,line)=>document.title=m+" "+line;</script><script>').Replace("requestAnimationFrame(loop)" + [char]10 + "</script>",$tests + '</script>')
    if (!$check.Contains('let which=Number')) { throw 'Test entry point missing' }
    [IO.File]::WriteAllText("$PSScriptRoot\dist\check.html",$check,$utf8)
    $compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    & $compiler /nologo /target:winexe /win32icon:src/scrap.ico /platform:x64 /out:dist/ScrapRush.exe /resource:dist/game.html,game /resource:audio/rivet.wav,s20 /resource:audio/tesla.wav,s21 /resource:audio/press.wav,s18 /resource:audio/sprint.wav,s19 /resource:audio/kiln.wav,s15 /resource:audio/razor.wav,s16 /resource:audio/orbit.wav,s17 /resource:audio/slag.wav,s12 /resource:audio/arc.wav,s13 /resource:audio/riot.wav,s14 /resource:audio/foundry.wav,s10 /resource:audio/redline.wav,s11 /resource:audio/steel0.wav,s1 /resource:audio/steel1.wav,s7 /resource:audio/steel2.wav,s8 /resource:audio/steel3.wav,s9 /resource:audio/field2.wav,s2 /resource:audio/field3.wav,s3 /resource:audio/mix4.wav,s4 /resource:audio/field5.wav,s5 /resource:audio/field6.wav,s6 /resource:controllerlib/SDL3.dll,sdl /resource:controllerlib/LICENSE.txt,sdlLicense native\MultiServer.cs native\MultiPad.cs native\SteelSense.cs native\Pad.cs native\MultiKick.cs native\SteelMixer.cs native\Playlist.cs
    if ($LASTEXITCODE) { throw 'Compilation failed' }
    Write-Output 'Built dist\ScrapRush.exe'
} finally { Pop-Location }


