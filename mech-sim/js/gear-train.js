﻿﻿﻿﻿﻿﻿﻿﻿﻿var GearTrain = {
  running: false,
  animId: null,
  animAngle: 0,
  lastFrameTime: null,
  zoomScale: 1,
  panX: 0,
  panY: 0,
  panning: false,
  mode: 'fixed',
  fixedStages: 2,
  fixedResult: null,
  planetaryResult: null,
  mixedResult: null,

  init: function() {
    var self = this;

    var modeBtns = document.querySelectorAll('[data-gt-mode]');
    modeBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        modeBtns.forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.mode = btn.getAttribute('data-gt-mode');
        self.updateModeVisibility();
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });

    var fixedIds = ['gt-f-stages', 'gt-f-omega', 'gt-f-m',
      'gt-f-z1', 'gt-f-z2', 'gt-f-z3', 'gt-f-z4',
      'gt-f-z5', 'gt-f-z6', 'gt-f-z7', 'gt-f-z8'];
    fixedIds.forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        if (valEl) valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.updateFixedStagesVisibility();
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });

    var planetIds = ['gt-p-zs', 'gt-p-zp', 'gt-p-zr', 'gt-p-omega', 'gt-p-type'];
    planetIds.forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        if (valEl) valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
      el.addEventListener('change', function() {
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });

    var mixedIds = ['gt-m-z1', 'gt-m-z2', 'gt-m-z3', 'gt-m-z4',
      'gt-m-zs', 'gt-m-zp', 'gt-m-zr', 'gt-m-omega'];
    mixedIds.forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        if (valEl) valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });

    ['gt-show-pitch', 'gt-show-base', 'gt-show-mesh', 'gt-show-teeth'].forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', function() {
        if (!self.running) self.draw();
      });
    });

    document.getElementById('gt-play').addEventListener('click', function() { self.toggleRun(); });
    document.getElementById('gt-step').addEventListener('click', function() { self.stepForward(); });
    document.getElementById('gt-reset').addEventListener('click', function() { self.reset(); });
    document.getElementById('gt-export').addEventListener('click', function() { self.exportData(); });

    var canvas = document.getElementById('gt-canvas');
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

    this.updateFixedStagesVisibility();
    this.updateModeVisibility();
    this.updateAnalysis();
    this.draw();
  },

  updateModeVisibility: function() {
    var fixedPanel = document.getElementById('gt-fixed-params');
    var planetPanel = document.getElementById('gt-planetary-params');
    var mixedPanel = document.getElementById('gt-mixed-params');
    var fixedResult = document.getElementById('gt-fixed-result');
    var planetResult = document.getElementById('gt-planetary-result');
    var mixedResult = document.getElementById('gt-mixed-result');

    fixedPanel.style.display = this.mode === 'fixed' ? '' : 'none';
    planetPanel.style.display = this.mode === 'planetary' ? '' : 'none';
    mixedPanel.style.display = this.mode === 'mixed' ? '' : 'none';
    fixedResult.style.display = this.mode === 'fixed' ? '' : 'none';
    planetResult.style.display = this.mode === 'planetary' ? '' : 'none';
    mixedResult.style.display = this.mode === 'mixed' ? '' : 'none';
  },

  updateFixedStagesVisibility: function() {
    var n = parseInt(document.getElementById('gt-f-stages').value);
    this.fixedStages = n;
    for (var i = 1; i <= 4; i++) {
      var pair = document.getElementById('gt-f-pair' + i);
      if (pair) pair.style.display = i <= n ? '' : 'none';
    }
  },

  getFixedParams: function() {
    var n = parseInt(document.getElementById('gt-f-stages').value);
    var m = parseFloat(document.getElementById('gt-f-m').value);
    var omega = parseFloat(document.getElementById('gt-f-omega').value);
    var pairs = [];
    for (var i = 0; i < n; i++) {
      var z1El = document.getElementById('gt-f-z' + (2 * i + 1));
      var z2El = document.getElementById('gt-f-z' + (2 * i + 2));
      if (z1El && z2El) {
        pairs.push({
          z1: parseInt(z1El.value),
          z2: parseInt(z2El.value)
        });
      }
    }
    return { n: n, m: m, omega: omega, pairs: pairs };
  },

  getPlanetaryParams: function() {
    return {
      zs: parseInt(document.getElementById('gt-p-zs').value),
      zp: parseInt(document.getElementById('gt-p-zp').value),
      zr: parseInt(document.getElementById('gt-p-zr').value),
      omega: parseFloat(document.getElementById('gt-p-omega').value),
      type: document.getElementById('gt-p-type').value
    };
  },

  getMixedParams: function() {
    return {
      z1: parseInt(document.getElementById('gt-m-z1').value),
      z2: parseInt(document.getElementById('gt-m-z2').value),
      z3: parseInt(document.getElementById('gt-m-z3').value),
      z4: parseInt(document.getElementById('gt-m-z4').value),
      zs: parseInt(document.getElementById('gt-m-zs').value),
      zp: parseInt(document.getElementById('gt-m-zp').value),
      zr: parseInt(document.getElementById('gt-m-zr').value),
      omega: parseFloat(document.getElementById('gt-m-omega').value)
    };
  },

  updateAnalysis: function() {
    if (this.mode === 'fixed') this.updateFixedAnalysis();
    else if (this.mode === 'planetary') this.updatePlanetaryAnalysis();
    else if (this.mode === 'mixed') this.updateMixedAnalysis();
  },

  updateFixedAnalysis: function() {
    var p = this.getFixedParams();
    var totalRatio = 1;
    var shaftSpeeds = [p.omega];
    var shaftDirs = [1];
    var stageRatios = [];

    for (var i = 0; i < p.pairs.length; i++) {
      var pair = p.pairs[i];
      var ratio = -pair.z1 / pair.z2;
      stageRatios.push(ratio);
      totalRatio *= ratio;
      var prevSpeed = shaftSpeeds[shaftSpeeds.length - 1];
      var newSpeed = prevSpeed * ratio;
      shaftSpeeds.push(Math.abs(newSpeed));
      shaftDirs.push(newSpeed >= 0 ? 1 : -1);
    }

    this.fixedResult = {
      totalRatio: totalRatio,
      stageRatios: stageRatios,
      shaftSpeeds: shaftSpeeds,
      shaftDirs: shaftDirs,
      pairs: p.pairs,
      m: p.m,
      omega: p.omega
    };

    document.getElementById('gt-f-total-ratio').textContent = Math.abs(totalRatio).toFixed(4);
    document.getElementById('gt-f-output-speed').textContent = Math.abs(p.omega * totalRatio).toFixed(2) + ' rad/s';
    document.getElementById('gt-f-output-dir').textContent = totalRatio > 0 ? '同向' : '反向';

    var shaftInfo = '';
    for (var j = 0; j < shaftSpeeds.length; j++) {
      var dir = shaftDirs[j] > 0 ? '↻' : '↺';
      shaftInfo += '轴' + (j + 1) + ': ' + shaftSpeeds[j].toFixed(2) + ' rad/s ' + dir;
      if (j < shaftSpeeds.length - 1) shaftInfo += '\n';
    }
    document.getElementById('gt-f-shaft-info').textContent = shaftInfo;
  },

  updatePlanetaryAnalysis: function() {
    var p = this.getPlanetaryParams();
    var zs = p.zs, zp = p.zp, zr = p.zr;

    if (zs + 2 * zp !== zr) {
      document.getElementById('gt-p-check').textContent = '不满足装配条件 zs+2zp≠zr';
      document.getElementById('gt-p-check').style.color = '#f87171';
    } else {
      document.getElementById('gt-p-check').textContent = '满足装配条件 zs+2zp=zr';
      document.getElementById('gt-p-check').style.color = '#34d399';
    }

    var iConv = -zr / zs;

    var result = { zs: zs, zp: zp, zr: zr, omega: p.omega, type: p.type, iConv: iConv };

    if (p.type === 'reducer') {
      var omegaS = p.omega;
      var omegaR = 0;
      var omegaH = omegaS / (1 - iConv);
      result.omegaS = omegaS;
      result.omegaH = omegaH;
      result.omegaR = omegaR;
      result.outputOmega = omegaH;
      result.totalRatio = omegaS / omegaH;
      document.getElementById('gt-p-ratio').textContent = (omegaS / omegaH).toFixed(4);
      document.getElementById('gt-p-output').textContent = '系杆输出: ' + omegaH.toFixed(2) + ' rad/s';
      document.getElementById('gt-p-convert-ratio').textContent = 'i(SR)^H=' + iConv.toFixed(4);
    } else if (p.type === 'differential') {
      var omegaS_in = p.omega;
      var omegaH_in = p.omega * 0.5;
      var omegaR_out = omegaH_in + (omegaS_in - omegaH_in) * iConv;
      result.omegaS = omegaS_in;
      result.omegaH = omegaH_in;
      result.omegaR = omegaR_out;
      result.outputOmega = omegaR_out;
      document.getElementById('gt-p-ratio').textContent = '--';
      document.getElementById('gt-p-output').textContent = '齿圈输出: ' + omegaR_out.toFixed(2) + ' rad/s';
      document.getElementById('gt-p-convert-ratio').textContent = 'i(SR)^H=' + iConv.toFixed(4);
    } else {
      var omegaS_in2 = p.omega;
      var omegaR2 = 0;
      var omegaH_out = omegaS_in2 / (1 - iConv);
      result.omegaS = omegaS_in2;
      result.omegaH = omegaH_out;
      result.omegaR = omegaR2;
      result.outputOmega = omegaH_out;
      result.totalRatio = omegaS_in2 / omegaH_out;
      document.getElementById('gt-p-ratio').textContent = (omegaS_in2 / omegaH_out).toFixed(4);
      document.getElementById('gt-p-output').textContent = '系杆输出: ' + omegaH_out.toFixed(2) + ' rad/s';
      document.getElementById('gt-p-convert-ratio').textContent = 'i(SR)^H=' + iConv.toFixed(4);
    }

    this.planetaryResult = result;
  },

  updateMixedAnalysis: function() {
    var p = this.getMixedParams();
    var i12 = -p.z2 / p.z1;
    var iConv = -p.zr / p.zs;

    var omega1 = p.omega;
    var omega2 = omega1 * i12;
    var omegaS = omega2;
    var omegaR = 0;
    var omegaH = omegaS / (1 - iConv);

    this.mixedResult = {
      z1: p.z1, z2: p.z2, z3: p.z3, z4: p.z4,
      zs: p.zs, zp: p.zp, zr: p.zr,
      omega: p.omega,
      i12: i12, iConv: iConv,
      omega1: omega1, omega2: omega2,
      omegaS: omegaS, omegaH: omegaH, omegaR: omegaR,
      totalRatio: omegaH / omega1
    };

    document.getElementById('gt-m-i12').textContent = i12.toFixed(4);
    document.getElementById('gt-m-ish').textContent = iConv.toFixed(4);
    document.getElementById('gt-m-total').textContent = (omegaH / omega1).toFixed(4);
    document.getElementById('gt-m-shaft2').textContent = Math.abs(omega2).toFixed(2) + ' rad/s';
    document.getElementById('gt-m-output').textContent = Math.abs(omegaH).toFixed(2) + ' rad/s';
  },

  toggleRun: function() {
    this.running = !this.running;
    var btn = document.getElementById('gt-play');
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

  getCurrentInputOmega: function() {
    if (this.mode === 'fixed') return this.fixedResult ? this.fixedResult.omega : this.getFixedParams().omega;
    if (this.mode === 'planetary') return this.planetaryResult ? this.planetaryResult.omega : this.getPlanetaryParams().omega;
    if (this.mode === 'mixed') return this.mixedResult ? this.mixedResult.omega : this.getMixedParams().omega;
    return 0;
  },

  animate: function(timestamp) {
    if (!this.running) return;
    if (typeof timestamp !== 'number') timestamp = performance.now();
    if (this.lastFrameTime === null || timestamp - this.lastFrameTime > 200) {
      this.lastFrameTime = timestamp;
    }
    var dt = (timestamp - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestamp;
    this.animAngle += this.getCurrentInputOmega() * dt;
    this.draw();
    var self = this;
    this.animId = requestAnimationFrame(function(ts) { self.animate(ts); });
  },

  stepForward: function() {
    this.animAngle += this.getCurrentInputOmega() * 0.05;
    this.draw();
  },

  reset: function() {
    this.animAngle = 0;
    this.lastFrameTime = null;
    this.zoomScale = 1; this.panX = 0; this.panY = 0;
    document.getElementById('gt-play').textContent = '运行';
    document.getElementById('gt-play').classList.remove('running');
    this.running = false;
    if (this.animId) cancelAnimationFrame(this.animId);
    this.draw();
  },

  exportData: function() {},

  draw: function() {
    var canvas = document.getElementById('gt-canvas');
    if (!canvas) return;
    var info = CanvasUtil.setupHiDPI(canvas, canvas.parentElement);
    var ctx = info.ctx, w = info.w, h = info.h;
    CanvasUtil.fillPanelBackground(ctx, w, h);
    CanvasUtil.drawGrid(ctx, w, h, 40);

    ctx.save();
    ctx.translate(w / 2 + this.panX, h / 2 + this.panY + 10);
    ctx.scale(this.zoomScale, this.zoomScale);

    if (this.mode === 'fixed' && this.fixedResult) {
      this.drawFixedTrain(ctx);
    } else if (this.mode === 'planetary' && this.planetaryResult) {
      this.drawPlanetaryTrain(ctx);
    } else if (this.mode === 'mixed' && this.mixedResult) {
      this.drawMixedTrain(ctx);
    }

    ctx.restore();
    this.drawCurves();
  },

  drawFixedTrain: function(ctx) {
    var r = this.fixedResult;
    var x = -240;
    var cy = 0;
    var currentAngle = this.animAngle;

    for (var i = 0; i < r.pairs.length; i++) {
      var pair = r.pairs[i];
      var r1 = Math.max(34, pair.z1 * 1.05);
      var r2 = Math.max(38, pair.z2 * 1.05);
      var cx1 = x + r1;
      var cx2 = x + r1 + r2;
      var color1 = i % 2 === 0 ? '#6b93c8' : '#7ca69a';
      var color2 = i % 2 === 0 ? '#8ca4c9' : '#b28f67';

      this.drawGearBody(ctx, cx1, cy, r1, pair.z1, currentAngle, color1);
      this.drawGearBody(ctx, cx2, cy, r2, pair.z2, -currentAngle * pair.z1 / pair.z2, color2);
      this.drawShaftLine(ctx, cx1, cy, r1);
      this.drawShaftLine(ctx, cx2, cy, r2);
      if (this.getDisplayOption('gt-show-mesh', true)) {
        this.drawMeshLine(ctx, cx1, cy, r1, cx2, cy, r2);
      }

      ctx.fillStyle = '#475569';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('z' + (2 * i + 1), cx1, cy + r1 + 26);
      ctx.fillText('z' + (2 * i + 2), cx2, cy + r2 + 26);

      var dir1 = r.shaftDirs[i] > 0 ? '↻' : '↺';
      var dir2 = r.shaftDirs[i + 1] > 0 ? '↻' : '↺';
      ctx.fillStyle = '#2f9e83';
      ctx.font = '11px sans-serif';
      ctx.fillText('轴' + (i + 1) + ' ' + r.shaftSpeeds[i].toFixed(1) + ' ' + dir1, cx1, cy - r1 - 18);
      if (i === r.pairs.length - 1) {
        ctx.fillText('轴' + (i + 2) + ' ' + r.shaftSpeeds[i + 1].toFixed(1) + ' ' + dir2, cx2, cy - r2 - 18);
      }

      currentAngle = -currentAngle * pair.z1 / pair.z2;
      x = cx2 + 56;
    }
  },

  drawPlanetaryTrain: function(ctx) {
    var r = this.planetaryResult;
    var rs = Math.max(44, r.zs * 1.08);
    var rp = Math.max(26, r.zp * 1.02);
    var rr = Math.max(118, r.zr * 1.02);
    var centerDist = rs + rp;
    var sunAngle = this.animAngle;
    var carrierAngle = (r.omegaH || 0) / Math.max(Math.abs(r.omega || 1), 1) * this.animAngle;

    ctx.save();
    ctx.rotate(carrierAngle);
    this.drawInternalRing(ctx, 0, 0, rr, r.zr, '#b28f67');

    ctx.strokeStyle = '#6fae9e';
    ctx.lineWidth = 2;
    for (var i = 0; i < 3; i++) {
      var a = i * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * centerDist, Math.sin(a) * centerDist);
      ctx.stroke();
    }

    for (var j = 0; j < 3; j++) {
      var pa = j * Math.PI * 2 / 3;
      var px = Math.cos(pa) * centerDist;
      var py = Math.sin(pa) * centerDist;
      this.drawGearBody(ctx, px, py, rp, r.zp, -sunAngle * r.zs / r.zp, '#d6a84f');
      if (this.getDisplayOption('gt-show-mesh', true)) {
        this.drawMeshLine(ctx, 0, 0, rs, px, py, rp);
      }
    }
    ctx.restore();

    this.drawGearBody(ctx, 0, 0, rs, r.zs, sunAngle, '#5b8def');
    ctx.fillStyle = '#475569';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('太阳轮 zS=' + r.zs, 0, rs + 28);
    ctx.fillText('齿圈 zR=' + r.zr, 0, -rr - 18);
    ctx.fillText('系杆 H', 0, 18);
  },

  drawMixedTrain: function(ctx) {
    var r = this.mixedResult;
    var leftX = -210;
    var rightX = 120;
    var cy = 0;

    var r1 = Math.max(30, r.z1 * 0.95);
    var r2 = Math.max(34, r.z2 * 0.95);
    this.drawGearBody(ctx, leftX, cy, r1, r.z1, this.animAngle, '#6b93c8');
    this.drawGearBody(ctx, leftX + r1 + r2, cy, r2, r.z2, -this.animAngle * r.z1 / r.z2, '#8ca4c9');
    this.drawShaftLine(ctx, leftX, cy, r1);
    this.drawShaftLine(ctx, leftX + r1 + r2, cy, r2);

    var rs = Math.max(36, r.zs * 0.96);
    var rp = Math.max(22, r.zp * 0.92);
    var rr = Math.max(92, r.zr * 0.9);
    var centerDist = rs + rp;

    ctx.save();
    ctx.translate(rightX, cy);
    this.drawInternalRing(ctx, 0, 0, rr, r.zr, '#b28f67');
    this.drawGearBody(ctx, 0, 0, rs, r.zs, this.animAngle, '#5b8def');
    for (var i = 0; i < 3; i++) {
      var a = this.animAngle * 0.35 + i * Math.PI * 2 / 3;
      var px = Math.cos(a) * centerDist;
      var py = Math.sin(a) * centerDist;
      this.drawGearBody(ctx, px, py, rp, r.zp, -this.animAngle, '#d6a84f');
      if (this.getDisplayOption('gt-show-mesh', true)) {
        this.drawMeshLine(ctx, 0, 0, rs, px, py, rp);
      }
    }
    ctx.restore();

    ctx.fillStyle = '#475569';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('定轴部分', leftX + (r1 + r2) * 0.5, Math.max(r1, r2) + 34);
    ctx.fillText('行星部分', rightX, rr + 34);
  },

  drawCurves: function() {
    var canvas = document.getElementById('gt-curves');
    if (!canvas) return;
    var info = CanvasUtil.setupHiDPI(canvas, canvas.parentElement);
    var ctx = info.ctx, w = info.w, h = info.h;
    CanvasUtil.fillCurveBackground(ctx, w, h);

    if (this.mode === 'fixed' && this.fixedResult) {
      var series = this.fixedResult.shaftSpeeds.map(function(v) { return v; });
      CanvasUtil.drawCurveChart(ctx, w, h, [
        { data: series, color: '#5b8def', label: '各轴转速' }
      ], '轮系参数图');
    } else if (this.mode === 'planetary' && this.planetaryResult) {
      CanvasUtil.drawCurveChart(ctx, w, h, [
        { data: [Math.abs(this.planetaryResult.omegaS || 0), Math.abs(this.planetaryResult.omegaH || 0), Math.abs(this.planetaryResult.omegaR || 0)], color: '#4fa98f', label: '构件转速' }
      ], '轮系参数图');
    } else if (this.mode === 'mixed' && this.mixedResult) {
      CanvasUtil.drawCurveChart(ctx, w, h, [
        { data: [Math.abs(this.mixedResult.omega1 || 0), Math.abs(this.mixedResult.omega2 || 0), Math.abs(this.mixedResult.omegaH || 0)], color: '#c58a56', label: '关键转速' }
      ], '轮系参数图');
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('轮系参数图', w / 2, 24);
    }
  },

  drawShaftLine: function(ctx, cx, cy, r) {
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy - r - 24);
    ctx.lineTo(cx, cy + r + 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  },

  getDisplayOption: function(id, fallback) {
    var el = document.getElementById(id);
    return el ? el.checked : fallback;
  },

  drawReferenceCircles: function(ctx, cx, cy, gearData, colorBase) {
    ctx.save();
    if (this.getDisplayOption('gt-show-pitch', true)) {
      ctx.strokeStyle = this.withAlpha(colorBase, 0.55);
      ctx.lineWidth = 1;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, gearData.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.getDisplayOption('gt-show-base', true)) {
      ctx.strokeStyle = 'rgba(102, 118, 135, 0.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 4, 2, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, gearData.rb, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawMeshLine: function(ctx, x1, y1, r1, x2, y2, r2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;
    var start = { x: x1 + dx / len * r1 * 0.76 + nx * 14, y: y1 + dy / len * r1 * 0.76 + ny * 14 };
    var end = { x: x2 - dx / len * r2 * 0.76 + nx * 14, y: y2 - dy / len * r2 * 0.76 + ny * 14 };
    var mx = (start.x + end.x) / 2;
    var my = (start.y + end.y) / 2;
    ctx.save();
    ctx.strokeStyle = '#6889a3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.fillStyle = '#6889a3';
    ctx.beginPath();
    ctx.arc(mx, my, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px sans-serif';
    ctx.fillText('啮合点', mx + 8, my - 7);
    ctx.restore();
  },

  drawInternalRing: function(ctx, cx, cy, r, z, colorBase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = this.withAlpha(colorBase, 0.9);
    ctx.fillStyle = this.withAlpha(colorBase, 0.12);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 18, 0, Math.PI * 2);
    ctx.arc(0, 0, r - 14, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.stroke();
    ctx.strokeStyle = this.withAlpha(colorBase, 0.38);
    ctx.lineWidth = 1;
    for (var i = 0; i < z; i++) {
      var a = i * Math.PI * 2 / z;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 15), Math.sin(a) * (r - 15));
      ctx.lineTo(Math.cos(a) * (r - 27), Math.sin(a) * (r - 27));
      ctx.stroke();
    }
    ctx.restore();
  },

  drawGearBody: function(ctx, cx, cy, r, z, rotation, colorBase) {
    var alpha = MechMath.deg2rad(20);
    var m = r / (z / 2);
    var gear = this.analyzeGear(m, z, alpha);
    var gearData = this.generateGearProfile(gear, alpha);
    var colors = this.getGearColors(colorBase);
    if (this.getDisplayOption('gt-show-teeth', true)) {
      this.drawGearRefined(ctx, cx, cy, gearData, rotation, colors[0], colors[1], colorBase);
    } else {
      this.drawGearDisk(ctx, cx, cy, gearData, colorBase);
    }
    this.drawReferenceCircles(ctx, cx, cy, gearData, colorBase);
  },

  analyzeGear: function(m, z, alpha) {
    var r = m * z / 2;
    var rb = r * Math.cos(alpha);
    var ra = Math.max(rb + 0.35 * m, m * (z / 2 + 1));
    var rf = Math.max(0.25 * m, m * (z / 2 - 1.25));
    return { z: z, r: r, rb: rb, ra: ra, rf: rf, x: 0, undercut: false, undercutFactor: 0 };
  },

  generateGearProfile: function(gear, alpha) {
    var z = gear.z;
    var r = gear.r;
    var rb = gear.rb;
    var ra = gear.ra;
    var rf = gear.rf;
    var pAngle = 2 * Math.PI / z;
    var halfToothAngle = Math.PI / (2 * z);
    var invAlpha = Math.tan(alpha) - alpha;
    var toothThickHalf = Math.max(halfToothAngle * 0.55, Math.PI / (2 * z) + invAlpha);
    var profile = [];
    var steps = 24;
    var flankStart = Math.max(rb, rf);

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
      z: z, r: r, rb: rb, ra: ra, rf: rf,
      profile: profile
    };
  },

  drawGearDisk: function(ctx, cx, cy, gearData, colorBase) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, gearData.ra, 0, Math.PI * 2);
    ctx.fillStyle = this.withAlpha(colorBase, 0.16);
    ctx.strokeStyle = this.withAlpha(colorBase, 0.86);
    ctx.lineWidth = 1.2;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, gearData.rf * 0.24), 0, Math.PI * 2);
    ctx.fillStyle = this.withAlpha(colorBase, 0.9);
    ctx.fill();
    ctx.restore();
  },

  drawGearRefined: function(ctx, cx, cy, gearData, rotation, baseColor, highlightColor, strokeColor) {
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
        if (first) {
          ctx.moveTo(pts[i].x, pts[i].y);
          first = false;
        } else {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
      }
    }
    ctx.closePath();

    var grad = ctx.createRadialGradient(0, 0, gearData.rf * 0.34, 0, 0, gearData.ra);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(0.6, highlightColor);
    grad.addColorStop(1, baseColor);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = this.withAlpha(strokeColor || '#6889a3', 0.88);
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(6, gearData.rf * 0.28), 0, Math.PI * 2);
    ctx.fillStyle = this.withAlpha(strokeColor || '#6889a3', 0.85);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = this.withAlpha(strokeColor || '#6889a3', 0.55);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.max(10, gearData.rf * 0.55), 0);
    ctx.stroke();

    ctx.restore();
  },

  getGearColors: function(colorBase) {
    var map = {
      '#6b93c8': ['rgba(104,137,163,0.16)', 'rgba(136,166,188,0.34)'],
      '#8ca4c9': ['rgba(120,145,170,0.15)', 'rgba(151,174,196,0.32)'],
      '#7ca69a': ['rgba(111,158,142,0.15)', 'rgba(143,181,168,0.32)'],
      '#b28f67': ['rgba(184,162,137,0.16)', 'rgba(205,184,158,0.34)'],
      '#d6a84f': ['rgba(190,151,88,0.16)', 'rgba(214,178,115,0.34)'],
      '#5b8def': ['rgba(104,137,163,0.17)', 'rgba(136,166,188,0.36)']
    };
    return map[colorBase] || ['rgba(104,137,163,0.16)', 'rgba(136,166,188,0.34)'];
  },

  withAlpha: function(hex, alpha) {
    var map = {
      '#6b93c8': [107, 147, 200],
      '#8ca4c9': [140, 164, 201],
      '#7ca69a': [124, 166, 154],
      '#b28f67': [178, 143, 103],
      '#d6a84f': [214, 168, 79],
      '#5b8def': [91, 141, 239],
      '#6889a3': [104, 137, 163]
    };
    var rgb = map[hex] || [104, 137, 163];
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha + ')';
  }
};
