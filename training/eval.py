"""Asks the model the held-out questions in data/eval.json and checks each answer.

  uv run python eval.py                          # base model, no fine-tuning (for comparison)
  uv run python eval.py --adapter out/adapters   # base + LoRA adapter
  uv run python eval.py --model out/fused        # fused model

Same system prompt and settings as production (temperature 0.2 → here greedy, for repeatable runs).
Exits 1 when any case fails, so a worse model can't slip through.
"""

import argparse
import json
import sys
from pathlib import Path

from mlx_lm import generate, load

HERE = Path(__file__).resolve().parent
BASE = "Qwen/Qwen2.5-0.5B-Instruct"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default=BASE)
    parser.add_argument("--adapter", default=None)
    args = parser.parse_args()

    system = json.loads((HERE.parent / "dist" / "assistant" / "facts.json").read_text(encoding="utf-8"))["system"]
    cases = json.loads((HERE / "data" / "eval.json").read_text(encoding="utf-8"))["cases"]
    model, tokenizer = load(args.model, adapter_path=args.adapter)

    failed = 0
    for case in cases:
        messages = [{"role": "system", "content": system}, {"role": "user", "content": case["q"]}]
        prompt = tokenizer.apply_chat_template(messages, add_generation_prompt=True, tokenize=False)
        answer = generate(model, tokenizer, prompt=prompt, max_tokens=220).strip()
        low = answer.lower()
        ok = any(w.lower() in low for w in case.get("any", [])) and not any(w.lower() in low for w in case.get("none", []))
        failed += not ok
        print(f"{'PASS' if ok else 'FAIL'}  {case['q']}\n      → {answer}\n")
    print(f"{len(cases) - failed}/{len(cases)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
