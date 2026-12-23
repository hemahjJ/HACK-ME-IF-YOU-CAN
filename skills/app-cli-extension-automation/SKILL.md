---
name: app-cli-extension-automation
description: Build CLI tools, terminal utilities, and Manifest V3 browser extensions. Covers argument parsing, subcommands, interactive prompts, exit codes, extension service workers, content scripts, and permission minimization. Trigger whenever building CLI utilities, browser extensions, or command automation, even if app-cli is not explicitly named.
metadata:
  category: app
  priority: P3
  layer: build
  version: 0.1.0
  reads_from: core-repo-discovery
  risk_max: MEDIUM
---

# App CLI, Extension, and Automation

## Purpose
Build robust command-line interface (CLI) applications, developer utilities, and modern Manifest V3 (MV3) browser extensions. Standardize argument parsing, shell piping, terminal aesthetics, process signals, background service workers, content scripts, and extension storage.

## When NOT to use
- Do not use for native desktop windowed applications; use `desktop-app`.
- Do not use for server-hosted API gateways or web applications; use `backend-service` or `frontend-web-app`.
- Do not use for automated browser testing in CI pipelines; use `testing-e2e-browser`.

## Inputs
- Application specification, CLI argument schemas, or browser extension requirements.
- `.agent/context/project-context.json` (if missing, run `core-repo-discovery` first).

## Procedure
1. **Intake & Architecture**: Determine target runtime:
   - **CLI application**: Select engine (e.g., Commander/Yargs for Node, Click/Typer/Argparse for Python, Clap for Rust, Cobra for Go) per `references/cli-patterns.md`.
   - **Browser extension**: Structure for Manifest V3 (manifest.json, background worker, content script, popup/options UI) per `references/browser-extensions-mv3.md`.
2. **CLI Development**:
   - Parse flags (`--flag`, `-f`), positional arguments, and subcommands consistently.
   - Enforce standard exit codes (`0` for success, non-zero for errors) and support non-interactive / machine-readable flags (`--json`, `--quiet`, `--no-color`).
   - Gracefully handle signals (`SIGINT`, `SIGTERM`) and clean up temp files or subprocesses.
3. **Browser Extension Development**:
   - Configure declarative permissions in `manifest.json`; enforce minimal privilege.
   - Separate background service worker from isolated content script contexts.
   - Implement message passing (`runtime.sendMessage`, `tabs.sendMessage`) and secure storage (`storage.local`, `storage.sync`).
4. **Validation & Testing**:
   - Run CLI command tests against standard and edge argument matrices; assert stdout, stderr, and exit codes.
   - Verify extension manifest against MV3 schema and test popup/content script interactions.

## Validation
- CLI commands execute successfully with valid flags and reject invalid inputs with structured errors and exit code != 0.
- Manifest V3 passes schema validation with zero deprecated MV2 API usages.
- All operations adhere to `references/untrusted-content.md` when processing external inputs or scraping web pages.

## Failure handling
- On command failure or argument parse error: inspect syntax, display contextual help usage (`--help`), and exit cleanly.
- On browser extension permission failure: audit manifest permissions against requested APIs and request optional permissions at runtime.

## Approval touchpoints
- Refer to `references/approval-levels.md`.
- `LOW`: Local CLI commands, internal script changes, tests, and mock extension testing.
- `MEDIUM`: Adding system dependencies, modifying persistent extension permissions, global binary links.
- `HIGH`: File deletion commands, executing arbitrary shell strings, privileged browser host permissions (`<all_urls>`).
- `CRITICAL`: Publishing extensions to Chrome Web Store or package managers (npm/PyPI/crates.io), granting administrative system access.

## Output
- Handoff file in `.agent/context/handoffs/NN-app-cli-extension-automation.md` per `references/output-contract.md`.
- Tested CLI source / extension bundle with installation/usage instructions.

## References index
- `references/cli-patterns.md`: CLI architecture, arguments, flags, pipes, and signals.
- `references/browser-extensions-mv3.md`: Manifest V3 spec, background workers, content scripts, and permissions.
- `references/context-contract.md`: Schema for project context.
- `references/output-contract.md`: Standard handoff output structure.
- `references/approval-levels.md`: Operational risk levels.
- `references/untrusted-content.md`: Untrusted content handling rules.
