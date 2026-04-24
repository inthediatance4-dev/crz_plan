import sys
sys.stdout.reconfigure(encoding='utf-8')

# Fix fourbar.js
with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\fourbar.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for i, line in enumerate(lines):
    lineno = i + 1
    if lineno == 671:
        new_lines.append("    ctx.fillText('z\u2081=' + gp.z1, cx1, cy1 + (a.gear1.ra * scale) + 18);\n")
    elif lineno == 672:
        new_lines.append("    ctx.fillText('z\u2082=' + gp.z2, cx2, cy2 + (a.gear2.ra * scale) + 18);\n")
    elif lineno == 682:
        new_lines.append("    ctx.fillText('\u03c9\u2081=' + gp.omega1.toFixed(1), cx1, cy1 - (a.gear1.ra * scale) - 8);\n")
    elif lineno == 684:
        new_lines.append("    ctx.fillText('\u03c9\u2082=' + crankOmega.toFixed(2), cx2, cy2 - (a.gear2.ra * scale) - 8);\n")
    elif lineno == 728:
        new_lines.append("    this.drawForceVector(ctx, Bx, By, -R23x, -R23y, 'R\u2082\u2083');\n")
    elif lineno == 731:
        new_lines.append("    this.drawForceVector(ctx, Ax, Ay, R12x, R12y, 'R\u2081\u2082');\n")
    elif lineno == 734:
        new_lines.append("    this.drawForceVector(ctx, Dx, Dy, -R14x, -R14y, 'R\u2081\u2084');\n")
    elif lineno == 1191:
        new_lines.append("      { x: Ax, y: Ay, label: 'P\u2081\u2084', type: 'pin' },\n")
    elif lineno == 1192:
        new_lines.append("      { x: Bx, y: By, label: 'P\u2081\u2082', type: 'pin' },\n")
    elif lineno == 1554:
        new_lines.append("      + ' l\u2081=' + result.l1.toFixed(1) + ' l\u2082=' + result.l2.toFixed(1)\n")
    elif lineno == 1555:
        new_lines.append("      + ' l\u2083=' + result.l3.toFixed(1) + ' l\u2084=' + result.l4.toFixed(1);\n")
    elif lineno == 1604:
        new_lines.append("    var labels = ['\u4f4d\u7f6e1', '\u4f4d\u7f6e2', '\u4f4d\u7f6e3'];\n")
    elif lineno == 1714:
        new_lines.append("      '\u66f2\u67c4\u957f\u5ea6l1,' + p.l1,\n")
    elif lineno == 1715:
        new_lines.append("      '\u8fde\u6746\u957f\u5ea6l2,' + p.l2,\n")
    elif lineno == 1716:
        new_lines.append("      '\u6447\u6746\u957f\u5ea6l3,' + p.l3,\n")
    elif lineno == 1717:
        new_lines.append("      '\u673a\u67b6\u957f\u5ea6l4,' + p.l4,\n")
    elif lineno == 1718:
        new_lines.append("      '\u66f2\u67c4\u8f6c\u901f,' + p.omega,\n")
    elif lineno == 1719:
        new_lines.append("      '\u673a\u6784\u7c7b\u578b,' + document.getElementById('fb-type').textContent,\n")
    elif lineno == 1720:
        new_lines.append("      '\u6700\u5c0f\u4f20\u52a8\u89d2,' + document.getElementById('fb-gamma-min').textContent\n")
    elif lineno == 1725:
        new_lines.append("      lines.push('\u89d2\u5ea6(\u00b0),\u4f20\u52a8\u89d2(\u00b0)');\n")
    else:
        new_lines.append(line)

with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\fourbar.js', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print('fourbar.js fixed - ' + str(len(new_lines)) + ' lines')

# Fix crank-slider.js
with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\crank-slider.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for i, line in enumerate(lines):
    lineno = i + 1
    if lineno == 290:
        new_lines.append("      { data: this.dispHistory, color: '#34d399', label: '\u4f4d\u79fb s' },\n")
    elif lineno == 291:
        new_lines.append("      { data: this.velHistory, color: '#38bdf8', label: '\u901f\u5ea6 v' },\n")
    elif lineno == 292:
        new_lines.append("      { data: this.accHistory, color: '#f87171', label: '\u52a0\u901f\u5ea6 a' }\n")
    elif lineno == 293:
        new_lines.append("    ], '\u6ed1\u5757\u8fd0\u52a8\u66f2\u7ebf');\n")
    else:
        new_lines.append(line)

with open(r'c:\Users\86189\Desktop\工作1\crz_plan\mech-sim\js\crank-slider.js', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print('crank-slider.js fixed - ' + str(len(new_lines)) + ' lines')
