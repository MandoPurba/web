# RP-01: the site assistant's model

Qwen2.5 0.5B Instruct, LoRA fine-tuned on this site's own facts, served for free from a Hugging Face
Space and called through the site's `/api/assistant` endpoint (not built yet on Cloudflare, see step 4).

```
src/data/*  ──bun run build──▶  dist/assistant/facts.json  (system prompt + fact sheet + topics)
                                   │                    │
             build_dataset.py ◀────┘                    └────▶ /api/assistant (system prompt at runtime)
                   │
        mlx_lm.lora (M-series Mac) ──▶ eval.py ──▶ fuse ──▶ GGUF ──▶ HF model repo ──▶ HF Space (llama.cpp)
```

The model only ever answers with the fact sheet in its prompt; fine-tuning teaches it to stay inside
it, answer in English or Indonesian, and refuse (or point to email) instead of guessing.

## Retrain (after site content changes)

### On Colab (free T4 GPU)

```sh
bash training/pack_colab.sh     # builds the site, checks the dataset, writes out/colab-bundle.zip
```

Open `training/colab.ipynb` in Colab (File → Upload notebook), set **Runtime → T4 GPU**, run all, and
upload the zip when asked. It evaluates the base model, trains, evaluates again, writes the GGUF and
uploads it to `<user>/rp-01-gguf` on Hugging Face. Results land in Google Drive `MyDrive/rp-01`.

### On an Apple Silicon Mac (mlx-lm)

Requires [uv](https://docs.astral.sh/uv/) (16 GB is enough with the settings in `lora.yaml`).

```sh
cd training
(cd .. && bun run build)                       # refresh dist/assistant/facts.json
uv run python build_dataset.py                 # fails if a translation in data/answers.id.json is stale
uv run mlx_lm.lora --config lora.yaml          # ~LoRA adapter in out/adapters
uv run python eval.py --adapter out/adapters   # held-out questions; must all pass
uv run mlx_lm.fuse --model Qwen/Qwen2.5-0.5B-Instruct --adapter-path out/adapters --save-path out/fused
```

When a fact's English answer changes, `build_dataset.py` stops and names the topic: update its
`source` and `answer` in `data/answers.id.json`, then run it again.

### GGUF (what llama.cpp serves)

```sh
git clone --depth 1 https://github.com/ggml-org/llama.cpp .cache/llama.cpp
uv run --with-requirements .cache/llama.cpp/requirements/requirements-convert_hf_to_gguf.txt \
  python .cache/llama.cpp/convert_hf_to_gguf.py out/fused --outtype q8_0 --outfile out/rp-01-q8_0.gguf
```

## Deploy (one time)

1. Hugging Face: create a token with write access, then `uvx hf auth login`.
2. Model repo: `uvx hf upload <user>/rp-01-gguf out/rp-01-q8_0.gguf rp-01-q8_0.gguf`
   (re-run after every retrain; the Space picks it up on restart).
3. Space: create a **Docker** Space (CPU Basic, free) named `rp-01`, and push `space/Dockerfile` and
   `space/README.md` to it. In its settings add
   - variables `LLAMA_ARG_HF_REPO=<user>/rp-01-gguf`, `LLAMA_ARG_HF_FILE=rp-01-q8_0.gguf`
   - secret `LLAMA_API_KEY=<long random string>`
4. Hosting environment variables. The site is a Cloudflare Worker that serves static files only, so
   `/api/assistant` must be added to that Worker first (the old Netlify version is in git history:
   `git show a598085:netlify/functions/assistant.mts`); then set these on it (`ASSISTANT_*` as Worker secrets, `PUBLIC_ASSISTANT_AI` as a build variable):
   - `ASSISTANT_URL=https://<user>-rp-01.hf.space`
   - `ASSISTANT_API_KEY=<the same random string>`
   - `PUBLIC_ASSISTANT_AI=on` (build-time: turns the model on in the console; off = scripted only)
   then redeploy.

Free Spaces sleep after 48 h without visits. Opening the console pings the Space to wake it; until it
is up (roughly a minute), questions get the scripted answers.
