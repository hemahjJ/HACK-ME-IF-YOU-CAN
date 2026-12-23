# CLI Design and Implementation Patterns

## 1. Principles of Great CLIs
- **Predictable syntax**: Follow standard POSIX-style flags (`-s`, `--long-flag`, `--key=value`).
- **Helpful defaults**: Running without args or with `--help` prints formatted command overview and examples.
- **Machine-readability**: Provide a `--json` or `--format=json` flag so tools can consume output without regex parsing.
- **Color hygiene**: Respect `NO_COLOR` and `TERM=dumb`. Disable ANSI escape codes when stdout is redirected or piped (`process.stdout.isTTY == false`).
- **Exit codes**:
  - `0`: Success.
  - `1`: General runtime error.
  - `2`: Misuse of shell built-in or invalid CLI arguments/syntax.
  - `130`: Script terminated by Ctrl-C (`SIGINT`).

## 2. Common Frameworks
- **Node.js**: `commander`, `yargs`, `cac`, or `clipanion`.
- **Python**: `click`, `typer` (type hints + pydantic), or `argparse` (zero-dependency).
- **Go**: `cobra`, `urfave/cli`.
- **Rust**: `clap` with derive macro.

## 3. Signal Handling and Cleanup
Always intercept interrupt signals to clean up background processes or temporary files:
```javascript
process.on('SIGINT', () => {
  cleanup();
  process.exit(130);
});
```

## 4. Input and Output Streaming
Support standard UNIX piping:
- Accept input from stdin when file arguments are omitted or specified as `-`.
- Write human-facing progress messages to `stderr` and data output to `stdout`.
