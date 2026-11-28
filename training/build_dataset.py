"""Builds the fine-tuning dataset (chat JSONL for mlx-lm) from the site's own facts.

Reads ../dist/assistant/facts.json (run `bun run build` first) plus the hand-written files in data/.
Every example carries the same system prompt the live function sends, so the model learns to answer
from that fact sheet, in English or Indonesian, and to refuse what isn't in it.

Stops with an error when:
  - a topic has no questions or no Indonesian translation,
  - an English answer changed since it was translated (answers.id.json `source` is stale),
  - a translation lost a number, an email or a name the English answer has,
  - a skill in skills.json is `listed` but not in the facts, or `notListed` but in them,
  - an eval question leaked into the training data.
"""

import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FACTS = HERE.parent / "dist" / "assistant" / "facts.json"
OUT = HERE / "out" / "data"

# Names a translation must keep whenever the English answer has them.
KEEP = [
    "Romando Purba", "Universitas Terbuka", "DTD", "MyUT", "Universitas Cakrawala", "SMK Negeri 1 Raya",
    "Azure AI Fundamentals", "Go", "NestJS", "PostgreSQL", "Postgres", "Rust", "Redis", "TypeScript", "SQL",
    "Laravel", "SKIP LOCKED", "LISTEN/NOTIFY", "Actix Web", "Docker", "Linux", "CI/CD", "GitHub", "LinkedIn", "Medium",
]


def load(name: str):
    return json.loads((HERE / "data" / name).read_text(encoding="utf-8"))


def must_keep(text: str) -> list[str]:
    """Numbers, emails and names in `text` that a faithful translation has to repeat."""
    found = re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+|\d[\d.,]*K?\+?", text)
    found += [name for name in KEEP if re.search(rf"(?<!\w){re.escape(name)}(?!\w)", text)]
    return found


def main() -> int:
    if not FACTS.exists():
        print(f"Missing {FACTS}. Run `bun run build` in the site first.", file=sys.stderr)
        return 1
    facts = json.loads(FACTS.read_text(encoding="utf-8"))
    system: str = facts["system"]
    topics = {topic["id"]: topic for topic in facts["topics"]}
    questions = {k: v for k, v in load("questions.json").items() if k != "_"}
    translations = {k: v for k, v in load("answers.id.json").items() if k != "_"}
    specific = load("specific.json")["pairs"]
    refusals = {k: v for k, v in load("refusals.json").items() if k != "_"}
    skills = load("skills.json")
    eval_questions = {case["q"].strip().lower() for case in load("eval.json")["cases"]}

    errors: list[str] = []
    for tid, topic in topics.items():
        if tid not in questions:
            errors.append(f"{tid}: no questions in questions.json")
        tr = translations.get(tid)
        if not tr:
            errors.append(f"{tid}: no translation in answers.id.json")
        elif tr["source"] != topic["answer"]:
            errors.append(f"{tid}: the English answer changed; update `source` and `answer` in answers.id.json")
        else:
            lost = [t for t in must_keep(topic["answer"]) if t.lower() not in tr["answer"].lower()]
            if lost:
                errors.append(f"{tid}: translation is missing {lost}")
    for tid in list(questions) + list(translations):
        if tid not in topics:
            errors.append(f"{tid}: not a topic on the site any more; remove it from data/")
    on_site = lambda name: re.search(rf"(?<!\w){re.escape(name)}(?!\w)", system, re.IGNORECASE)
    errors += [f"skills.json: {t} is `listed` but not in the facts" for t in skills["listed"] if not on_site(t)]
    errors += [f"skills.json: {t} is `notListed` but the facts mention it" for t in skills["notListed"] if on_site(t)]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    examples: list[dict] = []

    def add(question: str, answer: str) -> None:
        if question.strip().lower() in eval_questions:
            errors.append(f"eval question in training data: {question!r}")
        examples.append(
            {"messages": [{"role": "system", "content": system}, {"role": "user", "content": question}, {"role": "assistant", "content": answer}]}
        )

    for tid, asked in questions.items():
        for q in asked["en"]:
            add(q, topics[tid]["answer"])
        for q in asked["id"]:
            add(q, translations[tid]["answer"])
    for pair in specific:
        for lang in ("en", "id"):
            for q in pair[lang]:
                add(q, pair["answer"][lang])
    for lang in ("en", "id"):
        for template in skills["questions"][lang]:
            for tech, answer in skills["listed"].items():
                add(template.format(t=tech), answer[lang])
            for tech in skills["notListed"]:
                add(template.format(t=tech), skills["notListedAnswer"][lang].format(t=tech))
    for refusal in refusals.values():
        for lang in ("en", "id"):
            for q in refusal[lang]:
                add(q, refusal["answer"][lang])
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    random.Random(0).shuffle(examples)
    n_valid = max(8, len(examples) // 10)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, rows in (("valid", examples[:n_valid]), ("train", examples[n_valid:])):
        with (OUT / f"{name}.jsonl").open("w", encoding="utf-8") as f:
            f.writelines(json.dumps(row, ensure_ascii=False) + "\n" for row in rows)
    print(f"{len(examples)} examples: {len(examples) - n_valid} train, {n_valid} valid → {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
