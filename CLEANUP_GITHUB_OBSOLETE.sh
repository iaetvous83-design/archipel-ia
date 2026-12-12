#!/bin/bash
# Supprime les fragments/loaders obsolètes encore présents sur GitHub.
# Prérequis : gh auth login
set -euo pipefail
REPO="iaetvous83-design/archipel-ia"
BRANCH="main"

files=(
  js/app-c2.txt js/app-c3.txt js/app-c4.txt js/app-c5.txt
  js/app-chunk0.txt js/app-chunk1.txt js/app-chunk2.txt
  js/app-f00.txt js/app-f01.txt js/app-f02.txt js/app-f03.txt
  js/app-f04.txt js/app-f05.txt js/app-f06.txt js/app-f07.txt
  js/app-f08.txt js/app-f09.txt js/app-f10.txt js/app-f11.txt
  js/app-gz-a.txt js/app-gz-b.txt
  js/app-part0.js js/app-part1.js js/app-part2.js js/app-part3.js js/app-part00.js
  js/app.b64.txt js/app.b64.a.txt js/app.b64.b.txt
  js/app.b64.0.txt js/app.b64.0a.txt js/app.b64.0b.txt
  js/app.b64.1.txt js/app.b64.1a.txt js/app.b64.1b.txt
  js/app.b64.2.txt js/app.b64.2a.txt js/app.b64.2b.txt
  js/app.b64.3.txt js/app.b64.3a.txt js/app.b64.3b.txt
  js/app.b64.p00.txt js/app.b64.p01.txt js/app.b64.p02.txt js/app.b64.p03.txt
  js/app.b64.p04.txt js/app.b64.p05.txt js/app.b64.p06.txt js/app.b64.p07.txt
  js/app.b64.p08.txt js/app.b64.p09.txt js/app.b64.p10.txt js/app.b64.p11.txt
  js/app.b64.p12.txt js/app.b64.p13.txt js/app.b64.p14.txt js/app.b64.p15.txt
  js/firebase.b64.0.txt js/firebase.b64.0a.txt js/firebase.b64.0b.txt
  js/firebase.b64.1.txt js/firebase.b64.1a.txt js/firebase.b64.1b.txt
  js/firebase.b64.2.txt js/firebase.b64.2a.txt js/firebase.b64.2b.txt
  js/APP_JS_README.txt js/resume-fix.js
)

for f in "${files[@]}"; do
  echo "DELETE $f"
  sha=$(gh api "repos/$REPO/contents/$f?ref=$BRANCH" --jq .sha 2>/dev/null || true)
  if [ -z "$sha" ]; then echo "  skip (absent)"; continue; fi
  gh api -X DELETE "repos/$REPO/contents/$f" \
    -f message="chore: remove obsolete $f" \
    -f sha="$sha" \
    -f branch="$BRANCH" >/dev/null && echo "  ok" || echo "  fail"
done
echo "Done."
