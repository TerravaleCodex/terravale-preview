set -eu
node sheet-tools.test.mjs
node workshop.test.mjs
out="$1"
mkdir -p "$out"
cp callback.js header.css online.css "$out/"
cat room.css >> "$out/online.css"
meta=$(mktemp)
trap 'rm -f "$meta"' EXIT
./node_modules/.bin/esbuild --metafile="$meta" network.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/network.js"
node software-notices.mjs "$meta" "$out/software-notices.txt"
./node_modules/.bin/esbuild client.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/client.js"
node reference.cjs "$out"
node --input-type=module --check < "$out/reference.js"
python3 install.py "$out"
# Exercise the real character and Session Room components in an isolated fixture.
if command -v google-chrome >/dev/null; then
  qa=$(mktemp -d)
  trap 'rm -f "$meta"; rm -rf "$qa"' EXIT
  ./node_modules/.bin/esbuild room.browser.mjs --alias:reference-fixture="$(realpath "$out/reference.js")" --bundle --target=es2022 --outfile="$qa/test.js"
  {
    echo '<!doctype html><meta charset="utf-8"><style>'
    cat "$out/online.css"
    echo '</style><body><div id="host"></div><script src="test.js"></script></body>'
  } > "$qa/test.html"
  timeout 35 google-chrome --headless --disable-gpu --disable-background-networking --user-data-dir="$qa/profile" --window-size=1440,900 --virtual-time-budget=4000 --dump-dom "file://$qa/test.html" > "$qa/result"
  grep -q 'ROOM_BROWSER_PASS' "$qa/result" || { tail -c 700 "$qa/result"; exit 1; }
  echo 'PASS: Chrome campaign casting settings, Forge, dashboard, Codex, Session Room, character access and sheet controls'
fi
