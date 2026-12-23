---
name: meta-skill-maintenance
description: Audit, maintain, evaluate, and scaffold skills within the Antigravity skill ecosystem. Enforces schema standards, YAML frontmatter, pushy descriptions, line limits, and reference integrity. Trigger whenever auditing skill definitions, adding new skills, validating evals, or updating shared contracts, even if meta-skill is not explicitly named.
metadata:
  category: meta
  priority: P3
  layer: meta
  version: 0.1.0
  reads_from: none
  risk_max: MEDIUM
---

# Meta Skill Maintenance

## Purpose
Manage, audit, validate, and evolve the Antigravity Skill Ecosystem. Ensure that all skills adhere to framework standards (strict frontmatter properties, pushy trigger descriptions, sub-500 line counts, acyclic dependency graphs, verifiable evals, and vendored contract synchronization).

## When NOT to use
- Do not use for writing regular end-user application code; use `core-implementation`.
- Do not use for standard application code review; use `quality-code-review`.
- Do not use for product-level quality gating of user applications; use `quality-release-gate`.

## Inputs
- Skill definitions under `skills/<skill-name>/` or `.agent/skills/<skill-name>/`.
- Shared contracts under `_shared/` and ecosystem tooling scripts in `tools/`.

## Procedure
1. **Intake & Scope**:
   - Determine whether the task is auditing existing skills, creating a new skill, updating shared contracts, or running ecosystem checks.
2. **Skill Scaffolding & Modification**:
   - Verify frontmatter schema compliance per `references/skill-authoring-guide.md`. Only allowed keys: `name`, `description`, `license`, `allowed-tools`, `metadata`, `compatibility`.
   - Ensure `description` is pushy, contains both capability and trigger conditions, avoids angle brackets, and stays within the recommended length (<= 450 chars).
   - Ensure the body contains standard sections (Purpose, When NOT to use, Inputs, Procedure, Validation, Failure handling, Approval touchpoints, Output, References index) and remains under 500 lines.
3. **Evals Authoring**:
   - Define test cases in `evals/evals.json` using the `expectations` schema per `references/evals-guide.md`.
4. **Contract Synchronization**:
   - Run `python tools/sync_shared.py` whenever files in `_shared/` are modified or a new skill directory is initialized.
5. **Linting & Validation**:
   - Run `python tools/lint_ecosystem.py` to ensure all skills pass schema checks, line count limits, path resolution, and acyclic dependency checks.
   - Run `python tools/build_catalog.py` to keep `CATALOG.md` synchronized with the inventory.

## Validation
- `python tools/lint_ecosystem.py` exits with code 0 and reports 0 errors and 0 warnings across all registered skills.
- All references in `references/` resolve to real files on disk.
- Dependency graph in `metadata.reads_from` contains no circular loops.

## Failure handling
- If linting fails: inspect output error line, locate the offending skill and file, correct YAML syntax, description length, or missing references, and rerun the linter.

## Approval touchpoints
- Refer to `references/approval-levels.md`.
- `LOW`: Local skill inspections, running linters and catalog builders.
- `MEDIUM`: Adding a new skill directory, updating existing SKILL.md files, regenerating CATALOG.md.
- `HIGH`: Modifying core orchestrator (`dev-orchestrator`), breaking contract changes in `_shared/`.
- `CRITICAL`: Deleting existing skills or changing root security invariants.

## Output
- Handoff file in `.agent/context/handoffs/NN-meta-skill-maintenance.md` per `references/output-contract.md`.
- Compliant skill directories, updated `CATALOG.md`, and clean linter reports.

## References index
- `references/skill-authoring-guide.md`: Architectural rules, frontmatter schema, and guidelines for authoring skills.
- `references/evals-guide.md`: Structure of evals/evals.json and expectations assertions.
- `references/context-contract.md`: Schema for project context.
- `references/output-contract.md`: Standard handoff output structure.
- `references/approval-levels.md`: Operational risk levels.
- `references/untrusted-content.md`: Untrusted content handling rules.
