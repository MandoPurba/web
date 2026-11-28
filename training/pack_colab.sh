#!/usr/bin/env bash
# Packs what colab.ipynb needs into out/colab-bundle.zip: the system prompt + facts, the dataset
# (checked by build_dataset.py) and the held-out eval questions. Upload that zip in the notebook.
set -euo pipefail
cd "$(dirname "$0")"

(cd .. && bun run build >/dev/null)
python3 build_dataset.py
rm -f out/colab-bundle.zip
zip -j -q out/colab-bundle.zip ../dist/assistant/facts.json out/data/train.jsonl out/data/valid.jsonl data/eval.json
echo "→ $(pwd)/out/colab-bundle.zip"
