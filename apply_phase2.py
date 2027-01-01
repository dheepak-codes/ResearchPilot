"""Adds a few lines to your existing files. Safe to run twice. Run from the project folder."""
from pathlib import Path

main = Path("backend/app/main.py")
tsx = Path("frontend/src/main.tsx")
back = main.read_text(encoding="utf-8")
front = tsx.read_text(encoding="utf-8")

if "documents_router" not in back:
    back += "\n\nfrom .rag import router as documents_router\napp.include_router(documents_router)\n"

if "Documents" not in front:
    edits = [
        ('import "./index.css";', 'import Documents from "./Documents";\nimport "./index.css";'),
        ('<a href="#research" className="btn btn-blue">Get started</a>',
         '<a href="#documents">Documents</a>\n          <a href="#research" className="btn btn-blue">Get started</a>'),
        ('<div hidden={!inApp}><Workspace /></div>',
         '<div hidden={!inApp}><Workspace /></div>\n      <div hidden={hash !== "#documents"}><Documents /></div>'),
        ('{!inApp && (', '{!inApp && hash !== "#documents" && ('),
    ]
    for old, new in edits:
        if old not in front:
            raise SystemExit(f"Nothing changed. Could not find in main.tsx: {old}")
        front = front.replace(old, new, 1)

main.write_text(back, encoding="utf-8")
tsx.write_text(front, encoding="utf-8")
print("Phase 2 lines added.")
