﻿var GearMesh = {
  running: false,
  animId: null,
  lastFrameTime: null,
  theta1: 0,
  theta2: 0,
  contactHistory: [],
  zoomScale: 1,
  panX: 0,
  panY: 0,
  analysis: null,

  init: function() {
    var self = this;
    this.ensureExtendedUI();

    [
      'gr-m', 'gr-z1', 'gr-z2', 'gr-alpha', 'gr-omega',
      'gr-x1', 'gr-x2'
    ].forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        if (valEl) {
          var digits = el.step && parseFloat(el.step) < 0.1 ? 2 : (el.step && parseFloat(el.step) < 1 ? 1 : 0);
          valEl.textContent = parseFloat(el.value).toFixed(digits);
        }
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });

    [
      'gr-show-base', 'gr-show-pitch', 'gr-show-contact',
      'gr-show-line', 'gr-show-undercut', 'gr-show-double'
    ].forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function() {
        if (!self.running) self.draw();
      });
    });

    document.getElementById('gr-play').addEventListener('click', function() { self.toggleRun(); });
    document.getElementById('gr-step').addEventListener('click', function() { self.stepForward(); });
    document.getElementById('gr-reset').addEventListener('click', function() { self.reset(); });

    var canvas = document.getElementById('gr-canvas');
    canvas.addEventListener('wheel', function(e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? 0.9 : 1.1;
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var newZoom = self.zoomScale * delta;
      if (newZoom < 0.3) newZoom = 0.3;
      if (newZoom > 5) newZoom = 5;
      self.panX = mx - (mx - self.panX) * (newZoom / self.zoomScale);
      self.panY = my - (my - self.panY) * (newZoom / self.zoomScale);
      self.zoomScale = newZoom;
      if (!self.running) self.draw();
    }, { passive: false });

    canvas.addEventListener('mousedown', function(e) {
      if (e.button !== 1) return;
      e.preventDefault();
      self.panning = true;
      self.panStartX = e.clientX;
      self.panStartY = e.clientY;
      self.panStartPanX = self.panX;
      self.panStartPanY = self.panY;
      canvas.style.cursor = 'move';
    });

    canvas.addEventListener('mousemove', function(e) {
      if (!self.panning) return;
      self.panX = self.panStartPanX + (e.clientX - self.panStartX);
      self.panY = self.panStartPanY + (e.clientY - self.panStartY);
      if (!self.running) self.draw();
    });

    ['mouseup', 'mouseleave'].forEach(function(type) {
      canvas.addEventListener(type, function() {
        if (!self.panning) return;
        self.panning = false;
        canvas.style.cursor = 'default';
      });
    });

    this.updateAnalysis();
    this.draw();
  },

  ensureExtendedUI: function() {
    var panel = document.getElementById('panel-gear');
    if (!panel) return;
    var sidebar = panel.querySelector('.sidebar');
    if (!sidebar) return;

    if (!document.getElementById('gr-x1')) {
      var motionGroup = document.getElementById('gr-omega');
      motionGroup = motionGroup ? motionGroup.closest('.param-group') : null;
      if (motionGroup) {
        motionGroup.insertAdjacentHTML('beforebegin', [
          '<div class="param-group">',
          '<h3>变位设计</h3>',
          '<div class="group-body">',
          '<label>x1 <input type="range" id="gr-x1" min="-0.8" max="0.8" step="0.05" value="0"><span id="gr-x1-val">0.00</span></label>',
          '<label>x2 <input type="range" id="gr-x2" min="-0.8" max="0.8" step="0.05" value="0"><span id="gr-x2-val">0.00</span></label>',
          '<div class="info-row"><span>x和</span><span id="gr-xsum">0.00</span></div>',
          '<div class="info-row"><span>工作中心距 a&#39;</span><span id="gr-center-shift">--</span></div>',
          '<div class="info-row"><span>工作压力角 αw</span><span id="gr-alpha-w">--</span></div>',
          '</div>',
          '</div>'
        ].join(''));
      }
    }

    var epsilonRow = document.getElementById('gr-epsilon');
    var resultBody = epsilonRow ? epsilonRow.closest('.group-body') : null;
    if (resultBody && !document.getElementById('gr-zmin1')) {
      resultBody.insertAdjacentHTML('beforeend', [
        '<div class="info-row"><span>zmin1</span><span id="gr-zmin1">--</span></div>',
        '<div class="info-row"><span>zmin2</span><span id="gr-zmin2">--</span></div>',
        '<div class="info-row"><span>根切风险</span><span id="gr-undercut">--</span></div>',
        '<div class="info-row"><span>双齿区占比</span><span id="gr-double-ratio">--</span></div>',
        '<div class="info-row"><span>接触弧 / 基节</span><span id="gr-contact-formula">--</span></div>'
      ].join(''));
    }

    if (!document.getElementById('gr-formula-help') && resultBody) {
      var resultGroup = resultBody.closest('.param-group');
      resultGroup.insertAdjacentHTML('afterend',
        '<div class="param-group"><h3>公式辅助</h3><div class="group-body"><div id="gr-formula-help" style="font-size:0.72rem;line-height:1.6;color:#94a3b8;white-space:pre-wrap">--</div></div></div>');
    }

    var showLine = document.getElementById('gr-show-line');
    var displayBody = showLine ? showLine.closest('.group-body') : null;
    if (displayBody && !document.getElementById('gr-show-undercut')) {
      displayBody.insertAdjacentHTML('beforeend',
        '<label class="check-label"><input type="checkbox" id="gr-show-undercut" checked> 显示根切提示</label>' +
        '<label class="check-label"><input type="checkbox" id="gr-show-double" checked> 显示双齿区</label>');
    }
  },

  getParams: function() {
    return {
      m: parseFloat(document.getElementById('gr-m').value),
      z1: parseInt(document.getElementById('gr-z1').value, 10),
      z2: parseInt(document.getElementById('gr-z2').value, 10),
      alpha: MechMath.deg2rad(parseFloat(document.getElementById('gr-alpha').value)),
      omega: parseFloat(document.getElementById('gr-omega').value),
      x1: parseFloat((document.getElementById('gr-x1') || { value: 0 }).value),
      x2: parseFloat((document.getElementById('gr-x2') || { value: 0 }).value)
    };
  },

  invAlpha: function(alpha) {
    return Math.tan(alpha) - alpha;
  },

  solveWorkingPressureAngle: function(alpha, targetInv) {
    var lo = alpha;
    var hi = Math.PI / 3;
    for (var i = 0; i < 36; i++) {
      var mid = (lo + hi) / 2;
      if (this.invAlpha(mid) < targetInv) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  },

  analyzeGear: function(m, z, alpha, x) {
    var r = m * z / 2;
    var rb = r * Math.cos(alpha);
    var ra = Math.max(rb + 0.35 * m, m * (z / 2 + 1 + x));
    var rf = Math.max(0.25 * m, m * (z / 2 - 1.25 + x));
    var zmin = 2 * (1 - x) / (Math.sin(alpha) * Math.sin(alpha));
    var undercut = z < zmin;
    var undercutFactor = undercut ? MechMath.clamp((zmin - z) / Math.max(zmin, 1), 0, 1) : 0;
    var undercutDepth = undercutFactor * 0.9 * m;
    return {
      z: z,
      x: x,
      r: r,
      rb: rb,
      ra: ra,
      rf: rf,
      zmin: zmin,
      undercut: undercut,
      undercutFactor: undercutFactor,
      undercutDepth: undercutDepth
    };
  },

  buildAnalysis: function() {
    var p = this.getParams();
    var g1 = this.analyzeGear(p.m, p.z1, p.alpha, p.x1);
    var g2 = this.analyzeGear(p.m, p.z2, p.alpha, p.x2);
    var aStd = p.m * (p.z1 + p.z2) / 2;
    var aWork = aStd + p.m * (p.x1 + p.x2);
    var targetInv = this.invAlpha(p.alpha) + 2 * Math.tan(p.alpha) * (p.x1 + p.x2) / (p.z1 + p.z2);
    var alphaW = this.solveWorkingPressureAngle(p.alpha, targetInv);
    var rw1 = aWork * p.z1 / (p.z1 + p.z2);
    var rw2 = aWork * p.z2 / (p.z1 + p.z2);
    var basePitch = Math.PI * p.m * Math.cos(p.alpha);
    var recess = Math.max(0, Math.sqrt(Math.max(g1.ra * g1.ra - g1.rb * g1.rb, 0)) - rw1 * Math.sin(alphaW));
    var approach = Math.max(0, Math.sqrt(Math.max(g2.ra * g2.ra - g2.rb * g2.rb, 0)) - rw2 * Math.sin(alphaW));
    var pathLength = approach + recess;
    var epsilon = pathLength / Math.max(basePitch, 1e-6);
    var doubleLength = Math.max(0, pathLength - basePitch);
    var doubleRatio = doubleLength / Math.max(basePitch, 1e-6);

    return {
      params: p,
      gear1: g1,
      gear2: g2,
      ratio: p.z2 / p.z1,
      aStd: aStd,
      aWork: aWork,
      alphaW: alphaW,
      rw1: rw1,
      rw2: rw2,
      basePitch: basePitch,
      pathLength: pathLength,
      approach: approach,
      recess: recess,
      epsilon: epsilon,
      doubleLength: doubleLength,
      doubleRatio: doubleRatio,
      undercutAny: g1.undercut || g2.undercut
    };
  },

  updateAnalysis: function() {
    var analysis = this.buildAnalysis();
    this.analysis = analysis;
    this.computeContactCurve();

    this.setText('gr-ratio', analysis.ratio.toFixed(3));
    this.setText('gr-center', analysis.aStd.toFixed(2));
    this.setText('gr-center-shift', analysis.aWork.toFixed(2));
    this.setText('gr-alpha-w', MechMath.rad2deg(analysis.alphaW).toFixed(2) + '°');
    this.setText('gr-rb1', analysis.gear1.rb.toFixed(2));
    this.setText('gr-rb2', analysis.gear2.rb.toFixed(2));
    this.setText('gr-epsilon', analysis.epsilon.toFixed(3));
    this.setText('gr-zmin1', analysis.gear1.zmin.toFixed(2));
    this.setText('gr-zmin2', analysis.gear2.zmin.toFixed(2));
    this.setText('gr-xsum', (analysis.params.x1 + analysis.params.x2).toFixed(2));
    this.setText('gr-double-ratio', analysis.doubleRatio > 0 ? analysis.doubleRatio.toFixed(3) + ' p_b' : '0.000');
    this.setText('gr-contact-formula', analysis.pathLength.toFixed(2) + ' / ' + analysis.basePitch.toFixed(2));

    var undercutText = '安全';
    if (analysis.undercutAny) {
      var risks = [];
      if (analysis.gear1.undercut) risks.push('z1<' + analysis.gear1.zmin.toFixed(1));
      if (analysis.gear2.undercut) risks.push('z2<' + analysis.gear2.zmin.toFixed(1));
      undercutText = risks.join(' , ');
    }
    this.setText('gr-undercut', undercutText);

    var formula = [];
    formula.push('标准齿轮根切判据:  zmin = 2(1 - x) / sin²α');
    formula.push('当前: zmin1 = ' + analysis.gear1.zmin.toFixed(2) + ', zmin2 = ' + analysis.gear2.zmin.toFixed(2));
    formula.push('中心距 a\' = m(z1+z2)/2 + m(x1+x2)');
    formula.push('工作压力角 inv(αw) = inv(α) + 2tanα·(x1+x2)/(z1+z2)');
    formula.push('重合度 ε = gα / p_b = ' + analysis.pathLength.toFixed(2) + ' / ' + analysis.basePitch.toFixed(2));
    formula.push('双齿区长度 gα - p_b = ' + analysis.doubleLength.toFixed(2));
    this.setText('gr-formula-help', formula.join('\n'));
  },

  setText: function(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  },

  getContactPositions: function(theta1) {
    var a = this.analysis;
    if (!a) return [];
    var toothPitchAngle = 2 * Math.PI / a.params.z1;
    var phaseAngle = ((theta1 % toothPitchAngle) + toothPitchAngle) % toothPitchAngle;
    var s0 = phaseAngle / toothPitchAngle * a.basePitch;
    var positions = [];
    for (var k = -2; k <= 2; k++) {
      var s = s0 + k * a.basePitch;
      if (s >= 0 && s <= a.pathLength) positions.push(s);
    }
    positions.sort(function(x, y) { return x - y; });
    return positions;
  },

  computeContactCurve: function() {
    this.contactHistory = [];
    var toothPitch = 2 * Math.PI / this.analysis.params.z1;
    for (var i = 0; i < 360; i++) {
      var theta = i / 360 * toothPitch;
      this.contactHistory.push(this.getContactPositions(theta).length);
    }
  },

  generateGearProfile: function(gear, alpha) {
    var z = gear.z;
    var r = gear.r;
    var rb = gear.rb;
    var ra = gear.ra;
    var rf = gear.rf;
    var pAngle = 2 * Math.PI / z;
    var halfToothAngle = Math.PI / (2 * z);
    var invAlpha = this.invAlpha(alpha);
    var shiftTerm = 2 * gear.x * Math.tan(alpha) / z;
    var toothThickHalf = Math.max(halfToothAngle * 0.55, Math.PI / (2 * z) + invAlpha + shiftTerm);
    var profile = [];
    var steps = 28;
    var flankStart = Math.max(rb, rf + gear.undercutDepth * 0.55);

    for (var t = 0; t < z; t++) {
      var toothCenter = t * pAngle;
      var rightFlank = [];
      for (var i = 0; i <= steps; i++) {
        var rPt = flankStart + (ra - flankStart) * i / steps;
        if (rPt < rb) continue;
        var invTheta = Math.sqrt(Math.max(rPt * rPt / (rb * rb) - 1, 0));
        var thetaInv = invTheta - Math.atan(invTheta);
        var angle = toothCenter + toothThickHalf - thetaInv;
        rightFlank.push({ x: rPt * Math.cos(angle), y: rPt * Math.sin(angle), r: rPt, a: angle });
      }

      var tipArc = [];
      var tipStart = rightFlank.length ? rightFlank[rightFlank.length - 1].a : toothCenter + halfToothAngle;
      var tipEnd = 2 * toothCenter - tipStart;
      for (var j = 0; j <= 5; j++) {
        var tipA = tipStart + (tipEnd - tipStart) * j / 5;
        tipArc.push({ x: ra * Math.cos(tipA), y: ra * Math.sin(tipA), r: ra, a: tipA });
      }

      var leftFlank = [];
      for (var k = rightFlank.length - 1; k >= 0; k--) {
        var pt = rightFlank[k];
        var mirrorAngle = 2 * toothCenter - pt.a;
        leftFlank.push({ x: pt.r * Math.cos(mirrorAngle), y: pt.r * Math.sin(mirrorAngle), r: pt.r, a: mirrorAngle });
      }

      var rootStartAngle = leftFlank.length ? leftFlank[leftFlank.length - 1].a : toothCenter - halfToothAngle;
      var nextRightAngle = toothCenter + pAngle - (rightFlank.length ? (rightFlank[0].a - toothCenter) : halfToothAngle);
      var rootArc = [];
      for (var ri = 0; ri <= 6; ri++) {
        var rootA = rootStartAngle + (nextRightAngle - rootStartAngle) * ri / 6;
        rootArc.push({ x: rf * Math.cos(rootA), y: rf * Math.sin(rootA), r: rf, a: rootA });
      }

      profile.push({
        rightFlank: rightFlank,
        tipArc: tipArc,
        leftFlank: leftFlank,
        rootArc: rootArc
      });
    }

    return {
      z: z,
      r: r,
      rb: rb,
      ra: ra,
      rf: rf,
      x: gear.x,
      undercut: gear.undercut,
      undercutFactor: gear.undercutFactor,
      profile: profile
    };
  },

  drawGear: function(ctx, cx, cy, gearData, rotation, scale, baseColor, highlightColor) {
    var profile = gearData.profile;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    ctx.beginPath();
    var first = true;
    for (var t = 0; t < profile.length; t++) {
      var pts = [];
      pts = pts.concat(profile[t].rightFlank, profile[t].tipArc, profile[t].leftFlank, profile[t].rootArc);
      for (var i = 0; i < pts.length; i++) {
        var px = pts[i].x * scale;
        var py = pts[i].y * scale;
        if (first) {
          ctx.moveTo(px, py);
          first = false;
        } else {
          ctx.lineTo(px, py);
        }
      }
    }
    ctx.closePath();

    var grad = ctx.createRadialGradient(0, 0, gearData.rf * scale * 0.4, 0, 0, gearData.ra * scale);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(0.6, highlightColor);
    grad.addColorStop(1, baseColor);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (this.isChecked('gr-show-base')) {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, gearData.rb * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (this.isChecked('gr-show-pitch')) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, gearData.r * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, gearData.rf * scale * 0.28), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.max(10, gearData.rf * scale * 0.55), 0);
    ctx.stroke();

    if (gearData.undercut && this.isChecked('gr-show-undercut')) {
      this.drawUndercutOverlay(ctx, gearData, scale);
    }

    ctx.restore();
  },

  drawUndercutOverlay: function(ctx, gearData, scale) {
    var pulse = 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(Date.now() / 220));
    var teethToMark = Math.min(4, gearData.z);
    var pitch = 2 * Math.PI / gearData.z;
    var innerR = gearData.rf * scale;
    var outerR = Math.min(gearData.rb * scale, innerR + (gearData.undercutFactor * 1.2 + 0.35) * 14);

    ctx.save();
    ctx.fillStyle = 'rgba(248,113,113,' + pulse.toFixed(3) + ')';
    for (var i = 0; i < teethToMark; i++) {
      var baseA = i * (2 * Math.PI / teethToMark) + pitch * 0.5;
      ctx.beginPath();
      ctx.moveTo(innerR * Math.cos(baseA - pitch * 0.28), innerR * Math.sin(baseA - pitch * 0.28));
      ctx.arc(0, 0, innerR, baseA - pitch * 0.28, baseA + pitch * 0.28);
      ctx.lineTo(outerR * Math.cos(baseA + pitch * 0.18), outerR * Math.sin(baseA + pitch * 0.18));
      ctx.arc(0, 0, outerR, baseA + pitch * 0.18, baseA - pitch * 0.18, true);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  isChecked: function(id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  },

  drawMeshOverlay: function(ctx, cx1, cy1, cx2, cy2, scale) {
    var a = this.analysis;
    if (!a) return;

    var pitchPoint = {
      x: cx1 + a.rw1 * scale,
      y: cy1
    };
    var dir = {
      x: Math.cos(-a.alphaW),
      y: Math.sin(-a.alphaW)
    };
    var start = {
      x: pitchPoint.x - a.approach * dir.x * scale,
      y: pitchPoint.y - a.approach * dir.y * scale
    };
    var end = {
      x: pitchPoint.x + a.recess * dir.x * scale,
      y: pitchPoint.y + a.recess * dir.y * scale
    };

    if (this.isChecked('gr-show-double') && a.doubleLength > 0) {
      var dStart = {
        x: end.x - a.doubleLength * dir.x * scale,
        y: end.y - a.doubleLength * dir.y * scale
      };
      ctx.save();
      ctx.strokeStyle = 'rgba(52,211,153,0.95)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dStart.x, dStart.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.restore();
    }

    if (this.isChecked('gr-show-line')) {
      ctx.save();
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (this.isChecked('gr-show-contact')) {
      var contacts = this.getContactPositions(this.theta1);
      for (var i = 0; i < contacts.length; i++) {
        var s = contacts[i];
        var px = start.x + dir.x * s * scale;
        var py = start.y + dir.y * s * scale;
        ctx.save();
        ctx.shadowColor = contacts.length > 1 ? 'rgba(52,211,153,0.9)' : 'rgba(251,191,36,0.9)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = contacts.length > 1 ? '#34d399' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, py, contacts.length > 1 ? 5.5 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', pitchPoint.x, pitchPoint.y - 8);
    if (this.isChecked('gr-show-double') && a.doubleLength > 0) {
      ctx.fillStyle = '#34d399';
      ctx.fillText('双齿啮合区', end.x - a.doubleLength * dir.x * scale * 0.5, end.y - a.doubleLength * dir.y * scale * 0.5 - 8);
    }
    ctx.restore();
  },

  draw: function() {
    var canvas = document.getElementById('gr-canvas');
    var container = canvas.parentElement;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    var ctx = info.ctx, w = info.w, h = info.h;

    CanvasUtil.fillPanelBackground(ctx, w, h);
    CanvasUtil.drawGrid(ctx, w, h, 40);

    var a = this.analysis || this.buildAnalysis();
    this.analysis = a;
    var maxR = Math.max(a.gear1.ra, a.gear2.ra) + a.params.m * 1.2;
    var baseScale = Math.min(w * 0.32, h * 0.38) / Math.max(maxR, 1);
    var scale = baseScale * this.zoomScale;
    var cx1 = w / 2 - a.aWork * scale / 2 + this.panX;
    var cy1 = h / 2 + this.panY;
    var cx2 = w / 2 + a.aWork * scale / 2 + this.panX;
    var cy2 = cy1;

    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(cx1, cy1);
    ctx.lineTo(cx2, cy2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    var gear1Data = this.generateGearProfile(a.gear1, a.params.alpha);
    var gear2Data = this.generateGearProfile(a.gear2, a.params.alpha);
    var meshOffset2 = this.theta1 * a.params.z1 / a.params.z2;
    this.theta2 = -meshOffset2;

    this.drawGear(ctx, cx1, cy1, gear1Data, this.theta1, scale, 'rgba(56,189,248,0.36)', 'rgba(56,189,248,0.58)');
    this.drawGear(ctx, cx2, cy2, gear2Data, this.theta2, scale, 'rgba(167,139,250,0.36)', 'rgba(167,139,250,0.58)');
    this.drawMeshOverlay(ctx, cx1, cy1, cx2, cy2, scale);

    ctx.save();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('小齿轮 z1=' + a.params.z1 + '，x1=' + a.params.x1.toFixed(2), cx1, cy1 + (a.gear1.ra * scale) + 18);
    ctx.fillText('大齿轮 z2=' + a.params.z2 + '，x2=' + a.params.x2.toFixed(2), cx2, cy2 + (a.gear2.ra * scale) + 18);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('a\'=' + a.aWork.toFixed(2), (cx1 + cx2) / 2, cy1 - 16);
    if (a.undercutAny && this.isChecked('gr-show-undercut')) {
      ctx.fillStyle = '#f87171';
      ctx.fillText('根切风险', (cx1 + cx2) / 2, cy1 + 28);
    }
    ctx.restore();

    this.drawCurves();
  },

  drawCurves: function() {
    var canvas = document.getElementById('gr-curves');
    if (!canvas) return;
    var info = CanvasUtil.setupHiDPI(canvas, canvas.parentElement);
    var ctx = info.ctx, w = info.w, h = info.h;
    CanvasUtil.drawCurveChart(ctx, w, h, [
      { data: this.contactHistory || [], color: '#4fa98f', label: '接触齿对数' }
    ], '接触齿对数变化图');
  },

  toggleRun: function() {
    this.running = !this.running;
    var btn = document.getElementById('gr-play');
    if (this.running) {
      this.lastFrameTime = null;
      btn.textContent = '暂停';
      btn.classList.add('running');
      this.animate();
    } else {
      btn.textContent = '运行';
      btn.classList.remove('running');
      if (this.animId) cancelAnimationFrame(this.animId);
    }
  },

  animate: function(timestamp) {
    if (!this.running) return;
    if (typeof timestamp !== 'number') timestamp = performance.now();
    if (this.lastFrameTime === null) this.lastFrameTime = timestamp;
    var dt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    var omega = parseFloat(document.getElementById('gr-omega').value || '0');
    this.theta1 += omega * dt;
    this.draw();
    var self = this;
    this.animId = requestAnimationFrame(function(ts) { self.animate(ts); });
  },

  stepForward: function() {
    var omega = parseFloat(document.getElementById('gr-omega').value || '0');
    this.theta1 += omega * 0.05;
    this.draw();
  },

  reset: function() {
    this.running = false;
    this.lastFrameTime = null;
    this.theta1 = 0;
    this.theta2 = 0;
    this.zoomScale = 1;
    this.panX = 0;
    this.panY = 0;
    if (this.animId) cancelAnimationFrame(this.animId);
    var btn = document.getElementById('gr-play');
    if (btn) {
      btn.textContent = '运行';
      btn.classList.remove('running');
    }
    this.draw();
  },

  isChecked: function(id) {
    var el = document.getElementById(id);
    return !!(el && el.checked);
  }
};
