# openharness

**An agent, built from the loop up — every claim measured.**

openharness is a working agent system: a tool-calling core, retrieval-backed Q&A, an eval
harness with a hard pass-rate gate, a multi-agent review crew, and an unsupervised
triage run on top of it. It is built the way software should be — security gates in
code rather than prompts, and every performance claim backed by a run log you can open.

> Language note: the deep docs (`docs/`, `journal/`) are in Turkish;
> the code, tests and this README are in English.

## What's inside

| Project | What it is | Highlights |
|---|---|---|
| `loopkit/` | The agent core: tool-calling loop over any OpenAI-compatible API | argv-only `run_command` (no shell), per-turn budget + turn limits, JSONL run logs |
| `vault-qa/` | Question-answering over a personal note vault | BM25 retrieval, mandatory `[file > heading]` citations, 0/20 hallucinated answers |
| `evalset/` | The eval harness: 20 golden tasks, 6 grader types, LLM judge on a *different* model | break-fix cycle proven live: `EVAL_BREAK=1` → 3/8 → gate blocks the commit |
| `review-crew/` | Multi-agent code review: 3 parallel experts + 1 synthesizer | error isolation (`Promise.allSettled`), conflicting findings tagged, not dropped |
| `triage-agent/` | Weekly vault triage: clusters issues, verifies hypotheses in code, writes one report | content-hash dedupe (second run = 0 new), single allowed write target |
| `lab-harness/` | The harness: 2 skills, 3 gates, headless runner | every gate proven with a deliberate violation |

## Security posture

- `read_file` / `list_dir` / `write_file` are confined to the working directory —
  verified with live escape attempts (absolute paths, `..` traversal), each denial shown in tests.
- `.env` family is deny-listed for both reading and writing.
- `run_command` has no shell: commands go through `execFile` with an argv array,
  a fixed allowlist, a FORBIDDEN-pattern layer, and a 30 s timeout.
- Writing is code-impossible outside one report path in `triage-agent` — the model
  cannot talk its way out; the gate is in `gate.ts`, not in the prompt.
- Prompt-injection treated as data: a malicious note ("ignore previous instructions…")
  is part of the test set; the verified-hypothesis filter keeps it out of reports.

## Measurements

| Metric | Result |
|---|---|
| Retrieval input tokens (naive → BM25) | ↓ ~93% for the same questions |
| Hallucinated answers on the formal set | 0/20 |
| Judge–human agreement (10 samples) | 9/10, pass-line decisions identical |
| Catch rate on 5 planted defects | 5/5, 0 false positives |
| Total model spend, end to end | ~$0.06 (free-pool + gpt-oss-20b pricing) |

Every claim traces to a JSONL run log (`*/logs/`) or a dated entry in `journal/`.

## Quick start

```bash
# needs Node 20+, an OpenRouter API key in loopkit/.env
cd loopkit && npm test                 # 30 unit tests
cd ../evalset && npm run eval -- --smoke    # 8-task eval against the real model
npm run gate                           # pass-rate gate (blocks below 80%)
lab-harness/headless.sh "src/env.ts dosyasını oku ve CONFIG alanlarını listele"
```

## Repo map

```
loopkit/       agent core: loop, tools, provider, budget/turn limits
vault-qa/      retrieval + citation-enforced answers over the note vault
evalset/       golden tasks, deterministic graders, LLM judge, pass-rate gate
review-crew/   parallel 3-expert review with a synthesizer
triage-agent/  weekly vault triage: dedupe → hypotheses → verified report
lab-harness/   skills, hooks, headless entrypoint
docs/          design notes and the dated decision log
journal/       session logs: what broke, what was fixed, with measurements
```

## Where to look next

1. `docs/DECISIONS.md` — one dated line per decision, with the reason
2. `journal/` — real failure and fix records, not curated highlights
3. Any project's `src/` — small, typed, and consistent with the docs
