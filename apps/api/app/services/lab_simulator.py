"""Stage A deterministic simulated lab adapter.

CRITICAL SECURITY RULE: Never invoke subprocess, os.system, eval, or host shells.
All outputs are precomputed/synthetic responses scoped to the room's simulated scenario.
"""

from typing import Tuple

_SYNTHETIC_AUTH_LOGS = [
    "2026-12-09T03:13:58Z sshd[2101] LOGIN_FAILED user=admin ip=198.51.100.44",
    "2026-12-09T03:14:02Z sshd[2102] LOGIN_FAILED user=root ip=198.51.100.44",
    "2026-12-09T03:14:06Z sshd[2103] LOGIN_FAILED user=svc_backup ip=198.51.100.44",
    "2026-12-09T03:14:11Z sshd[2104] LOGIN_FAILED user=svc_backup ip=198.51.100.44",
    "2026-12-09T03:14:15Z sshd[2105] LOGIN_FAILED user=svc_backup ip=198.51.100.44",
    "2026-12-09T03:14:18Z sshd[2106] LOGIN_FAILED user=svc_backup ip=198.51.100.44",
    "2026-12-09T03:14:22Z sshd[2107] LOGIN_SUCCESS user=svc_backup ip=198.51.100.44",
    "2026-12-09T03:15:01Z sshd[2108] LOGIN_SUCCESS user=maya ip=10.20.4.12",
]


def execute_simulated_command(room_slug: str, raw_command: str) -> Tuple[str, int]:
    """Return deterministic (stdout, exit_code) for a simulated lab command."""
    cmd = " ".join(raw_command.strip().split())
    lower = cmd.lower()

    if lower in {"help", "?"}:
        return (
            "Available simulated commands:\n"
            "  help                     Show this help\n"
            "  whoami                   Show current sandboxed user\n"
            "  pwd                      Show current working directory\n"
            "  ls -la /home/analyst/evidence\n"
            "  cat /home/analyst/evidence/.mission_flag\n"
            "  dig corp.internal        Inspect synthetic DNS A record\n"
            "  curl -I https://app.hackme.local/health\n"
            "  logs --all | logs --filter failed | logs --ip 198.51.100.44",
            0,
        )

    if lower == "whoami":
        return ("analyst", 0)

    if lower == "pwd":
        return ("/home/analyst", 0)

    if lower in {"ls", "ls -la", "ls -la /home/analyst/evidence", "ls /home/analyst/evidence"}:
        return (
            "total 12\n"
            "drwxr-x--- 2 analyst analyst 4096 Dec 09 00:00 .\n"
            "drwxr-x--- 4 analyst analyst 4096 Dec 09 00:00 ..\n"
            "-r-------- 1 analyst analyst   34 Dec 09 00:00 .mission_flag\n"
            "-rw-r--r-- 1 analyst analyst  512 Dec 09 00:00 readme.txt",
            0,
        )

    if lower == "cat /home/analyst/evidence/.mission_flag":
        if room_slug == "linux-starter":
            return ("HMIYC{linux_basics_verified}", 0)
        return ("cat: /home/analyst/evidence/.mission_flag: No such file in this room profile", 1)

    if lower == "cat /home/analyst/evidence/readme.txt":
        return ("Welcome to the Stage A simulated sandbox. Inspect evidence safely.", 0)

    if lower == "dig corp.internal":
        return (
            ";; QUESTION SECTION:\n"
            ";corp.internal.                 IN      A\n\n"
            ";; ANSWER SECTION:\n"
            "corp.internal.          300     IN      A       10.42.0.88",
            0,
        )

    if lower.startswith("curl -i https://app.hackme.local/health"):
        return (
            "HTTP/1.1 200 OK\n"
            "content-type: application/json\n"
            "x-content-type-options: nosniff\n"
            "x-frame-options: DENY",
            0,
        )

    if lower.startswith("logs"):
        if "--filter failed" in lower:
            lines = [line for line in _SYNTHETIC_AUTH_LOGS if "LOGIN_FAILED" in line]
            return ("\n".join(lines), 0)
        if "--ip 198.51.100.44" in lower:
            lines = [line for line in _SYNTHETIC_AUTH_LOGS if "198.51.100.44" in line]
            return ("\n".join(lines), 0)
        if "--all" in lower or lower == "logs":
            return ("\n".join(_SYNTHETIC_AUTH_LOGS), 0)
        return ("Usage: logs [--all | --filter failed | --ip <ip>]", 2)

    return (f"sim-sh: '{cmd.split()[0]}': command not permitted in this Stage A lab profile. Type 'help'.", 127)
