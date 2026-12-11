#!/bin/bash
# Pousse Archipel (démo ESSAI limitée au contenu) vers GitHub
# Prérequis : installer gh puis `gh auth login`
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
APP="$ROOT/archipel-ia-app"
REPO="iaetvous83-design/archipel-ia"

if ! command -v gh >/dev/null 2>&1; then
  echo "Installez GitHub CLI : https://cli.github.com/ puis : gh auth login"
  exit 1
fi

cd "$APP"
python3 << 'PY'
import gzip, base64, pathlib

def chunk(src, prefix, n):
    raw = pathlib.Path(src).read_bytes()
    b64 = base64.b64encode(gzip.compress(raw, compresslevel=9)).decode()
    size = (len(b64) + n - 1) // n
    for i in range(n):
        pathlib.Path(f"js/{prefix}.b64.p{i:02d}.txt" if prefix=="app" else f"js/{prefix}.b64.{i}.txt").write_text(
            b64[i*size:(i+1)*size]
        )
    print(prefix, "chunks", n, "b64", len(b64))

chunk("js/app.js", "app", 16)
chunk("js/firebase.js", "firebase", 3)
# also keep non-padded firebase names
raw = pathlib.Path("js/firebase.js").read_bytes()
b64 = base64.b64encode(gzip.compress(raw, compresslevel=9)).decode()
size = (len(b64) + 2) // 3
for i in range(3):
    pathlib.Path(f"js/firebase.b64.{i}.txt").write_text(b64[i*size:(i+1)*size])
print("done")
PY

WORKDIR=$(mktemp -d)
trap 'rm -rf "$WORKDIR"' EXIT
gh repo clone "$REPO" "$WORKDIR/repo" -- --depth 1
cd "$WORKDIR/repo"

mkdir -p js firebase
cp -f "$APP"/js/firebase.js "$APP"/js/firebase-boot.js "$APP"/js/firebase.b64.*.txt js/
cp -f "$APP"/js/app.js "$APP"/js/app-boot.js "$APP"/js/app.b64.p*.txt js/
cp -f "$APP"/index.html .
cp -f "$APP"/firebase/firestore.rules firebase/

git add -A
git status --short
git commit -m "feat(demo): ESSAI = 4 questions découverte + île Comprendre (pas de limite temps)

- Formateurs Auth email/mdp + création sessions
- Contact formateur + mention RGPD côté apprenant
- Boot gzip 16 fragments app + 3 firebase
- Règles Firestore trainers/sessions/participants" || true
git push origin HEAD
echo "OK → https://github.com/${REPO}"
