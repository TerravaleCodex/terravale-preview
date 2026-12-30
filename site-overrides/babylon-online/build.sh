set -eu
node sheet-tools.test.mjs
out="$1"
mkdir -p "$out"
cp callback.js header.css online.css "$out/"
meta=$(mktemp)
trap 'rm -f "$meta"' EXIT
./node_modules/.bin/esbuild --metafile="$meta" network.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/network.js"
node software-notices.mjs "$meta" "$out/software-notices.txt"
./node_modules/.bin/esbuild client.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/client.js"
python3 install.py "$out"
