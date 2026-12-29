set -eu
out="$1"
mkdir -p "$out"
cp index.html online.css "$out/"
meta=$(mktemp)
trap 'rm -f "$meta"' EXIT
./node_modules/.bin/esbuild --metafile="$meta" client.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/client.js"
node software-notices.mjs "$meta" "$out/software-notices.txt"
