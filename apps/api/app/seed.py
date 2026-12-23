"""Idempotent curriculum, lab profile, achievement, and dev-user seed script."""

import hashlib
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.lab import LabProfile
from app.models.learning import Hint, LearningPath, Module, Question, Room, Task
from app.models.user import Achievement, Profile


def _norm(value: str) -> str:
    return " ".join(value.strip().lower().split())


def _ans_hash(value: str) -> str:
    return hashlib.sha256(_norm(value).encode("utf-8")).hexdigest()


def seed_database(db: Session) -> None:
    """Populate initial curriculum, lab profiles, badges, and dev accounts if absent."""
    # 1. Dev accounts (idempotent)
    dev_users = [
        ("admin@hackme.example", "platform_admin", "Platform Admin", "platform_admin", "AdminPass!2026"),
        ("author@hackme.example", "content_author", "Content Author", "content_admin", "AuthorPass!2026"),
        ("learner@hackme.example", "alex_cyber", "Alex Mercer", "learner", "LearnerPass!2026"),
    ]
    author_id = None
    for email, handle, display_name, role, raw_pw in dev_users:
        existing = db.scalar(select(Profile).where((Profile.email == email) | (Profile.handle == handle)))
        if existing:
            existing.email = email
        if not existing:
            user = Profile(
                email=email,
                handle=handle,
                display_name=display_name,
                password_hash=hash_password(raw_pw),
                role=role,
                tier="free",
                status="active",
            )
            db.add(user)
            db.flush()
            if role == "content_admin":
                author_id = user.id
        elif role == "content_admin":
            author_id = existing.id

    # 2. Lab profiles (immutable server-side manifests)
    profiles_spec = [
        ("simulated-terminal-v1", "simulated", "simulated-terminal-v1", 45, 15),
        ("simulated-log-hunter-v1", "simulated", "simulated-log-hunter-v1", 45, 15),
        ("simulated-web-sandbox-v1", "simulated", "simulated-web-sandbox-v1", 45, 15),
    ]
    profile_map: dict[str, str] = {}
    for slug, tier, digest, ttl, idle in profiles_spec:
        lp = db.scalar(select(LabProfile).where(LabProfile.slug == slug))
        if not lp:
            lp = LabProfile(
                slug=slug,
                version=1,
                isolation_tier=tier,
                image_digest=digest,
                cpu_limit="0.5",
                memory_limit="512Mi",
                pids_limit=64,
                disk_limit="1Gi",
                session_ttl_minutes=ttl,
                idle_timeout_minutes=idle,
                egress_policy="deny-by-default",
                manifest_json={
                    "network": {"ingress": "gateway-only", "egress": "deny-by-default", "block_metadata": True},
                    "filesystem": {"root_read_only": True, "ephemeral_workspace": True, "host_mounts": []},
                    "identity": {"run_as_non_root": True, "privileged": False, "host_pid": False},
                },
            )
            db.add(lp)
            db.flush()
        profile_map[slug] = lp.id

    # 3. Achievements
    badges = [
        ("first-flag", "First Flag", "Complete your first cybersecurity task.", "tasks_completed", 1, "flag"),
        ("room-investigator", "Room Investigator", "Complete all required tasks in a room.", "rooms_completed", 1, "shield"),
        ("streak-3", "3-Day Streak", "Maintain a 3-day consecutive learning streak.", "streak_days", 3, "flame"),
        ("cyber-apprentice", "Cyber Apprentice", "Earn at least 200 XP on the platform.", "total_xp", 200, "award"),
        ("path-pioneer", "Path Pioneer", "Enroll in your first learning path.", "enrollments", 1, "compass"),
    ]
    for slug, title, desc, rtype, thresh, icon in badges:
        if not db.scalar(select(Achievement).where(Achievement.slug == slug)):
            db.add(Achievement(
                slug=slug,
                title=title,
                description=desc,
                rule_type=rtype,
                rule_threshold=thresh,
                badge_icon=icon,
            ))

    # 4. Curriculum: 3 Paths, 9 Rooms, 29 Tasks
    curriculum = [
        {
            "slug": "cyber-fundamentals",
            "title": "Cyber Fundamentals",
            "description": "Build core fluency in networking, Linux command-line navigation, and HTTP request/response mechanics.",
            "level": "beginner",
            "estimated_hours": 4,
            "modules": [
                {
                    "title": "Networking Foundations",
                    "description": "IP addressing, DNS resolution, and packet inspection.",
                    "rooms": [
                        {
                            "slug": "packet-detective",
                            "title": "Packet Detective",
                            "summary": "Inspect synthetic packet captures to identify protocols, DNS lookups, and suspicious destinations.",
                            "difficulty": "beginner",
                            "estimated_minutes": 25,
                            "lab_profile": "simulated-terminal-v1",
                            "objectives": ["Interpret TCP/UDP port numbers", "Trace a DNS query and response", "Identify unencrypted HTTP traffic"],
                            "prerequisites": ["Basic computer literacy"],
                            "tasks": [
                                ("TCP Port Identification", "Inspect the simulated capture summary:\n\n```text\n10.10.2.15:51422 -> 192.168.50.10:443 [SYN]\n10.10.2.15:51423 -> 192.168.50.10:22  [SYN]\n```\n\nPort `443` carries HTTPS traffic. Which port in the capture corresponds to SSH?", 25, "What destination port is used for SSH in the capture?", "22", "Port 22 is the standard IANA port for SSH.", [("Check the second line of the packet summary.", 5), ("It is a two-digit port below 25.", 10)]),
                                ("DNS Resolution Trace", "Run `dig corp.internal` in the simulated terminal or inspect the DNS answer:\n\n```text\n;; ANSWER SECTION:\ncorp.internal. 300 IN A 10.42.0.88\n```\n", 25, "What IPv4 address did corp.internal resolve to?", "10.42.0.88", "The DNS A record maps corp.internal to 10.42.0.88.", [("Look at the IN A record in the ANSWER SECTION.", 5)]),
                                ("Cleartext Protocol Risk", "A legacy internal service communicates on port `80` without TLS encryption. What protocol name is associated with port 80?", 25, "Enter the protocol name (e.g., FTP, HTTP, SSH):", "HTTP", "HTTP on port 80 transmits headers and payloads in cleartext.", [("It is the unencrypted web protocol.", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Linux Essentials",
                    "description": "Navigate the filesystem, inspect permissions, and read logs safely.",
                    "rooms": [
                        {
                            "slug": "linux-starter",
                            "title": "Linux Starter",
                            "summary": "Practice essential Linux commands in a safe simulated shell to locate configuration files and check permissions.",
                            "difficulty": "beginner",
                            "estimated_minutes": 30,
                            "lab_profile": "simulated-terminal-v1",
                            "objectives": ["Navigate directories with ls/cd/pwd", "Inspect file permissions", "Search files with grep"],
                            "prerequisites": ["None"],
                            "tasks": [
                                ("Current Working Directory", "Launch the simulated lab and run `pwd` or `whoami` to orient yourself in the sandboxed shell.", 25, "What username is returned by `whoami` in the simulated lab?", "analyst", "Least-privilege learner sandboxes always run as a non-root user (`analyst`).", [("Run `whoami` in the Lab Terminal.", 5)]),
                                ("Locate Hidden Flag", "List files in `/home/analyst/evidence` using `ls -la` and read the hidden `.mission_flag` file with `cat`.", 35, "Submit the flag found inside `/home/analyst/evidence/.mission_flag`:", "HMIYC{linux_basics_verified}", "Hidden dotfiles in Linux start with `.` and require `ls -a` to view.", [("Use `cat /home/analyst/evidence/.mission_flag` in the terminal.", 5)]),
                                ("Permission Analysis", "A script has permissions `-rwsr-xr-x`. The `s` in the owner execute bit indicates which special Linux permission?", 25, "Name the special permission bit (4 letters):", "SUID", "SUID (Set User ID) executes a binary with the file owner's privileges.", [("It stands for Set User ID.", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Web & Identity Basics",
                    "description": "Understand HTTP methods, status codes, and cookies.",
                    "rooms": [
                        {
                            "slug": "http-explorer",
                            "title": "HTTP Explorer",
                            "summary": "Analyze HTTP request headers, response status codes, and authentication cookies.",
                            "difficulty": "beginner",
                            "estimated_minutes": 25,
                            "lab_profile": "simulated-web-sandbox-v1",
                            "objectives": ["Distinguish 401 vs 403 status codes", "Identify HttpOnly cookie flags", "Read User-Agent and Host headers"],
                            "prerequisites": ["Packet Detective"],
                            "tasks": [
                                ("HTTP Status Codes", "An unauthenticated request to `/v1/progress/me` returns `401`. An authenticated learner requesting `/v1/admin/users` receives `403`. Which status code means Forbidden (authenticated, but lacks permission)?", 25, "Enter the 3-digit HTTP status code:", "403", "401 means Unauthorized/Unauthenticated; 403 means Forbidden.", [("401 is identity missing; the other is permission denied.", 5)]),
                                ("Cookie Security Flags", "Inspect the response header:\n```http\nSet-Cookie: sid=abc123; Path=/; HttpOnly; Secure; SameSite=Lax\n```\nWhich attribute prevents client-side JavaScript (`document.cookie`) from reading the cookie?", 25, "Enter the cookie attribute name:", "HttpOnly", "HttpOnly blocks JavaScript access to the cookie, mitigating XSS session theft.", [("It starts with Http...", 5)]),
                                ("Safe Header Inspection", "Use `curl -I https://app.hackme.local/health` in the simulated lab to inspect the server header.", 30, "What HTTP status text is returned on the first line?", "200 OK", "A healthy service responds with HTTP/1.1 200 OK.", [("Run `curl -I https://app.hackme.local/health` in the lab.", 5)]),
                            ],
                        }
                    ],
                },
            ],
        },
        {
            "slug": "soc-blue-team",
            "title": "SOC & Blue Team",
            "description": "Develop defensive investigation skills: analyze authentication logs, detect brute-force attacks, and triage phishing emails.",
            "level": "beginner",
            "estimated_hours": 5,
            "modules": [
                {
                    "title": "Log Analysis",
                    "description": "Parse synthetic authentication logs to separate signal from noise.",
                    "rooms": [
                        {
                            "slug": "log-hunter",
                            "title": "Log Hunter",
                            "summary": "Analyze a static, synthetic authentication log to spot brute-force attempts and post-failure compromises.",
                            "difficulty": "beginner",
                            "estimated_minutes": 35,
                            "lab_profile": "simulated-log-hunter-v1",
                            "objectives": ["Identify repeated failed logins", "Correlate source IP and timestamps", "Distinguish compromise from benign noise"],
                            "prerequisites": ["Linux Starter"],
                            "tasks": [
                                ("Failed Login Spike", "Launch the Log Hunter lab and run `logs --filter failed` to inspect authentication failures.", 25, "Which source IP generated the burst of failed SSH logins?", "198.51.100.44", "198.51.100.44 generated 6 rapid failed attempts within 20 seconds.", [("Run `logs --filter failed` in the lab terminal.", 5)]),
                                ("Compromised Account", "Inspect the log entries immediately following the failed login burst (`logs --ip 198.51.100.44`).", 30, "Which username had a `LOGIN_SUCCESS` from 198.51.100.44?", "svc_backup", "After 6 failures, `svc_backup` succeeded from 198.51.100.44.", [("Filter logs by IP `198.51.100.44`.", 5)]),
                                ("Attack Timestamp", "Record the exact UTC timestamp (HH:MM:SS) of the successful login for `svc_backup`.", 25, "Enter the timestamp (HH:MM:SS):", "03:14:22", "Precise timestamps are critical for incident timelines.", [("Check the `LOGIN_SUCCESS` line for `svc_backup`.", 5)]),
                                ("Containment Action", "Once a service account is compromised via brute-force, what is the immediate primary containment step?", 25, "Enter `revoke` or `ignore`:", "revoke", "Revoke active sessions/keys and rotate credentials immediately.", [("Think about stopping ongoing unauthorized access.", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Threat Detection",
                    "description": "Evaluate anomalous sign-in telemetry and impossible travel.",
                    "rooms": [
                        {
                            "slug": "suspicious-login",
                            "title": "Suspicious Login",
                            "summary": "Triage multi-region authentication alerts to distinguish VPN usage from credential stuffing.",
                            "difficulty": "intermediate",
                            "estimated_minutes": 30,
                            "lab_profile": "simulated-log-hunter-v1",
                            "objectives": ["Compare ASN and User-Agent telemetry", "Detect impossible travel", "Recommend MFA enforcement"],
                            "prerequisites": ["Log Hunter"],
                            "tasks": [
                                ("Impossible Travel", "User `maya` logged in from Mumbai at 10:00 UTC and from Frankfurt 12 minutes later using a headless Python User-Agent. What is the suspicious User-Agent string?", 30, "Enter the User-Agent:", "python-requests/2.31.0", "Automated credential stuffing tools often leave default HTTP client User-Agents.", [("Look for the Python HTTP library in the prompt.", 5)]),
                                ("ASN Classification", "The Frankfurt IP belongs to a known cloud hosting ASN rather than a residential ISP. Is cloud-hosted login with a script User-Agent `benign` or `malicious`?", 25, "Enter `benign` or `malicious`:", "malicious", "Cloud ASN + scripted User-Agent + impossible travel strongly indicates automated abuse.", [("Consider all three indicators together.", 5)]),
                                ("Preventive Control", "Which authentication control blocks automated password-only credential stuffing even if the password is leaked?", 25, "Enter the 3-letter acronym:", "MFA", "Multi-Factor Authentication (MFA) stops password-only replay attacks.", [("Multi-Factor...", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Incident Response",
                    "description": "Safely triage phishing artifacts without visiting live links.",
                    "rooms": [
                        {
                            "slug": "phishing-forensics",
                            "title": "Phishing Forensics",
                            "summary": "Triage a provided suspicious email safely as text without opening its links.",
                            "difficulty": "beginner",
                            "estimated_minutes": 35,
                            "lab_profile": "simulated-log-hunter-v1",
                            "objectives": ["Identify sender-domain mismatch", "Inspect URL strings safely as text", "Classify severity and recommend containment"],
                            "prerequisites": ["HTTP Explorer"],
                            "tasks": [
                                ("Header Mismatch", "Inspect the synthetic email headers:\n```text\nFrom: IT Support <support@corp-security-notice.example>\nReply-To: audit-desk@mail-drop.example\nSubject: URGENT: Password Expires in 2 Hours\n```\nWhat is the domain in the `Reply-To` header?", 25, "Enter the Reply-To domain:", "mail-drop.example", "Attackers often set a different Reply-To domain to capture replies.", [("Look after the `@` on the Reply-To line.", 5)]),
                                ("Safe URL Inspection", "The email body contains the defanged URL `hxxps://login.corp-verify[.]example/auth`. Never visit suspicious links directly. What is the hostname of this URL?", 25, "Enter the hostname (replace [.] with .):", "login.corp-verify.example", "Defanging (`hxxps`, `[.]`) prevents accidental clicks during triage.", [("Remove `hxxps://` and `/auth`, and restore the dot.", 5)]),
                                ("Social Engineering Indicator", "Which psychological trigger is used in `URGENT: Password Expires in 2 Hours`?", 25, "Enter `urgency` or `curiosity`:", "urgency", "Artificial time pressure pushes victims to bypass verification.", [("Look at the first word of the subject.", 5)]),
                                ("Severity Classification", "The email targets finance staff with a credential-harvesting link. Classify severity (`low`, `medium`, `high`):", 25, "Enter severity:", "high", "Active credential harvesting targeting staff warrants high-priority containment.", [("Credential harvesting is not low severity.", 5)]),
                            ],
                        }
                    ],
                },
            ],
        },
        {
            "slug": "web-security-foundations",
            "title": "Web Security Foundations",
            "description": "Understand common web vulnerabilities in deliberately vulnerable local simulations and learn secure coding mitigations.",
            "level": "intermediate",
            "estimated_hours": 5,
            "modules": [
                {
                    "title": "Authentication Weaknesses",
                    "description": "Analyze broken login flows, enumeration, and brute-force gaps.",
                    "rooms": [
                        {
                            "slug": "broken-login",
                            "title": "Broken Login",
                            "summary": "Identify user enumeration and missing rate limits in a simulated login endpoint.",
                            "difficulty": "intermediate",
                            "estimated_minutes": 30,
                            "lab_profile": "simulated-web-sandbox-v1",
                            "objectives": ["Spot username enumeration responses", "Verify rate-limiting controls", "Design generic error messages"],
                            "prerequisites": ["HTTP Explorer"],
                            "tasks": [
                                ("User Enumeration", "A login API returns `User not found` for unknown emails and `Wrong password` for valid emails. What vulnerability does this create?", 30, "Enter `enumeration` or `xss`:", "enumeration", "Distinct error messages allow attackers to enumerate valid accounts.", [("It allows enumerating valid users.", 5)]),
                                ("Safe Error Message", "Should a secure login endpoint return `Invalid email or password` for both failure cases? (`yes` or `no`)", 25, "Enter `yes` or `no`:", "yes", "Uniform error messages prevent account enumeration.", [("Keep both failure cases identical.", 5)]),
                                ("Brute Force Mitigation", "What HTTP status code should an API return when a client exceeds login rate limits?", 25, "Enter the 3-digit status code:", "429", "HTTP 429 Too Many Requests signals rate-limit enforcement.", [("It is in the 4xx range, above 420.", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Session & Access Control",
                    "description": "Prevent IDOR/BOLA and insecure JWT handling.",
                    "rooms": [
                        {
                            "slug": "session-inspector",
                            "title": "Session Inspector",
                            "summary": "Analyze broken object-level authorization (IDOR) and JWT validation pitfalls.",
                            "difficulty": "intermediate",
                            "estimated_minutes": 35,
                            "lab_profile": "simulated-web-sandbox-v1",
                            "objectives": ["Detect IDOR in REST endpoints", "Enforce server-side ownership checks", "Validate JWT signatures and expiration"],
                            "prerequisites": ["Broken Login"],
                            "tasks": [
                                ("IDOR Identification", "Learner A requests `GET /v1/lab-sessions/sess-99` (owned by Learner B) and receives `200 OK` with Learner B's data. What is this vulnerability class?", 30, "Enter the 4-letter acronym:", "IDOR", "Insecure Direct Object Reference (IDOR) occurs when ownership is not checked server-side.", [("Insecure Direct Object Reference.", 5)]),
                                ("JWT Tampering", "A naive backend calls `jwt.decode(token, options={'verify_signature': False})`. What happens if an attacker changes `role` from `learner` to `platform_admin`?", 30, "Enter `bypass` or `rejected`:", "bypass", "Skipping signature verification allows arbitrary claim forgery.", [("Without signature verification, forged tokens are accepted.", 5)]),
                                ("Ownership Fix", "Where must object ownership (`session.user_id == current_user.id`) be enforced?", 25, "Enter `client` or `server`:", "server", "Client-side checks can always be bypassed; authorization must be server-side.", [("Never trust the browser.", 5)]),
                            ],
                        }
                    ],
                },
                {
                    "title": "Secure Coding & Input Validation",
                    "description": "Defend against SQL injection and Cross-Site Scripting.",
                    "rooms": [
                        {
                            "slug": "input-validation",
                            "title": "Input Validation",
                            "summary": "Compare vulnerable string-concatenated SQL/HTML against parameterized queries and output encoding.",
                            "difficulty": "intermediate",
                            "estimated_minutes": 35,
                            "lab_profile": "simulated-web-sandbox-v1",
                            "objectives": ["Recognize SQL injection patterns", "Use parameterized queries", "Mitigate stored XSS"],
                            "prerequisites": ["Session Inspector"],
                            "tasks": [
                                ("SQL Injection Root Cause", "Consider `SELECT * FROM users WHERE email = '` + user_input + `'`. What coding flaw enables SQL injection?", 30, "Enter `concatenation` or `hashing`:", "concatenation", "Concatenating untrusted input into SQL strings lets input alter query structure.", [("Joining strings with `+` instead of binding parameters.", 5)]),
                                ("Primary SQLi Defense", "What database query pattern binds user input safely as data rather than executable SQL?", 30, "Enter `parameterized` or `blacklisting`:", "parameterized", "Parameterized queries (prepared statements) separate code from data.", [("Also known as prepared statements.", 5)]),
                                ("XSS Mitigation", "To render user-authored Markdown safely in React/Next.js without executing `<script>` tags, should you use `dangerouslySetInnerHTML` with raw input? (`yes` or `no`)", 25, "Enter `yes` or `no`:", "no", "Avoid raw `dangerouslySetInnerHTML`; sanitize or use safe Markdown AST renderers.", [("Never inject unsanitized HTML.", 5)]),
                            ],
                        }
                    ],
                },
            ],
        },
    ]

    for path_spec in curriculum:
        path = db.scalar(select(LearningPath).where(LearningPath.slug == path_spec["slug"]))
        if not path:
            path = LearningPath(
                slug=path_spec["slug"],
                title=path_spec["title"],
                description=path_spec["description"],
                level=path_spec["level"],
                estimated_hours=path_spec["estimated_hours"],
                published_version="1.0.0",
                is_published=True,
            )
            db.add(path)
            db.flush()

        for mod_idx, mod_spec in enumerate(path_spec["modules"], start=1):
            module = db.scalar(
                select(Module).where(Module.path_id == path.id, Module.position == mod_idx)
            )
            if not module:
                module = Module(
                    path_id=path.id,
                    position=mod_idx,
                    title=mod_spec["title"],
                    description=mod_spec["description"],
                )
                db.add(module)
                db.flush()

            for room_spec in mod_spec["rooms"]:
                room = db.scalar(select(Room).where(Room.slug == room_spec["slug"]))
                if not room:
                    room = Room(
                        slug=room_spec["slug"],
                        module_id=module.id,
                        version="1.0.0",
                        title=room_spec["title"],
                        summary=room_spec["summary"],
                        difficulty=room_spec["difficulty"],
                        estimated_minutes=room_spec["estimated_minutes"],
                        learning_objectives_json=room_spec["objectives"],
                        prerequisites_json=room_spec["prerequisites"],
                        lab_profile_id=profile_map.get(room_spec["lab_profile"]),
                        release_state="published",
                        author_id=author_id,
                    )
                    db.add(room)
                    db.flush()

                    for t_idx, (t_title, t_md, t_xp, q_prompt, q_ans, q_exp, q_hints) in enumerate(
                        room_spec["tasks"], start=1
                    ):
                        task = Task(
                            room_id=room.id,
                            position=t_idx,
                            title=t_title,
                            content_markdown=t_md,
                            is_required=True,
                            xp_reward=t_xp,
                        )
                        db.add(task)
                        db.flush()

                        question = Question(
                            task_id=task.id,
                            prompt=q_prompt,
                            question_type="normalized",
                            answer_hash=_ans_hash(q_ans),
                            expected_answer_normalized=_norm(q_ans),
                            explanation=q_exp,
                            max_attempts=10,
                        )
                        db.add(question)
                        db.flush()

                        for h_idx, (h_text, h_cost) in enumerate(q_hints, start=1):
                            db.add(
                                Hint(
                                    question_id=question.id,
                                    position=h_idx,
                                    content=h_text,
                                    xp_cost=h_cost,
                                )
                            )

    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed_database(session)
        print("Seed completed successfully.")
