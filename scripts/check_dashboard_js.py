"""Syntax-check inline dashboard JavaScript with Node.js."""
from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_script = False
        self.current = []
        self.items = []
    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.in_script, self.current = True, []
    def handle_data(self, data):
        if self.in_script:
            self.current.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.in_script:
            source = "".join(self.current)
            if source.strip():
                self.items.append(source)
            self.in_script, self.current = False, []

parser = Scripts()
parser.feed(Path("dashboard/index.html").read_text(encoding="utf-8"))
if not parser.items:
    raise SystemExit("No inline JavaScript found in dashboard/index.html")
for index, source in enumerate(parser.items, 1):
    with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8") as script:
        script.write(source)
        script.flush()
        result = subprocess.run(["node", "--check", script.name], capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(f"Dashboard inline script {index} has a syntax error:\\n{result.stderr}")
print(f"Dashboard JavaScript syntax OK ({len(parser.items)} inline script(s)).")
for path in sorted(Path("dashboard").glob("*.js")):
    result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(f"{path} has a syntax error:\n{result.stderr}")
