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
CC=$T-gcc CXX=$T-g++; command -v $CXX-posix >/dev/null && CC=$CC-posix CXX=$CXX-posix # Ubuntu has two flavours; always the same one
command -v $CXX >/dev/null || { echo "mingw-w64 is missing: apt-get install g++-mingw-w64-x86-64" >&2; exit 1; }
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
cp "$here/icon.ico" "$tmp/" # made once with icon.py: other zlib versions pack it differently, and every build should be the same
(cd "$tmp" && $T-windres -DVER_NUM="${VERSION//./,}" -DVER_STR="\\\"$VERSION\\\"" app.rc app.res.o)
[ -f "$sdk/EventToken.h" ] || echo '#pragma once
struct EventRegistrationToken { __int64 value; };' > "$sdk/EventToken.h" # the one Windows SDK header mingw lacks
$CC -c "$here/msvc_shim.S" -o "$tmp/shim.o"
$CXX -std=c++17 -Os -Wall -Wextra -Wno-unknown-pragmas -Wno-cast-function-type -Wno-missing-field-initializers -Wno-array-bounds -fno-exceptions -fno-rtti -ffunction-sections -isystem "$sdk" -c "$here/main.cpp" -o "$tmp/main.o"
$T-objcopy --wildcard --localize-symbol='IID_ICoreWebView2*' "$tmp/main.o" # the loader has its own copy of these constants
mkdir -p "$here/dist"
$CXX -municode -mwindows -static -s -Wl,--gc-sections,--no-insert-timestamp,--dynamicbase,--nxcompat,--high-entropy-va \
  "$tmp/main.o" "$tmp/shim.o" "$tmp/app.res.o" "$sdk/WebView2LoaderStatic.lib" -lole32 -lshell32 -lshlwapi -ldwmapi -lgdi32 -luser32 -ladvapi32 -lversion -luuid \
  -o "$tmp/SwarmArena.exe" 2> >(grep -v 'corrupt .drectve' >&2) # harmless note about linker options meant for Microsoft's linker

# mingw's linker marks the thread-local offsets inside Microsoft's loader as 32-bit addresses. Windows loads the program at a random
# address, "corrects" them, and the program crashes at once (Wine always uses the preferred address, so it hides this).
# A 64-bit program only has 64-bit addresses to correct (type 10), so every type 3 mark is wrong: blank it (type 0) and renew the checksum.
python3 - "$tmp/SwarmArena.exe" <<'P'
import struct, sys
b = bytearray(open(sys.argv[1], 'rb').read()); u16 = lambda o: struct.unpack_from('<H', b, o)[0]; u32 = lambda o: struct.unpack_from('<I', b, o)[0]
pe = u32(60); opt = pe + 24; assert u16(opt) == 0x20b
rva, size = u32(opt + 112 + 5 * 8), u32(opt + 116 + 5 * 8); sec = opt + u16(pe + 20)
at = next(rva - u32(s + 12) + u32(s + 20) for s in (sec + 40 * i for i in range(u16(pe + 6))) if u32(s + 12) <= rva < u32(s + 12) + u32(s + 16))
end, fixed = at + size, 0
while at < end:
    n = u32(at + 4)
    for o in range(at + 8, at + n, 2):
        kind = u16(o) >> 12; assert kind in (0, 3, 10), f'unexpected relocation {kind}'
        if kind == 3: struct.pack_into('<H', b, o, 0); fixed += 1
    at += n
struct.pack_into('<I', b, opt + 64, 0); c = 0
for i in range(0, len(b) + 3 & ~3, 4): c += int.from_bytes(b[i:i + 4], 'little'); c = (c & 0xffffffff) + (c >> 32)
c = (c & 0xffff) + (c >> 16); c = (c + (c >> 16)) & 0xffff; struct.pack_into('<I', b, opt + 64, c + len(b))
open(sys.argv[1], 'wb').write(b); print('wrong address marks removed:', fixed)
P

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
