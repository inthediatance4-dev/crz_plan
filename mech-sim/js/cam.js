﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿var CamMech = {
  running: false,
  animId: null,
  camAngle: 0,
  sHistory: [],
  vHistory: [],
  aHistory: [],
  jHistory: [],
  zoomScale: 1,
  panX: 0,
  panY: 0,
  minR0Result: null,
  offsetOptData: null,

  init: function() {
    var self = this;
    var ids = ['cam-r0', 'cam-phi1', 'cam-phi2', 'cam-phi3', 'cam-h', 'cam-omega', 'cam-offset', 'cam-roller-r', 'cam-allow-alpha'];
    ids.forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.updateAnalysis();
        if (!self.running) self.draw();
      });
    });
    document.getElementById('cam-rise').addEventListener('change', function() { self.updateAnalysis(); if (!self.running) self.draw(); });
    document.getElementById('cam-return').addEventListener('change', function() { self.updateAnalysis(); if (!self.running) self.draw(); });
    document.getElementById('cam-show-compare').addEventListener('change', function() { self.drawCurves(); });
    document.getElementById('cam-find-minr0').addEventListener('click', function() { self.findMinR0(); });
    document.getElementById('cam-apply-minr0').addEventListener('click', function() { self.applyMinR0(); });
    document.getElementById('cam-offset-analyze').addEventListener('click', function() { self.analyzeOffset(); });
    document.getElementById('cam-roller-check').addEventListener('click', function() { self.checkRoller(); });
    document.getElementById('cam-export-curves').addEventListener('click', function() { self.exportCurves(); });
    document.getElementById('cam-export-params').addEventListener('click', function() { self.exportParams(); });
    document.getElementById('cam-play').addEventListener('click', function() { self.toggleRun(); });
    document.getElementById('cam-step').addEventListener('click', function() { self.stepForward(); });
    document.getElementById('cam-reset').addEventListener('click', function() { self.reset(); });

    var camCanvas = document.getElementById('cam-canvas');
    camCanvas.addEventListener('wheel', function(e) {
      e.preventDefault();
      var delta = e.deltaY > 0 ? 0.9 : 1.1;
      var rect = camCanvas.getBoundingClientRect();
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

    var camCanvas = document.getElementById('cam-canvas');
    camCanvas.addEventListener('mousedown', function(e) {
      if (e.button === 1) {
        e.preventDefault();
        self.panning = true;
        self.panStartX = e.clientX;
        self.panStartY = e.clientY;
        self.panStartPanX = self.panX;
        self.panStartPanY = self.panY;
        camCanvas.style.cursor = 'move';
      }
    });
    camCanvas.addEventListener('mousemove', function(e) {
      if (self.panning) {
        self.panX = self.panStartPanX + (e.clientX - self.panStartX);
        self.panY = self.panStartPanY + (e.clientY - self.panStartY);
        if (!self.running) self.draw();
      }
    });
    camCanvas.addEventListener('mouseup', function(e) {
      if (self.panning) { self.panning = false; camCanvas.style.cursor = 'default'; }
    });
    camCanvas.addEventListener('mouseleave', function() {
      if (self.panning) { self.panning = false; camCanvas.style.cursor = 'default'; }
    });

    this.updateAnalysis();
    this.draw();
  },

  getParams: function() {
    return {
      r0: parseFloat(document.getElementById('cam-r0').value),
      phi1: MechMath.deg2rad(parseFloat(document.getElementById('cam-phi1').value)),
      phi2: MechMath.deg2rad(parseFloat(document.getElementById('cam-phi2').value)),
      phi3: MechMath.deg2rad(parseFloat(document.getElementById('cam-phi3').value)),
      h: parseFloat(document.getElementById('cam-h').value),
      riseLaw: document.getElementById('cam-rise').value,
      returnLaw: document.getElementById('cam-return').value,
      omega: parseFloat(document.getElementById('cam-omega').value),
      e: parseFloat(document.getElementById('cam-offset').value),
      rr: parseFloat(document.getElementById('cam-roller-r').value)
    };
  },

  updateAnalysis: function() {
    var p = this.getParams();
    var maxAlpha = 0, maxV = 0, maxA = 0;
    this.sHistory = []; this.vHistory = []; this.aHistory = []; this.jHistory = [];

    for (var deg = 0; deg < 360; deg++) {
      var phi = deg * Math.PI / 180;
      var motion = MechMath.camDisplacement(phi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);
      this.sHistory.push(motion.s);
      this.vHistory.push(motion.v);
      this.aHistory.push(motion.a);
      this.jHistory.push(motion.j);
      if (Math.abs(motion.v) > maxV) maxV = Math.abs(motion.v);
      if (Math.abs(motion.a) > maxA) maxA = Math.abs(motion.a);
      var rCam = p.r0 + motion.s;
      if (rCam > 0 && motion.v !== 0) {
        var alpha = Math.abs(Math.atan2(motion.v - p.e, rCam));
        if (alpha > maxAlpha) maxAlpha = alpha;
      }
    }
document.getElementById('cam-alpha-max').textContent = MechMath.rad2deg(maxAlpha).toFixed(1) + '°';
    document.getElementById('cam-vmax').textContent = maxV.toFixed(2);
    document.getElementById('cam-amax').textContent = maxA.toFixed(2);
  },

  draw: function() {
    var canvas = document.getElementById('cam-canvas');
    var container = canvas.parentElement;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    var ctx = info.ctx, w = info.w, h = info.h;

    CanvasUtil.fillPanelBackground(ctx, w, h);
    CanvasUtil.drawGrid(ctx, w, h, 40);

    var p = this.getParams();
    var maxR = p.r0 + p.h + 20;
    var baseScale = Math.min(w, h) * 0.3 / maxR;
    var scale = baseScale * this.zoomScale;
    var cx = w / 2 + this.panX;
    var cy = h / 2 + this.panY;

    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, p.r0 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    var camPoints = [];
    for (var deg = 0; deg < 360; deg++) {
      var phi = deg * Math.PI / 180;
      var motion = MechMath.camDisplacement(phi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);
      var r = p.r0 + motion.s;
      var drawAngle = phi - this.camAngle;
      var px = cx + r * scale * Math.cos(-drawAngle + Math.PI / 2);
      var py = cy - r * scale * Math.sin(-drawAngle + Math.PI / 2);
      camPoints.push({ x: px, y: py });
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 4;

    var camGrad = ctx.createRadialGradient(cx - 10, cy - 10, p.r0 * scale * 0.3, cx, cy, (p.r0 + p.h) * scale);
    camGrad.addColorStop(0, '#6a7a8a');
    camGrad.addColorStop(0.3, '#5a6a7a');
    camGrad.addColorStop(0.6, '#4a5a6a');
    camGrad.addColorStop(1, '#3a4a5a');
    ctx.beginPath();
    ctx.moveTo(camPoints[0].x, camPoints[0].y);
    for (var i = 1; i < camPoints.length; i++) ctx.lineTo(camPoints[i].x, camPoints[i].y);
    ctx.closePath();
    ctx.fillStyle = camGrad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(180,190,200,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(camPoints[0].x, camPoints[0].y);
    for (var i2 = 1; i2 < camPoints.length; i2++) ctx.lineTo(camPoints[i2].x, camPoints[i2].y);
    ctx.closePath();
    ctx.clip();

    var shineGrad = ctx.createLinearGradient(cx - (p.r0 + p.h) * scale, cy - (p.r0 + p.h) * scale,
      cx + (p.r0 + p.h) * scale, cy + (p.r0 + p.h) * scale);
    shineGrad.addColorStop(0, 'rgba(255,255,255,0.1)');
    shineGrad.addColorStop(0.3, 'rgba(255,255,255,0.02)');
    shineGrad.addColorStop(0.5, 'rgba(255,255,255,0.07)');
    shineGrad.addColorStop(0.7, 'rgba(255,255,255,0.01)');
    shineGrad.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = shineGrad;
    ctx.fillRect(cx - (p.r0 + p.h) * scale, cy - (p.r0 + p.h) * scale, (p.r0 + p.h) * scale * 2, (p.r0 + p.h) * scale * 2);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = '#a0aab4';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    var arrowAngle = -this.camAngle + Math.PI / 2;
    ctx.lineTo(cx + 18 * Math.cos(arrowAngle), cy - 18 * Math.sin(arrowAngle));
    ctx.stroke();
    ctx.restore();

    CanvasUtil.drawRealPin(ctx, cx, cy, 8, 3);

    var curPhi = this.camAngle % (Math.PI * 2);
    if (curPhi < 0) curPhi += Math.PI * 2;
    var curMotion = MechMath.camDisplacement(curPhi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);

    var followerX = cx;
    var followerBottom = cy - (p.r0 + curMotion.s) * scale;
    var followerTop = cy - (p.r0 + p.h + 50) * scale;

    var guideTop = cy - (p.r0 + p.h + 55) * scale;
    var guideBottom = cy - (p.r0 - 10) * scale;
    var guideW = 20;
    ctx.save();
    var guideGrad = CanvasUtil._metalGrad(ctx, followerX - guideW / 2, guideTop, followerX + guideW / 2, guideTop, 55, 60, 70);
    ctx.fillStyle = guideGrad;
    ctx.fillRect(followerX - guideW / 2, guideTop, guideW, guideBottom - guideTop);
    ctx.strokeStyle = 'rgba(120,130,140,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(followerX - guideW / 2, guideTop, guideW, guideBottom - guideTop);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(followerX - guideW / 2 + 3, guideTop, guideW - 6, guideBottom - guideTop);
    ctx.restore();

    var followerW = 14;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    var fGrad = CanvasUtil._metalGrad(ctx, followerX - followerW / 2, followerTop, followerX + followerW / 2, followerTop, 75, 85, 105);
    ctx.fillStyle = fGrad;
    ctx.fillRect(followerX - followerW / 2, followerTop, followerW, followerBottom - followerTop + 8);
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(180,190,200,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(followerX - followerW / 2, followerTop, followerW, followerBottom - followerTop + 8);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(followerX - followerW / 2 + 2, followerTop, followerW - 4, (followerBottom - followerTop + 8) * 0.3);

    var rollerR = 6;
    var rollerGrad = ctx.createRadialGradient(followerX - 1, followerBottom + 4, 0, followerX, followerBottom + 4, rollerR);
    rollerGrad.addColorStop(0, '#c0c8d0');
    rollerGrad.addColorStop(0.5, '#909898');
    rollerGrad.addColorStop(1, '#606870');
    ctx.beginPath();
    ctx.arc(followerX, followerBottom + 4, rollerR, 0, Math.PI * 2);
    ctx.fillStyle = rollerGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,60,0.5)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.restore();

    var springTop = followerTop - 5;
    var springBottom = cy - (p.r0 + p.h + 50) * scale - 20;
    var springX = followerX + followerW / 2 + 8;
    var springCoils = 6;
    var springAmp = 6;
    ctx.save();
    ctx.strokeStyle = '#90a0b0';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(springX, springTop);
    var springLen = springTop - springBottom;
    for (var sc = 0; sc < springCoils; sc++) {
      var sy1 = springTop - (springLen * (sc + 0.25)) / springCoils;
      var sy2 = springTop - (springLen * (sc + 0.75)) / springCoils;
      ctx.lineTo(springX + springAmp, sy1);
      ctx.lineTo(springX - springAmp, sy2);
    }
    ctx.lineTo(springX, springBottom);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = '#c8d0d8'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('基圆 r₀=' + p.r0, cx, cy + p.r0 * scale + 18);
    ctx.fillText('行程 h=' + p.h, cx + (p.r0 + p.h / 2) * scale + 25, cy - (p.r0 + curMotion.s) * scale);

    if (document.getElementById('cam-show-pressure').checked) {
      var rCam = p.r0 + curMotion.s;
      if (rCam > 0 && Math.abs(curMotion.v) > 0.001) {
        var curAlpha = Math.abs(Math.atan2(curMotion.v, rCam));
    document.getElementById('cam-cur-alpha').textContent = MechMath.rad2deg(curAlpha).toFixed(1) + '°';

        var followerAngle = Math.PI / 2;
        var pressureStart = followerAngle;
        var pressureEnd = followerAngle + curAlpha;
        CanvasUtil.drawAngleArc(ctx, cx, cy - (p.r0 + curMotion.s) * scale, 20,
          pressureStart, pressureEnd, '#f87171',
      'α=' + MechMath.rad2deg(curAlpha).toFixed(1) + '°');
      } else {
      document.getElementById('cam-cur-alpha').textContent = '0°';
      }
    }
    ctx.restore();

    this.drawCurves();
  },

  drawCurves: function() {
    var canvas = document.getElementById('cam-curves');
    if (!canvas) return;
    var info = CanvasUtil.setupHiDPI(canvas, canvas.parentElement);
    var ctx = info.ctx, w = info.w, h = info.h;
    var compare = document.getElementById('cam-show-compare');
    if (compare && compare.checked) {
      CanvasUtil.drawCurveChart(ctx, w, h, [
        { data: this.vHistory, color: '#2563eb', label: '速度 v' },
        { data: this.aHistory, color: '#f97316', label: '加速度 a' },
        { data: this.jHistory, color: '#16a34a', label: '跃度 j' }
      ], 'v / a / j 对比');
    } else {
      CanvasUtil.drawCurveChart(ctx, w, h, [
        { data: this.sHistory, color: '#4fa98f', label: '位移 s' },
        { data: this.vHistory, color: '#5b8def', label: '速度 v' },
        { data: this.aHistory, color: '#d66a57', label: '加速度 a' }
      ], '从动件运动规律');
    }
  },

  toggleRun: function() {
    this.running = !this.running;
    var btn = document.getElementById('cam-play');
    if (this.running) {
      btn.textContent = '暂停';
      btn.classList.add('running');
      this.animate();
    } else {
      btn.textContent = '运行';
      btn.classList.remove('running');
      if (this.animId) cancelAnimationFrame(this.animId);
    }
  },

  animate: function() {
    if (!this.running) return;
    var p = this.getParams();
    this.camAngle += p.omega * 0.016;
    this.draw();
    var self = this;
    this.animId = requestAnimationFrame(function() { self.animate(); });
  },

  stepForward: function() {
    var p = this.getParams();
    this.camAngle += p.omega * 0.03;
    this.draw();
  },

  reset: function() {
    this.running = false;
    this.camAngle = 0;
    if (this.animId) cancelAnimationFrame(this.animId);
    var btn = document.getElementById('cam-play');
    if (btn) {
      btn.textContent = '运行';
      btn.classList.remove('running');
    }
    this.draw();
  },

  findMinR0: function() {
    var p = this.getParams();
    var allowAlpha = MechMath.deg2rad(parseFloat(document.getElementById('cam-allow-alpha').value));
    var lo = 10, hi = 200;
    for (var iter = 0; iter < 50; iter++) {
      var mid = (lo + hi) / 2;
      var maxAlpha = 0;
      for (var deg = 0; deg < 360; deg++) {
        var phi = deg * Math.PI / 180;
        var motion = MechMath.camDisplacement(phi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);
        var rCam = mid + motion.s;
        if (rCam > 0 && motion.v !== 0) {
          var alpha = Math.abs(Math.atan2(motion.v - p.e, rCam));
          if (alpha > maxAlpha) maxAlpha = alpha;
        }
      }
      if (maxAlpha > allowAlpha) lo = mid;
      else hi = mid;
    }
    this.minR0Result = Math.ceil(hi * 10) / 10;
    document.getElementById('cam-minr0-result').textContent = 'r0min = ' + this.minR0Result.toFixed(1);
    document.getElementById('cam-minr0-result').style.color = '#34d399';
  },

  applyMinR0: function() {
    if (!this.minR0Result) return;
    var el = document.getElementById('cam-r0');
    el.value = this.minR0Result;
    var valEl = document.getElementById('cam-r0-val');
    valEl.textContent = this.minR0Result.toFixed(0);
    this.updateAnalysis();
    this.draw();
  },

  analyzeOffset: function() {
    var p = this.getParams();
    var allowAlpha = MechMath.deg2rad(parseFloat(document.getElementById('cam-allow-alpha').value));
    var bestE = 0, bestR0 = 200;
    for (var eTest = -30; eTest <= 30; eTest += 1) {
      var lo = 10, hi = 200;
      for (var iter = 0; iter < 30; iter++) {
        var mid = (lo + hi) / 2;
        var maxAlpha = 0;
        for (var deg = 0; deg < 360; deg += 2) {
          var phi = deg * Math.PI / 180;
          var motion = MechMath.camDisplacement(phi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);
          var rCam = mid + motion.s;
          if (rCam > 0 && motion.v !== 0) {
            var alpha = Math.abs(Math.atan2(motion.v - eTest, rCam));
            if (alpha > maxAlpha) maxAlpha = alpha;
          }
        }
        if (maxAlpha > allowAlpha) lo = mid;
        else hi = mid;
      }
      if (hi < bestR0) { bestR0 = hi; bestE = eTest; }
    }
    var result = '最优偏置 e=' + bestE + ', 对应最小r0=' + bestR0.toFixed(1);
    if (bestE !== 0) result += ' (正偏置可减小推程压力角)';
    else result += ' (零偏置最优)';
    document.getElementById('cam-offset-result').textContent = result;
    document.getElementById('cam-offset-result').style.color = '#34d399';
  },

  checkRoller: function() {
    var p = this.getParams();
    var minRadius = Infinity;
    for (var deg = 0; deg < 360; deg++) {
      var phi = deg * Math.PI / 180;
      var motion = MechMath.camDisplacement(phi, p.phi1, p.phi2, p.phi3, p.h, p.riseLaw, p.returnLaw);
      var rCam = p.r0 + motion.s;
      var ds = motion.v;
      var dds = motion.a;
      var denom = Math.pow(rCam * rCam + ds * ds, 1.5);
      if (denom > 0.001) {
        var rho = (rCam * rCam + ds * ds) / Math.max(Math.abs(rCam * rCam + 2 * ds * ds - rCam * dds), 0.001);
        if (rho < minRadius) minRadius = rho;
      }
    }
    var resultEl = document.getElementById('cam-roller-result');
    if (p.rr > minRadius) {
      resultEl.textContent = '滚子半径过大! 实际轮廓最小曲率半径ρ=' + minRadius.toFixed(1) + ' < rr=' + p.rr + '，会产生根切/变尖';
      resultEl.style.color = '#f87171';
    } else if (p.rr > minRadius * 0.8) {
      resultEl.textContent = '接近根切! ρmin=' + minRadius.toFixed(1) + ', rr=' + p.rr + '，建议减小滚子半径';
      resultEl.style.color = '#fbbf24';
    } else {
      resultEl.textContent = '安全: ρmin=' + minRadius.toFixed(1) + ', rr=' + p.rr + '，无根切/变尖风险';
      resultEl.style.color = '#34d399';
    }
  },

  exportCurves: function() {
    if (!this.sHistory.length) return;
    var lines = ['角度(°),位移s,速度v,加速度a,跃度j'];
    for (var i = 0; i < this.sHistory.length; i++) {
      lines.push(i + ',' + this.sHistory[i].toFixed(4) + ',' + this.vHistory[i].toFixed(4) + ',' + this.aHistory[i].toFixed(4) + ',' + this.jHistory[i].toFixed(4));
    }
    var BOM = '\uFEFF';
    var blob = new Blob([BOM + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'cam_curves.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  exportParams: function() {
    var p = this.getParams();
    var lines = [
      '参数,值',
      '基圆半径r0,' + p.r0,
      '推程角φ1(°),' + MechMath.rad2deg(p.phi1).toFixed(0),
      '远休止角φ2(°),' + MechMath.rad2deg(p.phi2).toFixed(0),
      '回程角φ3(°),' + MechMath.rad2deg(p.phi3).toFixed(0),
      '行程h,' + p.h,
      '偏置e,' + p.e,
      '滚子半径rr,' + p.rr,
      '推程规律,' + p.riseLaw,
      '回程规律,' + p.returnLaw,
      '最大压力角(°),' + document.getElementById('cam-alpha-max').textContent,
      '最大速度,' + document.getElementById('cam-vmax').textContent,
      '最大加速度,' + document.getElementById('cam-amax').textContent
    ];
    var BOM = '\uFEFF';
    var blob = new Blob([BOM + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'cam_params.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
