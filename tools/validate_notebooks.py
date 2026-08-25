"""Validate committed notebooks without executing provider-backed cells."""

from __future__ import annotations

import ast
import json
from pathlib import Path


def source_text(source: str | list[str]) -> str:
    return source if isinstance(source, str) else "".join(source)


def is_notebook_magic(source: str) -> bool:
    return source.lstrip().startswith(("!", "%"))


def main() -> None:
    failures: list[str] = []
    for path in sorted(Path("chapters").rglob("*.ipynb")):
        try:
            notebook = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            failures.append(f"{path}: invalid JSON: {exc}")
            continue
        for number, cell in enumerate(notebook.get("cells", []), start=1):
            if cell.get("cell_type") != "code":
                continue
            source = source_text(cell.get("source", ""))
            if not source.strip() or is_notebook_magic(source):
                continue
            try:
                ast.parse(source)
            except SyntaxError as exc:
                failures.append(f"{path}, cell {number}, line {exc.lineno}: {exc.msg}")
    if failures:
        raise SystemExit("Notebook validation failed:\n" + "\n".join(failures))


if __name__ == "__main__":
    main()
