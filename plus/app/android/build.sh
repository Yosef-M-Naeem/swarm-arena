#!/usr/bin/env bash
# Puts the current plus/index.html into one Android app: plus/app/dist/SwarmArena.apk
#   VERSION=1.5.0 CODE=10500 KEY=/path/to/key.p12 KEYPASS=... plus/app/android/build.sh
# Without KEY a throwaway key is made (good for a test, but an app signed with another key cannot update the one people have).
# Needs a JDK, python3, unzip and curl. Google's build tools are downloaded once, checked against the hashes below and kept in ../.cache.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); app=$here/..; VERSION=${VERSION:-1.0.0} CODE=${CODE:-1}
sdk=$app/.cache/android-36; mkdir -p "$sdk"
get(){ [ -d "$sdk/$3" ] && return; curl -fsSL -o "$sdk/$1" "https://dl.google.com/android/repository/$1"; echo "$2  $sdk/$1" | sha1sum -c --quiet; mkdir "$sdk/$3"; unzip -qo "$sdk/$1" -d "$sdk/$3"; }
get build-tools_r36_linux.zip b0b6376977657e8ad9b969bacf4093601da2c6fb bt; get platform-36_r02.zip 2c1a80dd4d9f7d0e6dd336ec603d9b5c55a6f576 pf
bt=$(echo "$sdk"/bt/*) jar=$(echo "$sdk"/pf/*)/android.jar
t=$(mktemp -d)
mkdir -p "$t/assets" "$t/cls" "$app/dist"; cp "$app/../index.html" "$app/../peerjs.min.js" "$t/assets/"
grep -q '</html>' "$t/assets/index.html"
# a test build starts with the simplest graphics: emulated phones have no graphics card
[ -z "${DEBUG:-}" ] || python3 - "$t/assets/index.html" <<'E'
import sys
p=sys.argv[1];s=open(p).read();i=s.index('<script');open(p,'w').write(s[:i]+"<script>localStorage.swarmVfx??=JSON.stringify({cam:'fixed',quality:'low',preset:'low'});localStorage.swarmTutor??=JSON.stringify({done:[],seen:1})</script>"+s[i:])
E
"$bt/aapt2" compile --dir "$here/res" -o "$t/res.zip"
"$bt/aapt2" link ${DEBUG:+--debug-mode} -I "$jar" --manifest "$here/AndroidManifest.xml" --version-name "$VERSION" --version-code "$CODE" -A "$t/assets" -o "$t/a.apk" "$t/res.zip"
javac -nowarn --release 11 -cp "$jar" -d "$t/cls" "$here"/src/*.java
"$bt/d8" --release --min-api 24 --lib "$jar" --output "$t" $(find "$t/cls" -name '*.class')
(cd "$t" && python3 -c "import zipfile;z=zipfile.ZipFile('a.apk','a',zipfile.ZIP_DEFLATED);z.write('classes.dex')")
"$bt/zipalign" -f -p 4 "$t/a.apk" "$t/b.apk"
if [ -z "${KEY:-}" ]; then KEY=$t/k.p12 KEYPASS=throwaway; keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -storepass "$KEYPASS" -alias swarm -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Swarm Arena"; fi
export KEYPASS; "$bt/apksigner" sign --ks "$KEY" --ks-pass env:KEYPASS --v4-signing-enabled false --out "$app/dist/SwarmArena.apk" "$t/b.apk"
"$bt/apksigner" verify --min-sdk-version 24 "$app/dist/SwarmArena.apk"; ls -l "$app/dist/SwarmArena.apk"
