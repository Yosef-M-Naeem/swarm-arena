#!/usr/bin/env bash
# Puts the current plus/index.html into one Windows program: plus/app/dist/SwarmArena.exe
#   plus/app/build.sh [other-index.html]        VERSION=1.2.0.0 plus/app/build.sh
# Needs python3, curl, unzip and mingw-w64 (Ubuntu: apt-get install g++-mingw-w64-x86-64). Microsoft's WebView2 SDK
# (headers and its small static loader) is downloaded once from nuget.org, checked against the hash below, and kept in .cache/.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
html=$(realpath "${1:-$here/../index.html}")
VERSION=${VERSION:-1.0.0.0}
SDK=1.0.4443.33 SDK_SHA=a570cb0767db31c525040c4f889aa32cedbd71ff92d5fc2e0e98b85f9530d44b
T=x86_64-w64-mingw32
command -v $T-g++ >/dev/null || { echo "mingw-w64 is missing: apt-get install g++-mingw-w64-x86-64" >&2; exit 1; }
[[ $VERSION =~ ^[0-9]+(\.[0-9]+){3}$ ]] || { echo "VERSION must look like 1.0.0.0" >&2; exit 1; }
grep -q '</html>' "$html" || { echo "$html does not look like the finished game page" >&2; exit 1; }

sdk=$here/.cache/webview2-$SDK
if [ ! -f "$sdk/ok" ]; then
  mkdir -p "$sdk"
  curl -fsSL -o "$sdk/sdk.zip" "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$SDK/microsoft.web.webview2.$SDK.nupkg"
  echo "$SDK_SHA  $sdk/sdk.zip" | sha256sum -c --quiet
  unzip -qoj "$sdk/sdk.zip" build/native/include/WebView2.h build/native/x64/WebView2LoaderStatic.lib LICENSE.txt -d "$sdk"
  rm "$sdk/sdk.zip"; touch "$sdk/ok"
fi

tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp "$html" "$tmp/index.html"; cp "$here/../peerjs.min.js" "$here/app.manifest" "$here/app.rc" "$tmp/"
python3 "$here/icon.py" "$tmp/icon.ico"
(cd "$tmp" && $T-windres -DVER_NUM="${VERSION//./,}" -DVER_STR="\\\"$VERSION\\\"" app.rc app.res.o)
[ -f "$sdk/EventToken.h" ] || echo '#pragma once
struct EventRegistrationToken { __int64 value; };' > "$sdk/EventToken.h" # the one Windows SDK header mingw lacks
$T-gcc -c "$here/msvc_shim.S" -o "$tmp/shim.o"
$T-g++ -std=c++17 -Os -Wall -Wextra -Wno-unknown-pragmas -Wno-cast-function-type -Wno-missing-field-initializers -fno-exceptions -fno-rtti -ffunction-sections -isystem "$sdk" -c "$here/main.cpp" -o "$tmp/main.o"
$T-objcopy --wildcard --localize-symbol='IID_ICoreWebView2*' "$tmp/main.o" # the loader has its own copy of these constants
mkdir -p "$here/dist"
$T-g++ -municode -mwindows -static -s -Wl,--gc-sections,--no-insert-timestamp,--dynamicbase,--nxcompat,--high-entropy-va \
  "$tmp/main.o" "$tmp/shim.o" "$tmp/app.res.o" "$sdk/WebView2LoaderStatic.lib" -lole32 -lshell32 -lshlwapi -ldwmapi -lgdi32 -luser32 -ladvapi32 -lversion -luuid \
  -o "$tmp/SwarmArena.exe" 2> >(grep -v 'corrupt .drectve' >&2) # harmless note about linker options meant for Microsoft's linker

# The exe must contain exactly this page and may only need parts of Windows itself.
python3 - "$tmp/SwarmArena.exe" "$html" <<'P'
import sys
exe, page = (open(f, 'rb').read() for f in sys.argv[1:3])
assert exe.count(page) == 1, 'the game page is not inside the exe'
P
bad=$($T-objdump -p "$tmp/SwarmArena.exe" | sed -n 's/.*DLL Name: //p' | grep -viE '^(kernel32|user32|gdi32|shell32|shlwapi|ole32|advapi32|dwmapi|version|msvcrt|api-ms-win-crt-[a-z0-9-]+|ucrtbase)\.dll$' || true)
[ -z "$bad" ] || { echo "Unexpected DLLs needed: $bad" >&2; exit 1; }
mv -f "$tmp/SwarmArena.exe" "$here/dist/SwarmArena.exe"
echo "$here/dist/SwarmArena.exe  $(stat -c %s "$here/dist/SwarmArena.exe") bytes, version $VERSION"
