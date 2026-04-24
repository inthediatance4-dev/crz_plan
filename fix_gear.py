import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\gear.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for i, line in enumerate(lines):
    lineno = i + 1
    if lineno == 254:
        new_lines.append("    var undercutText = '\u5b89\u5168';\n")
    else:
        new_lines.append(line)

with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\gear.js', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print('gear.js undercut text fixed')
