# Skill Authoring Guide

## 1. Directory Structure
Every skill must be a standalone directory within `skills/`:
```
skills/<skill-name>/
├── SKILL.md
├── references/
│   ├── approval-levels.md     (vendored from _shared)
│   ├── context-contract.md    (vendored from _shared)
│   ├── output-contract.md     (vendored from _shared)
│   ├── untrusted-content.md   (vendored from _shared)
│   └── <topic-specific>.md
└── evals/
    └── evals.json
```

## 2. Frontmatter Constraints
- Only allowed top-level keys: `name`, `description`, `license`, `allowed-tools`, `metadata`, `compatibility`.
- Required `metadata` keys:
  - `category`: single word (e.g., `dev`, `core`, `build`, `verify`, `app`, `meta`).
  - `priority`: `P0`, `P1`, `P2`, or `P3`.
  - `layer`: `orchestrate`, `understand`, `build`, `verify`, `document`, `gate`, `deliver`, or `meta`.
  - `version`: SemVer string (e.g., `0.1.0`).
  - `reads_from`: comma-separated upstream skill names, or `none`.
  - `risk_max`: `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`.

## 3. Pushy Descriptions
Model undertriggering is the primary failure mode. The description must:
- Clearly define what capability the skill delivers.
- Explicitly state trigger conditions and edge cases: "Trigger whenever [doing X], even if [skill name] is not explicitly named."
- Strictly avoid angle brackets `<` and `>` (use plain text or parentheses).
- Aim for <= 450 characters (hard cap 1024).

## 4. Body Length & Modularity
- `SKILL.md` body must be strictly under 500 lines.
- Deep procedural nuances, API specs, and cheat sheets belong in `references/`.
- Every reference path enclosed in backticks (e.g. `` `references/topic.md` ``) must exist on disk.
