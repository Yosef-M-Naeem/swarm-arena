# try.ps1 SwarmArena.exe : starts the program on this Windows, plays a few seconds, takes pictures into out/
param([string]$exe)
$ErrorActionPreference = 'Continue'; New-Item -ItemType Directory -Force out | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function shot($n) { try { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD/out/$n.png"); if ($env:PICLOG) { $s = New-Object Drawing.Bitmap $i, 640, 480; $m = New-Object IO.MemoryStream; $s.Save($m, [Drawing.Imaging.ImageFormat]::Jpeg); "PIC $n " + [Convert]::ToBase64String($m.ToArray()) }; "shot $n $($b.Width)x$($b.Height)" } catch { "no picture: $_" } }
"window: sha256 " + (Get-FileHash $exe).Hash.ToLower()
"WebView2: " + (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9333 --remote-allow-origins=*'
$env:SWARM_TEST = '1'
$p = Start-Process -FilePath $exe -PassThru
$url = $null
foreach ($k in 1..20) { Start-Sleep 1; $p.Refresh(); if ($p.HasExited) { "EXITED after $k s, code 0x{0:X8}" -f $p.ExitCode; break }
  if ($k -eq 3) { shot 'start' }
  try { $t = Invoke-RestMethod http://127.0.0.1:9333/json -TimeoutSec 1; $url = ($t | Where-Object type -eq page | Select-Object -First 1); if ($url.title) { "page after $k s: $($url.title) $($url.url)"; break } } catch {} }
$p.Refresh(); "window: '$($p.MainWindowTitle)' handle $($p.MainWindowHandle) responding $($p.Responding)"
if ($url) { node plus/app/try.mjs $url.webSocketDebuggerUrl }
elseif (!$p.HasExited) { "window: no remote control in this WebView2 version, pressing Enter instead"; $w = New-Object -ComObject WScript.Shell; foreach ($k in 1..2) { $w.AppActivate($p.Id) | Out-Null; Start-Sleep 1; $w.SendKeys('{ENTER}'); Start-Sleep 5 } }
shot 'end'
Get-CimInstance Win32_Process -Filter "name='msedgewebview2.exe'" | ForEach-Object { 'proc ' + $_.CommandLine.Substring(0, [Math]::Min(900, $_.CommandLine.Length)) } | Select-Object -First 2
Get-Content -Encoding Unicode "$env:LOCALAPPDATA/SwarmArena/crash.txt" -ErrorAction SilentlyContinue
Get-WinEvent -FilterHashtable @{LogName='Application'; Level=1,2; StartTime=(Get-Date).AddMinutes(-3)} -ErrorAction SilentlyContinue | Where-Object Message -match 'Swarm|webview' | Select-Object -First 4 | Format-List TimeCreated, ProviderName, Message
if (!$p.HasExited) { $p.CloseMainWindow() | Out-Null; if ($p.WaitForExit(8000)) { "closed cleanly, code $($p.ExitCode)" } else { "DID NOT CLOSE" } } else { exit 1 }
if (!$url -and !$p.HasExited) { exit 1 }
