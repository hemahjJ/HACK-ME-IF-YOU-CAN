# Evals Authoring Guide

## 1. Schema
Every skill must contain an `evals/evals.json` file structured as follows:
```json
{
  "skill_name": "<skill-name>",
  "evals": [
    {
      "id": 1,
      "prompt": "<Realistic user request>",
      "expected_output": "<Detailed summary of expected results>",
      "files": [],
      "expectations": [
        "<Verifiable condition 1>",
        "<Verifiable condition 2>"
      ]
    }
  ]
}
```

## 2. Good Expectations
- **Observable and specific**: Check that specific files, configurations, exit codes, or patterns are generated.
- **Fail-safe**: Include negative assertions where appropriate (e.g., "Does not expose secret tokens in logs").
- **Independent**: Each eval should test a distinct scenario (e.g., greenfield creation vs existing modification).
