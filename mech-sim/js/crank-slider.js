﻿﻿﻿﻿﻿﻿﻿﻿﻿var CrankSlider = {
  running: false,
  animId: null,
  theta: 0,
  tracePoints: [],
  dispHistory: [],
  velHistory: [],
  accHistory: [],
  examProblem: null,
  zoomScale: 1,
  panX: 0,
  panY: 0,

  init: function() {
    var self = this;
    var ids = ['cs-r', 'cs-l', 'cs-e', 'cs-omega'];
    ids.forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.tracePoints = [];
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });
    document.getElementById('cs-play').addEventListener('click', function() { self.toggleRun(); });
    document.getElementById('cs-step').addEventListener('click', function() { self.stepForward(); });
    document.getElementById('cs-reset').addEventListener('click', function() { self.reset(); });

    var csCanvas = document.getElementById('cs-canvas');
    csCanvas.addEventListener('wheel', function(e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? 0.9 : 1.1;
      var rect = csCanvas.getBoundingClientRect();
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

    csCanvas.addEventListener('mousedown', function(e) {
      if (e.button === 1) {
        e.preventDefault();
        self.panning = true;
        self.panStartX = e.clientX;
        self.panStartY = e.clientY;
        self.panStartPanX = self.panX;
        self.panStartPanY = self.panY;
        csCanvas.style.cursor = 'move';
      }
    });
    csCanvas.addEventListener('auxclick', function(e) {
      if (e.button === 1) e.preventDefault();
    });
    csCanvas.addEventListener('contextmenu', function(e) {
      if (self.panning) e.preventDefault();
    });
    csCanvas.addEventListener('mousemove', function(e) {
      if (self.panning) {
        e.preventDefault();
        self.panX = self.panStartPanX + (e.clientX - self.panStartX);
        self.panY = self.panStartPanY + (e.clientY - self.panStartY);
        if (!self.running) self.draw();
      }
    });
    csCanvas.addEventListener('mouseup', function(e) {
      if (self.panning) {
        self.panning = false;
        csCanvas.style.cursor = 'default';
      }
    });
    window.addEventListener('mouseup', function(e) {
      if (e.button === 1 && self.panning) {
        self.panning = false;
        csCanvas.style.cursor = 'default';
      }
    });
    csCanvas.addEventListener('mouseleave', function() {
      if (self.panning) {
        self.panning = false;
        csCanvas.style.cursor = 'default';
      }
    });

    document.querySelectorAll('[data-cs-exam]').forEach(function(btn) {
      btn.addEventListener('click', function() { self.loadExam(parseInt(this.getAttribute('data-cs-exam'))); });
    });

    this.updateAnalysis();
    this.draw();
  },

  getParams: function() {
    return {
      r: parseFloat(document.getElementById('cs-r').value),
      l: parseFloat(document.getElementById('cs-l').value),
      e: parseFloat(document.getElementById('cs-e').value),
      omega: parseFloat(document.getElementById('cs-omega').value)
    };
  },

  updateAnalysis: function() {
    var p = this.getParams();
    var xMax = -Infinity, xMin = Infinity;
    for (var deg = 0; deg < 360; deg++) {
      var th = deg * Math.PI / 180;
      var pos = MechMath.crankSliderPosition(p.r, p.l, p.e, th);
      if (pos) {
        if (pos.C.x > xMax) xMax = pos.C.x;
        if (pos.C.x < xMin) xMin = pos.C.x;
      }
    }
    var H = xMax - xMin;
    document.getElementById('cs-h').textContent = H > 0 ? H.toFixed(1) : '--';

    if (p.e > 0 && H > 0) {
      var t1 = Math.acos((p.r * p.r + p.e * p.e - p.l * p.l + xMax * xMax) / (2 * p.r * xMax));
      var t2 = Math.acos((p.r * p.r + p.e * p.e - p.l * p.l + xMin * xMin) / (2 * p.r * xMin));
      var poleAngle = Math.abs(MechMath.rad2deg(t2 - t1));
      var K = (180 + poleAngle) / (180 - poleAngle);
      document.getElementById('cs-k').textContent = K.toFixed(3);
    document.getElementById('cs-theta').textContent = poleAngle.toFixed(1) + '°';
    } else {
      document.getElementById('cs-k').textContent = '1.000';
      document.getElementById('cs-theta').textContent = '0°';
    }

    var maxAlpha = 0;
    for (var deg2 = 0; deg2 < 360; deg2++) {
      var th2 = deg2 * Math.PI / 180;
      var pos2 = MechMath.crankSliderPosition(p.r, p.l, p.e, th2);
      if (pos2) {
        var alpha = MechMath.rad2deg(pos2.pressureAngle);
        if (alpha > maxAlpha) maxAlpha = alpha;
      }
    }
    document.getElementById('cs-alpha-max').textContent = maxAlpha.toFixed(1) + '°';
    this.computeCurves();
  },

  computeCurves: function() {
    var p = this.getParams();
    this.dispHistory = []; this.velHistory = []; this.accHistory = [];
    var xRef = null;
    for (var deg0 = 0; deg0 < 360; deg0++) {
      var th0 = deg0 * Math.PI / 180;
      var pos0 = MechMath.crankSliderPosition(p.r, p.l, p.e, th0);
      if (pos0) { xRef = pos0.C.x; break; }
    }
    for (var deg = 0; deg < 360; deg++) {
      var th = deg * Math.PI / 180;
      var pos = MechMath.crankSliderPosition(p.r, p.l, p.e, th);
      if (pos) {
        this.dispHistory.push(xRef !== null ? pos.C.x - xRef : 0);
        this.velHistory.push(p.omega * p.r * (Math.sin(th) + (p.r * Math.sin(2 * th)) / (2 * Math.sqrt(Math.max(0.01, p.l * p.l - (p.e - p.r * Math.sin(th)) * (p.e - p.r * Math.sin(th)))))));
        this.accHistory.push(p.omega * p.omega * p.r * Math.cos(th));
      } else {
        this.dispHistory.push(0); this.velHistory.push(0); this.accHistory.push(0);
      }
    }
  },

  draw: function() {
    var canvas = document.getElementById('cs-canvas');
    if (!canvas) return;
    var container = canvas.parentElement;
    if (!container) return;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    if (info.w === 0) {
      var self = this;
      setTimeout(function() {
        self.draw();
      }, 100);
      return;
    }
    var ctx = info.ctx, w = info.w, h = info.h;

    CanvasUtil.fillPanelBackground(ctx, w, h);
    CanvasUtil.drawGrid(ctx, w, h, 40);

    var p = this.getParams();
    var pos = MechMath.crankSliderPosition(p.r, p.l, p.e, this.theta);
    if (!pos) {
      ctx.fillStyle = '#f87171'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('参数不满足装配条件，请调整参数', w / 2, h / 2);
      return;
    }

    var baseScale = Math.min(w, h) / (3 * (p.r + p.l));
    var scale = baseScale * this.zoomScale;
    var ox = w * 0.25 + this.panX;
    var oy = h / 2 + this.panY;

    var Ax = ox;
    var Ay = oy - p.e * scale;
    var Bx = ox + pos.B.x * scale;
    var By = oy - pos.B.y * scale;
    var Cx = ox + pos.C.x * scale;
    var Cy = oy - p.e * scale;

    var railStartX = ox - 30;
    var railEndX = ox + (p.r + p.l + 40) * scale;
    CanvasUtil.drawRealGuideRail(ctx, railStartX, Cy, railEndX, Cy, 10);

    if (document.getElementById('cs-trace').checked && this.tracePoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(167,139,250,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      var tp0 = this.tracePoints[0];
      ctx.moveTo(ox + tp0.x * scale, oy - tp0.y * scale);
      for (var i = 1; i < this.tracePoints.length; i++) {
        var tp = this.tracePoints[i];
        ctx.lineTo(ox + tp.x * scale, oy - tp.y * scale);
      }
      ctx.stroke();
      ctx.restore();
    }

    CanvasUtil.drawRealGround(ctx, Ax, Ay, 60, false);

    CanvasUtil.drawRealSlider(ctx, Cx, Cy, 40, 28, Cy);

    CanvasUtil.drawRealLink(ctx, Ax, Ay, Bx, By, 14, [60, 100, 160]);
    CanvasUtil.drawRealLink(ctx, Bx, By, Cx, Cy, 12, [90, 70, 140]);

    CanvasUtil.drawRealPin(ctx, Ax, Ay, 10, 4);
    CanvasUtil.drawRealPin(ctx, Bx, By, 8, 3);
    CanvasUtil.drawRealPin(ctx, Cx, Cy, 8, 3);

    var phiAngle = Math.atan2(By - Cy, Bx - Cx);
    CanvasUtil.drawAngleArc(ctx, Cx, Cy, 22, 0, phiAngle > 0 ? phiAngle : phiAngle + Math.PI * 2, '#fbbf24',
      'α=' + MechMath.rad2deg(pos.pressureAngle).toFixed(1) + '°');

    ctx.save();
    ctx.fillStyle = '#c8d0d8'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('A', Ax, Ay + 22);
    ctx.fillText('B', Bx + 12, By - 10);
    ctx.fillText('C', Cx, Cy + 24);

    ctx.fillStyle = 'rgba(56,189,248,0.8)';
    ctx.fillText('r=' + p.r, (Ax + Bx) / 2 - 18, (Ay + By) / 2 - 8);
    ctx.fillStyle = 'rgba(167,139,250,0.8)';
    ctx.fillText('l=' + p.l, (Bx + Cx) / 2 + 18, (By + Cy) / 2 - 8);
    if (p.e > 0) {
      ctx.fillStyle = 'rgba(248,113,113,0.8)';
      ctx.fillText('e=' + p.e, Ax - 22, (Ay + oy) / 2);
    }
    ctx.restore();

    if (document.getElementById('cs-show-ic').checked) {
      this.drawInstantCenters(ctx, Ax, Ay, Bx, By, Cx, Cy, p, pos, scale, ox, oy, w, h);
    } else {
      document.getElementById('cs-vc').textContent = '--';
      this.examProblem = null;
    }

    this.drawExamProblem(ctx, w);

    this.tracePoints.push({ x: pos.C.x, y: pos.C.y });
    if (this.tracePoints.length > 600) this.tracePoints.shift();

    this.drawCurves();
  },

  drawCurves: function() {
    var canvas = document.getElementById('cs-curves');
    if (!canvas) return;
    var container = canvas.parentElement;
    if (!container) return;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    if (info.w === 0) {
      var self = this;
      setTimeout(function() {
        self.drawCurves();
      }, 100);
      return;
    }
    var ctx = info.ctx, w = info.w, h = info.h;
    var curDeg = Math.round(MechMath.rad2deg(this.theta) % 360);
    if (curDeg < 0) curDeg += 360;

    CanvasUtil.drawCurveChart(ctx, w, h, [
      { data: this.dispHistory, color: '#34d399', label: '位移 s' },
      { data: this.velHistory, color: '#38bdf8', label: '速度 v' },
      { data: this.accHistory, color: '#f87171', label: '加速度 a' }
    ], '滑块运动曲线');

    if (curDeg >= 0 && curDeg < this.dispHistory.length) {
      var margin = { top: 38, right: 44, bottom: 42, left: 48 };
      var pw = w - margin.left - margin.right;
      var px = margin.left + (curDeg / 359) * pw;
      ctx.save(); ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(px, margin.top); ctx.lineTo(px, h - margin.bottom); ctx.stroke();
      ctx.restore();
    }
  },

  toggleRun: function() {
    this.running = !this.running;
    var btn = document.getElementById('cs-play');
    if (this.running) { btn.textContent = '暂停'; btn.classList.add('running'); this.animate(); }
    else { btn.textContent = '运行'; btn.classList.remove('running'); if (this.animId) cancelAnimationFrame(this.animId); }
  },

  animate: function() {
    if (!this.running) return;
    var p = this.getParams();
    this.theta += p.omega * 0.02;
    if (this.theta > Math.PI * 2) this.theta -= Math.PI * 2;
    this.draw();
    var self = this;
    this.animId = requestAnimationFrame(function() { self.animate(); });
  },

  reset: function() {
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.theta = 0; this.tracePoints = [];
    this.zoomScale = 1; this.panX = 0; this.panY = 0;
    document.getElementById('cs-play').textContent = '运行';
    document.getElementById('cs-play').classList.remove('running');
    this.updateAnalysis(); this.draw();
  },

  stepForward: function() {
    if (this.running) return;
    this.theta += Math.PI / 180;
    if (this.theta > Math.PI * 2) this.theta -= Math.PI * 2;
    this.draw();
  },

  drawICDiamond: function(ctx, x, y, label, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 14);
    ctx.restore();
  },

  drawInstantCenters: function(ctx, Ax, Ay, Bx, By, Cx, Cy, p, pos, scale, ox, oy, w, h) {
    var Bmx = pos.B.x, Bmy = pos.B.y;
    var Cmx = pos.C.x;
    var P34x = Cmx, P34y = p.e;
    var denom = Bmx;
    var P13x, P13y;

    if (Math.abs(denom) > 1e-10) {
      var t = P34x / denom;
      P13y = t * Bmy;
      P13x = P34x;
    } else {
      P13x = P34x;
      P13y = P34y;
    }

    var P24x = P13x;
    var P24y = 0;
    var sP13x = ox + P13x * scale;
    var sP13y = oy - P13y * scale;
    var sP24x = ox + P24x * scale;
    var sP24y = oy - P24y * scale;
    var maxDist = Math.max(w, h) * 2;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);

    var d13 = Math.sqrt((sP13x - w / 2) * (sP13x - w / 2) + (sP13y - h / 2) * (sP13y - h / 2));
    if (d13 < maxDist) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.beginPath();
      ctx.moveTo(Ax, Ay);
      ctx.lineTo(sP13x, sP13y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(Cx, Cy);
      ctx.lineTo(sP13x, sP13y);
      ctx.stroke();
    }

    var d24 = Math.sqrt((sP24x - w / 2) * (sP24x - w / 2) + (sP24y - h / 2) * (sP24y - h / 2));
    if (d24 < maxDist) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.beginPath();
      ctx.moveTo(Ax, Ay);
      ctx.lineTo(sP24x, sP24y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(Bx, By);
      ctx.lineTo(sP24x, sP24y);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    var knownICs = [
      { x: Ax, y: Ay, label: 'P12', ox: -18, oy: 6 },
      { x: Bx, y: By, label: 'P23', ox: 0, oy: -22 },
      { x: Cx, y: Cy, label: 'P34', ox: 0, oy: 22 }
    ];
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    knownICs.forEach(function(ic) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
      ctx.beginPath();
      ctx.arc(ic.x, ic.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(ic.label, ic.x + ic.ox, ic.y + ic.oy);
    });

    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P14（沿导路法向，位于无穷远处）', Cx + 30, Cy + 4);

    if (d13 < maxDist) this.drawICDiamond(ctx, sP13x, sP13y, 'P13', '#a78bfa');
    if (d24 < maxDist) this.drawICDiamond(ctx, sP24x, sP24y, 'P24', '#f59e0b');

    var AP13 = Math.sqrt(P13x * P13x + P13y * P13y);
    var vC = p.omega * AP13;

    if (d13 < maxDist) {
      var dimY = Cy + 50;
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.6)';
      ctx.beginPath();
      ctx.moveTo(Ax, dimY);
      ctx.lineTo(sP13x, dimY);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(Ax, dimY - 4); ctx.lineTo(Ax, dimY + 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sP13x, dimY - 4); ctx.lineTo(sP13x, dimY + 4); ctx.stroke();

      ctx.fillStyle = '#a78bfa';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AP13=' + AP13.toFixed(1), (Ax + sP13x) / 2, dimY - 6);
    }

    var boxW = 310;
    var boxH = 72;
    var boxX = 8;
    var boxY = 76;
    ctx.fillStyle = 'rgba(255, 252, 246, 0.98)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(212, 179, 137, 0.95)';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#8b5e34';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('瞬心法求滑块速度（曲柄滑块机构）', boxX + 6, boxY + 16);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#6b7280';
    ctx.fillText('P12、P23、P13 共线，P14 在导路法线上，P13 与 P24 可联立求出', boxX + 6, boxY + 30);
    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.fillText('vC = ω × AP13 = ' + p.omega.toFixed(1) + ' × ' + AP13.toFixed(1), boxX + 6, boxY + 46);
    ctx.fillStyle = '#16a34a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('= ' + vC.toFixed(2) + ' mm/s', boxX + 212, boxY + 46);

    ctx.fillStyle = '#6b7280';
    ctx.font = '9px sans-serif';
    ctx.fillText('速度方向：沿导路' + (P13x > 0 ? '向右' : '向左'), boxX + 6, boxY + 60);

    document.getElementById('cs-vc').textContent = vC.toFixed(2) + ' mm/s';
    document.getElementById('cs-vc').style.color = '#34d399';

    ctx.restore();
  },

  loadExam: function(num) {
    if (this.running) this.toggleRun();
    this.tracePoints = [];

    document.getElementById('cs-show-ic').checked = true;
    document.getElementById('cs-trace').checked = false;

    function setSlider(id, val) {
      var el = document.getElementById(id);
      el.value = val;
      var valEl = document.getElementById(id + '-val');
      valEl.textContent = parseFloat(val).toFixed(el.step && el.step < 1 ? 1 : 0);
    }

    if (num === 1) {
      setSlider('cs-r', 50); setSlider('cs-l', 150);
      setSlider('cs-e', 0); setSlider('cs-omega', 5);
      this.theta = 60 * Math.PI / 180;
      this.examProblem = {
        title: '真题1：对心曲柄滑块求滑块速度',
        given: 'r=50，l=150，e=0，ω=5 rad/s',
        find: '用瞬心法求图示位置滑块速度 vC',
        steps: [
          '1. 标出已知瞬心 P12(A)、P23(B)、P34(C)。',
          '2. P14 位于导路法向无穷远处，因为滑块作平移。',
          '3. 由三心定理求 P13：过 AB 作延长线，与过 C 的导路法线相交。',
          '4. 利用 vC = ω × AP13 求滑块速度，方向沿导路。'
        ]
      };
    } else if (num === 2) {
      setSlider('cs-r', 40); setSlider('cs-l', 120);
      setSlider('cs-e', 30); setSlider('cs-omega', 4);
      this.theta = 45 * Math.PI / 180;
      this.examProblem = {
        title: '真题2：偏置曲柄滑块求滑块速度',
        given: 'r=40，l=120，e=30，ω=4 rad/s',
        find: '用瞬心法求偏置机构中滑块速度 vC',
        steps: [
          '1. 偏置后导路不过 A 点，P14 仍位于导路法向无穷远处。',
          '2. 标出 P12、P23、P34 后，作 AB 延长线与导路法线求交点 P13。',
          '3. 按 AP13 的长度计算瞬时速度大小。',
          '4. 结合 P13 相对位置判断速度方向。'
        ]
      };
    } else if (num === 3) {
      setSlider('cs-r', 50); setSlider('cs-l', 150);
      setSlider('cs-e', 0); setSlider('cs-omega', 5);
      this.theta = 0;
      this.examProblem = {
        title: '真题3：曲柄水平位置求滑块速度',
        given: 'r=50，l=150，e=0，ω=5 rad/s，曲柄水平',
        find: '求曲柄水平时的滑块速度 vC',
        steps: [
          '1. 此时 B 点位于 A 点右侧，曲柄 AB 水平。',
          '2. P13 落在 AB 延长线上，且与导路法线相交。',
          '3. 可直接读出 AP13 较大，因此滑块速度接近最大值。',
          '4. 按 vC = ω × AP13 计算数值。'
        ]
      };
    } else if (num === 4) {
      setSlider('cs-r', 50); setSlider('cs-l', 150);
      setSlider('cs-e', 0); setSlider('cs-omega', 5);
      this.theta = Math.PI / 2;
      this.examProblem = {
        title: '真题4：曲柄竖直位置求滑块速度',
        given: 'r=50，l=150，e=0，ω=5 rad/s，曲柄竖直',
        find: '求曲柄竖直时的滑块速度 vC',
        steps: [
          '1. B 点位于 A 点正上方，曲柄 AB 竖直。',
          '2. 由 AB 延长线与导路法线求得 P13。',
          '3. 此时 AP13 相比水平位置减小，速度也随之降低。',
          '4. 仍按 vC = ω × AP13 计算。'
        ]
      };
    } else {
      this.examProblem = null;
    }

    this.updateAnalysis();
    this.draw();
  },

  drawExamProblem: function(ctx, w) {
    if (!this.examProblem) return;
    var prob = this.examProblem;

    ctx.save();
    var boxW = Math.min(310, w - 16);
    var lineH = 16;
    var boxH = 28 + lineH * (1 + prob.steps.length) + 10;
    var boxTop = 156;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.fillRect(8, boxTop, boxW, boxH);
    ctx.strokeStyle = 'rgba(191, 210, 230, 0.98)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, boxTop, boxW, boxH);

    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(prob.title, 14, boxTop + 16);

    ctx.fillStyle = '#475569';
    ctx.font = '10px sans-serif';
    ctx.fillText('已知：' + prob.given, 14, boxTop + 16 + lineH);

    ctx.fillStyle = '#b8872f';
    ctx.fillText('求解：' + prob.find, 14, boxTop + 16 + lineH * 2);

    ctx.fillStyle = '#334155';
    ctx.font = '10px sans-serif';
    var stepsY = boxTop + 16 + lineH * 3;
    for (var i = 0; i < prob.steps.length; i++) {
      ctx.fillText(prob.steps[i], 14, stepsY + i * lineH);
    }

    ctx.restore();
  }
};
