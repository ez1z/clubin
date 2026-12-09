#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

rm -rf build
mkdir -p build dist

echo "Compiling Java sources..."
find src -name '*.java' -print0 | xargs -0 javac -encoding UTF-8 -d build

echo "Packaging dist/clubhub.jar..."
jar cfe dist/clubhub.jar app.ClubHubApp -C build .

echo "Build complete: dist/clubhub.jar"
echo "Run with: java -jar dist/clubhub.jar"
