#!/usr/bin/env python3
"""Текст GitHub Release: общий абзац и отдельно, что нового в этой сборке."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
base = (root / ".github" / "RELEASE.md").read_text(encoding="utf-8").rstrip()
data = json.loads((root / "src" / "data" / "changelog.json").read_text(encoding="utf-8"))
want = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else data["version"]
if want.startswith("v"):
    want = want[1:]
entry = None
for item in data.get("history") or []:
    if item.get("version") == want:
        entry = item
        break
if entry is None and data.get("history"):
    entry = data["history"][0]
lines = []
title = "Что нового"
if entry:
    title = "Что нового в " + str(entry.get("version") or want)
    when = entry.get("at") or ""
    if when:
        title += " (" + when + ")"
    lines = [str(x).strip() for x in (entry.get("items") or []) if str(x).strip()]
extra = title
if lines:
    extra += "\n\n" + "\n".join(lines)
sys.stdout.write(base + "\n\n" + extra + "\n")
