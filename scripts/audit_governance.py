"""Auditoria de governança arquitetural, modularização e hardcodes da Grity Studio."""

from __future__ import annotations

import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INCLUDE_DIRS = ("src", "supabase/functions")
IGNORED_DIR_NAMES = frozenset({
    "node_modules",
    "dist",
    "build",
    "__pycache__",
    ".venv",
    ".git",
    ".wrangler",
})
CODE_EXTS = frozenset({".ts", ".tsx", ".js", ".jsx", ".py", ".css"})

MAX_RECOMMENDED_LINES = 500
CRITICAL_LINES = 800
# Tipos gerados/espelhados do schema SQL podem ficar isentos apenas se necessário; mantemos vazio para modularização estrita.
EXEMPT_LINE_LIMIT_PREFIXES: tuple[str, ...] = ()
TOP_LARGEST_LIMIT = 15

RE_PERSONAL_MACHINE_PATH = re.compile(
    r"""(?:[A-Za-z]:\\Users\\(?!(?:nome|usuario|user|alguem|exemplo|example|seu_usuario)(?:\\|$))[^\\\s"']+|(?<![A-Za-z0-9_])/(?:Users|home)/(?!(?:nome|usuario|user|alguem|exemplo|example|seu_usuario)(?:/|$))[^\s/"']+)""",
)
RE_TS_ANY = re.compile(r"(?::\s*any\b|\bas\s+any\b)")
RE_SECRET_LITERAL = re.compile(
    r"""(?:sb_secret_[A-Za-z0-9_-]{12,}|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,})""",
)
RE_SELECT_STAR = re.compile(r"""\.select\(\s*['"]\s*\*\s*['"]\s*\)""")
RE_LOCALHOST_3000 = re.compile(r"""localhost:3000""")
RE_HARDCODED_SUPABASE_URL = re.compile(r"""https://[a-z0-9]{15,}\.supabase\.co""")


@dataclass
class FileDiagnostic:
    path: str
    lines: int
    functions_or_components: int
    status: str
    errors: list[str]
    warnings: list[str]


def _read_app_version() -> str:
    version_file = ROOT / "VERSION"
    if not version_file.exists():
        return ""
    return version_file.read_text(encoding="utf-8").strip()


def count_functions(content: str, suffix: str) -> int:
    if suffix == ".py":
        return len(re.findall(r"^\s*(?:async\s+)?(?:def|class)\s+[A-Za-z0-9_]+", content, re.MULTILINE))
    patterns = (
        r"\bfunction\s+[A-Za-z0-9_]+",
        r"\bconst\s+[A-Za-z0-9_]+\s*=\s*(?:async\s*)?\(",
        r"\bexport\s+(?:async\s+)?function\s+[A-Za-z0-9_]+",
    )
    return sum(len(re.findall(pat, content)) for pat in patterns)


def _should_skip_path(file_path: Path) -> bool:
    return any(part in IGNORED_DIR_NAMES for part in file_path.parts)


def scan_workspace() -> dict[str, object]:
    diagnostics: list[FileDiagnostic] = []
    app_version = _read_app_version()
    version_re = re.compile(rf"""['"]{re.escape(app_version)}['"]""") if app_version else None

    for rel_dir in INCLUDE_DIRS:
        base = ROOT / rel_dir
        if not base.exists():
            continue
        for file_path in sorted(base.rglob("*")):
            if not file_path.is_file() or file_path.suffix not in CODE_EXTS:
                continue
            if _should_skip_path(file_path.relative_to(ROOT)):
                continue

            rel = file_path.relative_to(ROOT).as_posix()
            text = file_path.read_text(encoding="utf-8", errors="replace")
            line_count = len(text.splitlines())
            errors: list[str] = []
            warnings: list[str] = []

            personal_hits = sorted(set(RE_PERSONAL_MACHINE_PATH.findall(text)))
            if personal_hits:
                errors.append(f"personal_machine_path: {', '.join(personal_hits[:4])}")

            if version_re is not None and version_re.search(text):
                errors.append(f"hardcoded_version_literal: {app_version}")

            if RE_SECRET_LITERAL.search(text):
                errors.append("hardcoded_secret_or_jwt_literal")

            if RE_HARDCODED_SUPABASE_URL.search(text):
                errors.append("hardcoded_supabase_project_url")

            if RE_LOCALHOST_3000.search(text):
                errors.append("hardcoded_localhost_3000")

            if file_path.suffix in {".ts", ".tsx"}:
                any_hits = RE_TS_ANY.findall(text)
                if any_hits:
                    errors.append(f"typescript_any_count: {len(any_hits)}")

                if RE_SELECT_STAR.search(text):
                    errors.append("supabase_select_star_forbidden")

            line_limit_exempt = rel.startswith(EXEMPT_LINE_LIMIT_PREFIXES)
            if line_count > CRITICAL_LINES and not line_limit_exempt:
                errors.append(f"file_exceeds_{CRITICAL_LINES}_lines: {line_count}")

            if errors:
                status = "ERROR_BLOCKING"
            elif line_limit_exempt:
                status = "OK" if not warnings else "WARNING_GOVERNANCE"
            elif line_count > CRITICAL_LINES:
                status = "CRITICAL_MONOLITH"
                warnings.append(f"critical_monolith: {line_count} lines (> {CRITICAL_LINES})")
            elif line_count > MAX_RECOMMENDED_LINES:
                status = "WARNING_LARGE"
                warnings.append(f"large_file: {line_count} lines (> {MAX_RECOMMENDED_LINES})")
            elif warnings:
                status = "WARNING_GOVERNANCE"
            else:
                status = "OK"

            diagnostics.append(
                FileDiagnostic(
                    path=rel,
                    lines=line_count,
                    functions_or_components=count_functions(text, file_path.suffix),
                    status=status,
                    errors=errors,
                    warnings=warnings,
                )
            )

    diagnostics.sort(key=lambda d: d.lines, reverse=True)
    blocking_files = [asdict(d) for d in diagnostics if d.errors]
    return {
        "audited_dirs": list(INCLUDE_DIRS),
        "ignored_dirs": sorted(IGNORED_DIR_NAMES),
        "total_files": len(diagnostics),
        "blocking_errors_count": len(blocking_files),
        "blocking_errors": blocking_files,
        "critical_over_800": [
            asdict(d)
            for d in diagnostics
            if d.lines > CRITICAL_LINES and not d.path.startswith(EXEMPT_LINE_LIMIT_PREFIXES)
        ],
        "large_over_500": [
            asdict(d)
            for d in diagnostics
            if MAX_RECOMMENDED_LINES < d.lines <= CRITICAL_LINES
            and not d.path.startswith(EXEMPT_LINE_LIMIT_PREFIXES)
        ],
        "governance_warnings": [asdict(d) for d in diagnostics if d.warnings],
        "top_15_largest": [asdict(d) for d in diagnostics[:TOP_LARGEST_LIMIT]],
    }


if __name__ == "__main__":
    report = scan_workspace()
    print(json.dumps(report, indent=2, ensure_ascii=False))
    sys.exit(1 if report["blocking_errors_count"] else 0)
