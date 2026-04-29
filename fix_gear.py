import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parent

with open(ROOT / 'mech-sim' / 'js' / 'gear.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for i, line in enumerate(lines):
    lineno = i + 1
    if lineno == 254:
        new_lines.append("    var undercutText = '\u5b89\u5168';\n")
    else:
        new_lines.append(line)

with open(ROOT / 'mech-sim' / 'js' / 'gear.js', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print('gear.js undercut text fixed')
