set -eu
out="$1"
mkdir -p "$out"
cp index.html online.css "$out/"
./node_modules/.bin/esbuild client.mjs --bundle --target=es2022 --format=esm --minify --outfile="$out/client.js"
