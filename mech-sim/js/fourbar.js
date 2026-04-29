﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿var FourBar = {
  running: false,
  animId: null,
  theta: 51.53 * Math.PI / 180,
  driverGearAngle: 0,
  zoomScale: 1,
  panX: 0,
  panY: 0,
  showGrid: true,
  showAnnotations: true,
  tracePoints: [],
  gammaHistory: [],
  angleHistory: [],
  velocityHistory: [],
  dragging: false,
  scale: 1,
  ox: 0,
  oy: 0,
  synthResult: null,

  init: function() {
    var self = this;
    var ids = ['fb-l1', 'fb-l2', 'fb-l3', 'fb-l4', 'fb-omega'];
    ids.forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.tracePoints = [];
        self.couplerTracePoints = [];
        self.updateGearRatio();
        try {
          self.updateAnalysis();
        } catch (err) {
          console.error('FourBar.updateAnalysis failed during input:', err);
        }
        if (!self.running) self.draw();
      });
    });

    var gearIds = ['fb-gz1', 'fb-gz2', 'fb-gm', 'fb-gomega'];
    gearIds.forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
        self.tracePoints = [];
        self.couplerTracePoints = [];
        self.updateGearRatio();
        if (!self.running) self.draw();
      });
    });

    document.getElementById('fb-gear-drive').addEventListener('change', function() {
      self.tracePoints = [];
      self.couplerTracePoints = [];
      self.updateGearRatio();
      if (!self.running) self.draw();
      self.syncWorkbenchUI();
      var gearSection = document.getElementById('fb-gear-section');
      if (gearSection) gearSection.style.display = this.checked ? '' : 'none';
    });

    document.getElementById('fb-play').addEventListener('click', function() { self.toggleRun(); });
    document.getElementById('fb-step').addEventListener('click', function() { self.stepForward(); });
    document.getElementById('fb-reset').addEventListener('click', function() { self.reset(); });

    var canvas = document.getElementById('fb-canvas');
    canvas.addEventListener('mousedown', function(e) { if(e.button===1) e.preventDefault(); self.onMouseDown(e); });
    canvas.addEventListener('mousemove', function(e) { self.onMouseMove(e); });
    canvas.addEventListener('mouseup', function(e) { self.onMouseUp(e); });
    canvas.addEventListener('mouseleave', function(e) { self.onMouseUp(e); });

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

    document.getElementById('fb-dead-demo').addEventListener('click', function() { self.deadPointDemo(); });
    document.getElementById('fb-export').addEventListener('click', function() { self.exportData(); });

    ['fb-show-vel-polygon', 'fb-show-acc-polygon'].forEach(function(id) {
      document.getElementById(id).addEventListener('change', function() {
        if (!self.running) self.draw();
      });
    });

    document.getElementById('fb-synth-solve').addEventListener('click', function() { self.solveSynthesis(); });
    document.getElementById('fb-synth-apply').addEventListener('click', function() { self.applySynthesis(); });
    document.getElementById('fb-synth-clear').addEventListener('click', function() { self.clearSynthesis(); });

    ['fb-sp1x','fb-sp1y','fb-sp1a','fb-sp2x','fb-sp2y','fb-sp2a','fb-sp3x','fb-sp3y','fb-sp3a',
     'fb-sb-locx','fb-sb-locy','fb-sc-locx','fb-sc-locy'].forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + '-val');
      el.addEventListener('input', function() {
        valEl.textContent = parseFloat(el.value).toFixed(el.step && el.step < 1 ? 1 : 0);
      });
    });

    document.querySelectorAll('[data-fb-exam]').forEach(function(btn) {
      btn.addEventListener('click', function() { self.loadExam(parseInt(this.getAttribute('data-fb-exam'))); });
    });

    this.updateGearRatio();
    try {
      this.updateAnalysis();
    } catch (err) {
      console.error('FourBar.updateAnalysis failed during init:', err);
    }
    this.draw();
  },

  updateGearRatio: function() {
    var z1 = parseInt(document.getElementById('fb-gz1').value);
    var z2 = parseInt(document.getElementById('fb-gz2').value);
    var ratio = z2 / z1;
    document.getElementById('fb-gear-ratio').textContent = ratio.toFixed(3);

    var gp = this.getGearParams();
    if (gp.enabled) {
      var omega1 = gp.omega1;
      var omega2 = omega1 / ratio;
      document.getElementById('fb-crank-omega').textContent = MechMath.rad2deg(omega2).toFixed(2);
    } else {
      document.getElementById('fb-crank-omega').textContent = parseFloat(document.getElementById('fb-omega').value).toFixed(2);
    }
  },

  getParams: function() {
    return {
      l1: parseFloat(document.getElementById('fb-l1').value),
      l2: parseFloat(document.getElementById('fb-l2').value),
      l3: parseFloat(document.getElementById('fb-l3').value),
      l4: parseFloat(document.getElementById('fb-l4').value),
      omega: MechMath.deg2rad(parseFloat(document.getElementById('fb-omega').value))
    };
  },

  getGearParams: function() {
    return {
      enabled: document.getElementById('fb-gear-drive').checked,
      z1: parseInt(document.getElementById('fb-gz1').value),
      z2: parseInt(document.getElementById('fb-gz2').value),
      m: parseFloat(document.getElementById('fb-gm').value),
      omega1: MechMath.deg2rad(parseFloat(document.getElementById('fb-gomega').value))
    };
  },

  onMouseDown: function(e) {
    if (e.button === 1) {
      e.preventDefault();
      this.panning = true;
      this.panStartX = e.clientX;
      this.panStartY = e.clientY;
      this.panStartPanX = this.panX;
      this.panStartPanY = this.panY;
      document.getElementById('fb-canvas').style.cursor = 'move';
      return;
    }
    if (this.running) return;
    var canvas = document.getElementById('fb-canvas');
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;

    var p = this.getParams();
    var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, this.theta);
    if (!pos) return;

    var Bx = this.ox + pos.B.x * this.scale;
    var By = this.oy - pos.B.y * this.scale;
    var dist = Math.sqrt((mx - Bx) * (mx - Bx) + (my - By) * (my - By));
    if (dist < 25) {
      this.dragging = true;
      canvas.style.cursor = 'grabbing';
    }
  },

  onMouseMove: function(e) {
    if (this.panning) {
      this.panX = this.panStartPanX + (e.clientX - this.panStartX);
      this.panY = this.panStartPanY + (e.clientY - this.panStartY);
      if (!this.running) this.draw();
      return;
    }
    if (!this.dragging) {
      var canvas = document.getElementById('fb-canvas');
      var p = this.getParams();
      var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, this.theta);
      if (pos) {
        var Bx = this.ox + pos.B.x * this.scale;
        var By = this.oy - pos.B.y * this.scale;
        var rect = canvas.getBoundingClientRect();
        var mx = e.clientX - rect.left;
        var my = e.clientY - rect.top;
        var dist = Math.sqrt((mx - Bx) * (mx - Bx) + (my - By) * (my - By));
        canvas.style.cursor = dist < 25 ? 'grab' : 'default';
      }
      return;
    }

    var canvas = document.getElementById('fb-canvas');
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;

    var dx = mx - this.ox;
    var dy = -(my - this.oy);
    this.theta = Math.atan2(dy, dx);
    if (this.theta < 0) this.theta += Math.PI * 2;

    var gp = this.getGearParams();
    if (gp.enabled) {
      this.driverGearAngle = -this.theta * gp.z2 / gp.z1;
      if (this.driverGearAngle < 0) this.driverGearAngle += Math.PI * 2;
    }

    this.tracePoints = [];
    this.draw();
  },

  onMouseUp: function(e) {
    if (this.panning) {
      this.panning = false;
      document.getElementById('fb-canvas').style.cursor = 'default';
      return;
    }
    if (this.dragging) {
      this.dragging = false;
      document.getElementById('fb-canvas').style.cursor = 'default';
    }
  },

  updateAnalysis: function() {
    var p = this.getParams();
    var type = MechMath.fourBarType(p.l1, p.l2, p.l3, p.l4);
    document.getElementById('fb-type').textContent = type;

    var minGamma = Infinity;
    var maxTheta3 = -Infinity, minTheta3 = Infinity;
    var extremeCrankAngle1 = 0, extremeCrankAngle2 = 0;

    for (var deg = 0; deg < 360; deg += 0.5) {
      var th = deg * Math.PI / 180;
      var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, th);
      if (pos) {
        var gDeg = MechMath.rad2deg(pos.gamma);
        if (gDeg < minGamma) minGamma = gDeg;

        var theta3Deg = MechMath.rad2deg(pos.theta3);
        if (theta3Deg > maxTheta3) {
          maxTheta3 = theta3Deg;
          extremeCrankAngle1 = th;
        }
        if (theta3Deg < minTheta3) {
          minTheta3 = theta3Deg;
          extremeCrankAngle2 = th;
        }
      }
    }

    document.getElementById('fb-gamma-min').textContent = minGamma < Infinity ? minGamma.toFixed(1) + '°' : '--';

    var deltaAngle = Math.abs(extremeCrankAngle1 - extremeCrankAngle2);
    deltaAngle = deltaAngle * 180 / Math.PI;
    if (deltaAngle > 180) deltaAngle = 360 - deltaAngle;
    var poleAngle = deltaAngle;

    document.getElementById('fb-theta').textContent = poleAngle.toFixed(1) + '°';
    var K = poleAngle > 0.01 ? (180 + poleAngle) / (180 - poleAngle) : 1;
    document.getElementById('fb-k').textContent = K.toFixed(3);

    this.extremeCrankAngle1 = extremeCrankAngle1;
    this.extremeCrankAngle2 = extremeCrankAngle2;
    this.poleAngle = poleAngle;

    this.computeCurves();
  },

  computeCurves: function() {
    var p = this.getParams();
    this.gammaHistory = []; this.angleHistory = []; this.velocityHistory = [];
    for (var deg = 0; deg < 360; deg++) {
      var th = deg * Math.PI / 180;
      var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, th);
      if (pos) {
        this.gammaHistory.push(MechMath.rad2deg(pos.gamma));
        this.angleHistory.push(MechMath.rad2deg(pos.theta3));
        var vel = MechMath.fourBarVelocity(p.l1, p.l2, p.l3, p.l4, th, p.omega);
        this.velocityHistory.push(vel ? vel.omega3 : 0);
      } else {
        this.gammaHistory.push(0); this.angleHistory.push(0); this.velocityHistory.push(0);
      }
    }
  },

  drawSmallGear: function(ctx, cx, cy, z, m, rotation, scale, colorBase) {
    var r = m * z / 2;
    var rb = r * Math.cos(MechMath.deg2rad(20));
    var ra = r + m;
    var rf = r - 1.25 * m;
    var pAngle = 2 * Math.PI / z;
    var invAlpha = Math.tan(MechMath.deg2rad(20)) - MechMath.deg2rad(20);
    var toothThickHalf = Math.PI / (2 * z) + invAlpha;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    ctx.beginPath();
    var first = true;
    for (var t = 0; t < z; t++) {
      var toothCenter = t * pAngle;
      var steps = 12;
      var rightPts = [];
      for (var i = 0; i <= steps; i++) {
        var rPt = rf + (ra - rf) * i / steps;
        if (rPt < rb) continue;
        var invTheta = Math.sqrt(rPt * rPt / (rb * rb) - 1);
        var thetaInv = invTheta - Math.atan(invTheta);
        var angle = toothCenter + toothThickHalf - thetaInv;
        rightPts.push({ x: rPt * Math.cos(angle) * scale, y: rPt * Math.sin(angle) * scale });
      }

      var tipStart = rightPts.length > 0 ? Math.atan2(rightPts[rightPts.length - 1].y, rightPts[rightPts.length - 1].x) : toothCenter + Math.PI / (2 * z);
      var tipEnd = 2 * toothCenter - tipStart;

      for (var j = 0; j < rightPts.length; j++) {
        if (first) { ctx.moveTo(rightPts[j].x, rightPts[j].y); first = false; }
        else ctx.lineTo(rightPts[j].x, rightPts[j].y);
      }

      var tipSteps = 3;
      for (var k = 0; k <= tipSteps; k++) {
        var aAngle = tipStart + (tipEnd - tipStart) * k / tipSteps;
        var px = ra * Math.cos(aAngle) * scale;
        var py = ra * Math.sin(aAngle) * scale;
        if (first) { ctx.moveTo(px, py); first = false; }
        else ctx.lineTo(px, py);
      }

      for (var l = rightPts.length - 1; l >= 0; l--) {
        var mirrorAngle = 2 * toothCenter - Math.atan2(rightPts[l].y, rightPts[l].x);
        var px2 = rightPts[l].x ? (Math.sqrt(rightPts[l].x * rightPts[l].x + rightPts[l].y * rightPts[l].y) * Math.cos(mirrorAngle)) : 0;
        var py2 = rightPts[l].y ? (Math.sqrt(rightPts[l].x * rightPts[l].x + rightPts[l].y * rightPts[l].y) * Math.sin(mirrorAngle)) : 0;
        ctx.lineTo(px2, py2);
      }

      var nextCenter = (t + 1) * pAngle;
      var rootSteps = 3;
      for (var m2 = 0; m2 <= rootSteps; m2++) {
        var rootAngle = tipEnd + (nextCenter + toothThickHalf - tipEnd) * m2 / rootSteps;
        ctx.lineTo(rf * Math.cos(rootAngle) * scale, rf * Math.sin(rootAngle) * scale);
      }
    }
    ctx.closePath();

    var grad = ctx.createRadialGradient(0, 0, rf * scale * 0.5, 0, 0, ra * scale);
    grad.addColorStop(0, 'rgba(' + (colorBase + 50) + ',' + (colorBase + 60) + ',' + (colorBase + 70) + ',0.8)');
    grad.addColorStop(0.6, 'rgba(' + (colorBase + 30) + ',' + (colorBase + 40) + ',' + (colorBase + 50) + ',0.7)');
    grad.addColorStop(1, 'rgba(' + colorBase + ',' + (colorBase + 10) + ',' + (colorBase + 20) + ',0.6)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,210,220,0.4)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    var boreR = Math.max(3, rf * scale * 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, boreR, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,170,180,0.4)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.restore();
  },

  drawVelocityPolygon: function(ctx, canvasW, canvasH, p, pos) {
    var gp = this.getGearParams();
    var omega = gp.enabled ? parseFloat(document.getElementById('fb-crank-omega').textContent) : p.omega;
    var vel = MechMath.fourBarVelocity(p.l1, p.l2, p.l3, p.l4, this.theta, omega);
    if (!vel) return;

    var vB = vel.vB, vC = vel.vC, vCB = vel.vCB;
    var maxV = Math.max(
      Math.sqrt(vB.x * vB.x + vB.y * vB.y),
      Math.sqrt(vC.x * vC.x + vC.y * vC.y),
      Math.sqrt(vCB.x * vCB.x + vCB.y * vCB.y),
      1
    );

    var boxW = Math.min(220, canvasW * 0.35);
    var boxH = Math.min(180, canvasH * 0.3);
    var boxX = canvasW - boxW - 10;
    var boxY = canvasH - boxH - 10;
    var polyScale = (Math.min(boxW, boxH) * 0.35) / maxV;
    var pcx = boxX + boxW / 2;
    var pcy = boxY + boxH / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(252, 253, 255, 0.96)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(173, 194, 214, 0.9)';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#486581';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('速度多边形', boxX + 8, boxY + 16);

    var pOx = pcx, pOy = pcy;
    var pBx = pOx + vB.x * polyScale, pBy = pOy - vB.y * polyScale;
    var pCx = pOx + vC.x * polyScale, pCy = pOy - vC.y * polyScale;

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5b8def';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pBx, pBy); ctx.stroke();
    this.drawArrowHead(ctx, pOx, pOy, pBx, pBy, '#5b8def');

    ctx.strokeStyle = '#4fa98f';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pCx, pCy); ctx.stroke();
    this.drawArrowHead(ctx, pOx, pOy, pCx, pCy, '#4fa98f');

    ctx.strokeStyle = '#c58a56';
    ctx.beginPath(); ctx.moveTo(pBx, pBy); ctx.lineTo(pCx, pCy); ctx.stroke();
    this.drawArrowHead(ctx, pBx, pBy, pCx, pCy, '#c58a56');

    ctx.fillStyle = '#5b8def'; ctx.beginPath(); ctx.arc(pOx, pOy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b8def'; ctx.beginPath(); ctx.arc(pBx, pBy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4fa98f'; ctx.beginPath(); ctx.arc(pCx, pCy, 3, 0, Math.PI * 2); ctx.fill();

    ctx.font = '9px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#5b8def';
    ctx.fillText('vB', pBx + 4, pBy - 4);
    ctx.fillStyle = '#4fa98f';
    ctx.fillText('vC', pCx + 4, pCy - 4);
    ctx.fillStyle = '#c58a56';
    var midX = (pBx + pCx) / 2, midY = (pBy + pCy) / 2;
    ctx.fillText('vCB', midX + 4, midY - 4);
    ctx.fillStyle = '#7b8794';
    ctx.fillText('p', pOx + 4, pOy + 12);

    ctx.font = '9px sans-serif'; ctx.textAlign = 'right';
    ctx.fillStyle = '#5b8def';
    ctx.fillText('|vB|=' + Math.sqrt(vB.x*vB.x+vB.y*vB.y).toFixed(1), boxX + boxW - 6, boxY + 16);
    ctx.fillStyle = '#4fa98f';
    ctx.fillText('|vC|=' + Math.sqrt(vC.x*vC.x+vC.y*vC.y).toFixed(1), boxX + boxW - 6, boxY + 28);
    ctx.fillStyle = '#c58a56';
    ctx.fillText('|vCB|=' + Math.sqrt(vCB.x*vCB.x+vCB.y*vCB.y).toFixed(1), boxX + boxW - 6, boxY + 40);

    ctx.restore();
  },

  drawAccelerationPolygon: function(ctx, canvasW, canvasH, p, pos) {
    var gp = this.getGearParams();
    var omega = gp.enabled ? parseFloat(document.getElementById('fb-crank-omega').textContent) : p.omega;
    var acc = MechMath.fourBarAcceleration(p.l1, p.l2, p.l3, p.l4, this.theta, omega);
    if (!acc) return;

    var aB = acc.aB, aC = acc.aC, aCB = acc.aCB;
    var aBn = acc.aBn, aCBn = acc.aCBn, aCn = acc.aCn;
    var maxA = Math.max(
      Math.sqrt(aB.x * aB.x + aB.y * aB.y),
      Math.sqrt(aC.x * aC.x + aC.y * aC.y),
      Math.sqrt(aCB.x * aCB.x + aCB.y * aCB.y),
      1
    );

    var boxW = Math.min(220, canvasW * 0.35);
    var boxH = Math.min(180, canvasH * 0.3);
    var boxX = canvasW - boxW - 10;
    var boxY = canvasH - boxH - 10 - (document.getElementById('fb-show-vel-polygon').checked ? boxH + 5 : 0);
    var polyScale = (Math.min(boxW, boxH) * 0.3) / maxA;
    var pcx = boxX + boxW / 2;
    var pcy = boxY + boxH / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(252, 253, 255, 0.96)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(173, 194, 214, 0.9)';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#486581';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('加速度多边形', boxX + 8, boxY + 16);

    var pOx = pcx, pOy = pcy;
    var pBx = pOx + aB.x * polyScale, pBy = pOy - aB.y * polyScale;
    var pCx = pOx + aC.x * polyScale, pCy = pOy - aC.y * polyScale;

    var pBnx = pOx + aBn.x * polyScale, pBny = pOy - aBn.y * polyScale;
    var pCBnx = pBnx + aCBn.x * polyScale, pCBny = pBny - aCBn.y * polyScale;
    var pCnx = pOx + aCn.x * polyScale, pCny = pOy - aCn.y * polyScale;

    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(91, 141, 239, 0.45)';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pBnx, pBny); ctx.stroke();
    ctx.strokeStyle = 'rgba(197, 138, 86, 0.45)';
    ctx.beginPath(); ctx.moveTo(pBnx, pBny); ctx.lineTo(pCBnx, pCBny); ctx.stroke();
    ctx.strokeStyle = 'rgba(79, 169, 143, 0.45)';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pCnx, pCny); ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5b8def';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pBx, pBy); ctx.stroke();
    this.drawArrowHead(ctx, pOx, pOy, pBx, pBy, '#5b8def');

    ctx.strokeStyle = '#4fa98f';
    ctx.beginPath(); ctx.moveTo(pOx, pOy); ctx.lineTo(pCx, pCy); ctx.stroke();
    this.drawArrowHead(ctx, pOx, pOy, pCx, pCy, '#4fa98f');

    ctx.strokeStyle = '#c58a56';
    ctx.beginPath(); ctx.moveTo(pBx, pBy); ctx.lineTo(pCx, pCy); ctx.stroke();
    this.drawArrowHead(ctx, pBx, pBy, pCx, pCy, '#c58a56');

    ctx.fillStyle = '#5b8def'; ctx.beginPath(); ctx.arc(pOx, pOy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b8def'; ctx.beginPath(); ctx.arc(pBx, pBy, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4fa98f'; ctx.beginPath(); ctx.arc(pCx, pCy, 3, 0, Math.PI * 2); ctx.fill();

    ctx.font = '9px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#5b8def';
    ctx.fillText('aB', pBx + 4, pBy - 4);
    ctx.fillStyle = '#4fa98f';
    ctx.fillText('aC', pCx + 4, pCy - 4);
    ctx.fillStyle = '#c58a56';
    var midX = (pBx + pCx) / 2, midY = (pBy + pCy) / 2;
    ctx.fillText('aCB', midX + 4, midY - 4);
    ctx.fillStyle = '#7b8794';
    ctx.fillText("p'", pOx + 4, pOy + 12);

    ctx.font = '9px sans-serif'; ctx.textAlign = 'right';
    ctx.fillStyle = '#5b8def';
    ctx.fillText('|aB|=' + Math.sqrt(aB.x*aB.x+aB.y*aB.y).toFixed(1), boxX + boxW - 6, boxY + 16);
    ctx.fillStyle = '#4fa98f';
    ctx.fillText('|aC|=' + Math.sqrt(aC.x*aC.x+aC.y*aC.y).toFixed(1), boxX + boxW - 6, boxY + 28);
    ctx.fillStyle = '#c58a56';
    ctx.fillText('|aCB|=' + Math.sqrt(aCB.x*aCB.x+aCB.y*aCB.y).toFixed(1), boxX + boxW - 6, boxY + 40);

    ctx.restore();
  },

  drawArrowHead: function(ctx, fromX, fromY, toX, toY, color) {
    var dx = toX - fromX, dy = toY - fromY;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 5) return;
    var angle = Math.atan2(dy, dx);
    var headLen = 8;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headLen * Math.cos(angle - 0.35), toY - headLen * Math.sin(angle - 0.35));
    ctx.lineTo(toX - headLen * Math.cos(angle + 0.35), toY - headLen * Math.sin(angle + 0.35));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  computeHingeReactionOverlay: function(p, pos, omega) {
    var bcx = pos.C.x - pos.B.x;
    var bcy = pos.C.y - pos.B.y;
    var cdx = p.l4 - pos.C.x;
    var cdy = -pos.C.y;

    var bcLen = Math.sqrt(bcx * bcx + bcy * bcy) || 1;
    var cdLen = Math.sqrt(cdx * cdx + cdy * cdy) || 1;

    var uBC = { x: bcx / bcLen, y: bcy / bcLen };
    var uCD = { x: cdx / cdLen, y: cdy / cdLen };
    var nBC = { x: -uBC.y, y: uBC.x };
    var nCD = { x: -uCD.y, y: uCD.x };

    var base = 10 + Math.abs(omega) * 6;
    var transmissionBoost = 1 / Math.max(0.35, Math.abs(Math.sin(pos.gamma)));
    var couplerLoad = base * transmissionBoost;
    var rockerLoad = base * Math.min(2.6, transmissionBoost * 0.9);

    var bForce = {
      fx: (-uBC.x * couplerLoad) + (nBC.x * base * 0.35),
      fy: (-uBC.y * couplerLoad) + (nBC.y * base * 0.35)
    };
    var aForce = {
      fx: (uBC.x * base * 0.72) - (nBC.x * base * 0.2),
      fy: (uBC.y * base * 0.72) - (nBC.y * base * 0.2)
    };
    var dForce = {
      fx: (-uCD.x * rockerLoad) + (nCD.x * base * 0.24),
      fy: (-uCD.y * rockerLoad) + (nCD.y * base * 0.24)
    };

    return [
      { joint: 'B', fx: bForce.fx, fy: -bForce.fy, color: '#38bdf8', label: 'R23' },
      { joint: 'A', fx: aForce.fx, fy: -aForce.fy, color: '#f97316', label: 'R12' },
      { joint: 'D', fx: dForce.fx, fy: -dForce.fy, color: '#22c55e', label: 'R14' }
    ];
  },

  drawVelocityVector: function(ctx, x, y, vx, vy, color, label) {
    var mag = Math.sqrt(vx * vx + vy * vy);
    if (mag < 0.5) return;
    var arrowLen = Math.max(28, Math.min(mag * 4, 72));
    var nx = vx / mag * arrowLen;
    var ny = vy / mag * arrowLen;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + nx, y + ny);
    ctx.stroke();
    ctx.setLineDash([]);

    var headLen = 8;
    var angle = Math.atan2(ny, nx);
    ctx.beginPath();
    ctx.moveTo(x + nx, y + ny);
    ctx.lineTo(x + nx - headLen * Math.cos(angle - 0.4), y + ny - headLen * Math.sin(angle - 0.4));
    ctx.lineTo(x + nx - headLen * Math.cos(angle + 0.4), y + ny - headLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
    if (label) {
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(label, x + nx + 14 * Math.cos(angle), y + ny + 14 * Math.sin(angle));
    }
    ctx.restore();
  },

  draw: function() {
    var canvas = document.getElementById('fb-canvas');
    var container = canvas.parentElement;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    var ctx = info.ctx, w = info.w, h = info.h;
    if (!w || !h) return;

    var p = this.getParams();
    var gp = this.getGearParams();
    var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, this.theta);
    if (!pos) {
      ctx.fillStyle = '#dc2626'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('参数不满足装配条件，请调整杆长', w / 2, h / 2);
      return;
    }

    var visualL4 = p.l4 * 2.05;
    var minX = -58;
    var maxX = visualL4 + 52;
    var minY = -58;
    var maxY = Math.max(158, Math.min(220, Math.max(p.l1, p.l2, p.l3) * 1.18));
    if (gp.enabled) {
      var driverPitchR = gp.m * gp.z1 / 2;
      var drivenPitchR = gp.m * gp.z2 / 2;
      var driverOuterR = driverPitchR + gp.m;
      var drivenOuterR = drivenPitchR + gp.m;
      var gearCenterDistance = driverPitchR + drivenPitchR;
      minX = Math.min(minX, -gearCenterDistance - driverOuterR - 12);
      minY = Math.min(minY, -drivenOuterR - 28);
      maxY = Math.max(maxY, drivenOuterR + 34);
    }
    var sx = (w - 128) / Math.max(1, maxX - minX);
    var sy = (h - 122) / Math.max(1, maxY - minY);
    this.scale = Math.min(sx, sy) * this.zoomScale;
    var portraitNarrow = window.innerWidth < 900 && window.innerHeight > window.innerWidth;
    var midX = (minX + maxX) / 2;
    var midY = (minY + maxY) / 2;
    var targetCx = portraitNarrow ? w * 0.5 : w * 0.46;
    var targetCy = portraitNarrow ? h * 0.38 : h * 0.62;
    this.ox = targetCx - midX * this.scale + this.panX;
    this.oy = targetCy + midY * this.scale + this.panY;

    var self = this;
    function sxp(x) { return self.ox + x * self.scale; }
    function syp(y) { return self.oy - y * self.scale; }
    function toScreen(pt) { return { x: sxp(pt.x), y: syp(pt.y) }; }

    var A = { x: sxp(0), y: syp(0) };
    var B = toScreen(pos.B);
    var C = toScreen(pos.C);
    var D = { x: sxp(visualL4), y: syp(0) };
    var Ax = A.x, Ay = A.y, Bx = B.x, By = B.y, Cx = C.x, Cy = C.y, Dx = D.x, Dy = D.y;

    var gammaEl = document.getElementById('fb-gamma');
    if (gammaEl) gammaEl.textContent = MechMath.rad2deg(pos.gamma).toFixed(2) + '°';

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    function line(x1, y1, x2, y2, color, width, dash) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width || 1;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    function drawEngineeringGrid() {
      ctx.save();
      ctx.strokeStyle = '#f0f3f7';
      ctx.lineWidth = 1;
      var minor = 10 * self.scale;
      var major = 50 * self.scale;
      for (var gx = sxp(-80); gx <= w; gx += minor) line(gx, 0, gx, h, '#f2f5f9', 1);
      for (var gy = syp(190); gy <= h; gy += minor) line(0, gy, w, gy, '#f2f5f9', 1);
      for (var gx2 = sxp(-50); gx2 <= w; gx2 += major) line(gx2, 0, gx2, h, '#e2e8f0', 1);
      for (var gy2 = syp(150); gy2 <= h; gy2 += major) line(0, gy2, w, gy2, '#e2e8f0', 1);
      line(sxp(-50), Ay, sxp(300), Ay, '#b8c1cc', 1);
      line(sxp(-50), syp(-50), sxp(-50), syp(150), '#b8c1cc', 1);
      ctx.fillStyle = '#6b7280';
      ctx.font = '12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (var tx = -50; tx <= 300; tx += 50) {
        var px = sxp(tx);
        line(px, Ay - 4, px, Ay + 4, '#9ca3af', 1);
        ctx.fillText(tx, px, Ay + 22);
      }
      ctx.textAlign = 'right';
      for (var ty = -50; ty <= 150; ty += 50) {
        var py = syp(ty);
        line(sxp(-50) - 4, py, sxp(-50) + 4, py, '#9ca3af', 1);
        ctx.fillText(ty, sxp(-50) - 10, py + 4);
      }
      ctx.save();
      ctx.translate(sxp(-68), syp(55));
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('Y (mm)', 0, 0);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillText('X (mm)', sxp(125), Ay + 54);
      ctx.restore();
    }

    function drawPin(x, y, r) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, Math.max(2, r * 0.45), 0, Math.PI * 2);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    function drawGround(x, y, width) {
      ctx.save();
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 1.2;
      line(x - width / 2, y + 13, x + width / 2, y + 13, '#6b7280', 1.2);
      for (var i = -width / 2; i < width / 2; i += 7) {
        line(x + i, y + 13, x + i - 7, y + 22, '#9ca3af', 1);
      }
      ctx.restore();
    }

    function drawGear(cx, cy, pitchRadius, modulePx, teeth, rotation, stroke, fill) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.beginPath();
      var rootR = Math.max(2, pitchRadius - 1.25 * modulePx);
      var tipR = pitchRadius + modulePx;
      var steps = Math.max(16, teeth * 2);
      for (var i = 0; i < steps; i++) {
        var a = i / steps * Math.PI * 2;
        var r = i % 2 === 0 ? tipR : rootR;
        var x = Math.cos(a) * r;
        var y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, pitchRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, pitchRadius * 0.18), 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.stroke();
      line(-pitchRadius * 0.72, 0, pitchRadius * 0.72, 0, stroke, 1);
      line(0, -pitchRadius * 0.72, 0, pitchRadius * 0.72, stroke, 1);
      ctx.restore();
    }

    function drawGearPair() {
      if (!gp.enabled) return;
      var modulePx = gp.m * self.scale;
      var driverR = gp.m * gp.z1 / 2 * self.scale;
      var drivenR = gp.m * gp.z2 / 2 * self.scale;
      var centerDistancePx = (gp.m * (gp.z1 + gp.z2) / 2) * self.scale;
      var driverX = Ax - centerDistancePx;
      var driverY = Ay;
      ctx.save();
      ctx.globalAlpha = 0.92;
      line(driverX, driverY, Ax, Ay, 'rgba(37, 99, 235, 0.36)', 1, [5, 4]);
      drawGear(driverX, driverY, driverR, modulePx, gp.z1, this.driverGearAngle, '#64748b', 'rgba(226, 232, 240, 0.82)');
      drawGear(Ax, Ay, drivenR, modulePx, gp.z2, -this.driverGearAngle * gp.z1 / gp.z2, '#2563eb', 'rgba(219, 234, 254, 0.72)');
      ctx.fillStyle = '#475569';
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('z1=' + gp.z1 + '  r=' + (gp.m * gp.z1 / 2).toFixed(1), driverX, driverY + driverR + modulePx + 16);
      ctx.fillText('z2=' + gp.z2 + '  r=' + (gp.m * gp.z2 / 2).toFixed(1), Ax, Ay + drivenR + modulePx + 16);
      ctx.fillStyle = '#2563eb';
      ctx.fillText('a=' + (gp.m * (gp.z1 + gp.z2) / 2).toFixed(1) + 'mm', (driverX + Ax) / 2, Ay - Math.max(driverR, drivenR) - modulePx - 22);
      ctx.fillText('i=' + (gp.z2 / gp.z1).toFixed(3), (driverX + Ax) / 2, Ay - Math.max(driverR, drivenR) - modulePx - 8);
      ctx.restore();
    }

    function drawLink(x1, y1, x2, y2, color, width) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = color === '#1d4ed8' ? '#93c5fd' : color === '#f97316' ? '#fed7aa' : '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    function drawArc(cx, cy, r, start, end, color, label, lx, ly) {
      var delta = end - start;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      var steps = Math.max(12, Math.ceil(Math.abs(delta) / (Math.PI / 36)));
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var a0 = start + delta * (i / steps);
        var px = cx + r * Math.cos(a0);
        var py = cy + r * Math.sin(a0);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      var a = start + delta;
      var tangent = a + (delta >= 0 ? Math.PI / 2 : -Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      ctx.lineTo(cx + r * Math.cos(a) - 8 * Math.cos(tangent - 0.45), cy + r * Math.sin(a) - 8 * Math.sin(tangent - 0.45));
      ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      ctx.lineTo(cx + r * Math.cos(a) - 8 * Math.cos(tangent + 0.45), cy + r * Math.sin(a) - 8 * Math.sin(tangent + 0.45));
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '14px "Segoe UI", sans-serif';
      ctx.fillText(label, lx, ly);
      ctx.restore();
    }

    if (this.showGrid) drawEngineeringGrid();
    drawGearPair.call(this);

    if (document.getElementById('fb-trace').checked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.arc(Dx, Dy, p.l3 * this.scale, -1.42, 0.28);
      ctx.stroke();
      ctx.restore();
    }

    line(Bx, By, Dx, Dy, 'rgba(100,116,139,0.35)', 1, [4, 4]);
    drawGround(Ax, Ay, 42);
    drawGround(Dx, Dy, 42);

    drawLink(Ax, Ay, Dx, Dy, '#2563eb', 3);
    drawLink(Ax, Ay, Bx, By, '#2563eb', 3);
    drawLink(Bx, By, Cx, Cy, '#1f2937', 3);
    drawLink(Cx, Cy, Dx, Dy, '#f97316', 3);

    if (this.showAnnotations) {
      var theta1Screen = Math.atan2(By - Ay, Bx - Ax);
      drawArc(Ax, Ay, Math.min(38, p.l1 * this.scale * 0.56), 0, theta1Screen, '#2563eb', 'θ1', Ax + 40, Ay - 22);
      var theta3Screen = Math.atan2(Cy - By, Cx - Bx);
      drawArc(Bx, By, 24, 0, theta3Screen, '#2563eb', 'θ3', Bx + 34, By + 10);
      var theta4Screen = Math.atan2(Cy - Dy, Cx - Dx);
      drawArc(Dx, Dy, 32, Math.PI, theta4Screen, '#15803d', 'θ4', Dx - 48, Dy - 18);
    }

    if (document.getElementById('fb-show-velocity').checked) {
      var omega = p.omega;
      var vBx = -omega * p.l1 * Math.sin(this.theta) * this.scale * 0.5;
      var vBy = -omega * p.l1 * Math.cos(this.theta) * this.scale * 0.5;
      this.drawVelocityVector(ctx, Bx, By, vBx, -vBy, '#0284c7', 'vB');

      var vCx = vBx + omega * p.l2 * Math.sin(pos.theta3) * this.scale * 0.3;
      var vCy = vBy + omega * p.l2 * Math.cos(pos.theta3) * this.scale * 0.3;
      this.drawVelocityVector(ctx, Cx, Cy, -vCx, vCy, '#0284c7', 'vC');
    }

    if (document.getElementById('fb-show-vel-polygon').checked) {
      this.drawVelocityPolygon(ctx, w, h, p, pos);
    }

    if (document.getElementById('fb-show-acc-polygon').checked) {
      this.drawAccelerationPolygon(ctx, w, h, p, pos);
    }

    if (document.getElementById('fb-show-force').checked) {
      var drawOmega = gp.enabled ? parseFloat(document.getElementById('fb-crank-omega').textContent) || p.omega : p.omega;
      var overlayForces = this.computeHingeReactionOverlay(p, pos, drawOmega);
      overlayForces.forEach(function(force) {
        var jointX = force.joint === 'A' ? Ax : (force.joint === 'B' ? Bx : Dx);
        var jointY = force.joint === 'A' ? Ay : (force.joint === 'B' ? By : Dy);
        this.drawForceVector(ctx, jointX, jointY, force.fx, force.fy, force.color, force.label);
      }, this);
    }

    if (document.getElementById('fb-show-deadpoint').checked) {
      var dp = this.isDeadPoint(p, this.theta);
      if (dp) {
        this.drawDeadPointHighlight(ctx, Cx, Cy, dp);
        document.getElementById('fb-deadpoint').textContent = dp;
        document.getElementById('fb-deadpoint').style.color = '#dc2626';
      } else {
        document.getElementById('fb-deadpoint').textContent = '无死点';
        document.getElementById('fb-deadpoint').style.color = '#16a34a';
      }
    } else {
      document.getElementById('fb-deadpoint').textContent = '--';
    }

    if (document.getElementById('fb-coupler-trace').checked) {
      this.drawCouplerPoint(ctx, Bx, By, Cx, Cy, p, pos);
    }

    drawPin(Ax, Ay, 9);
    drawPin(Bx, By, 8);
    drawPin(Cx, Cy, 8);
    drawPin(Dx, Dy, 9);

    if (this.showAnnotations) {
      ctx.save();
      ctx.fillStyle = '#111827'; ctx.font = 'bold 14px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('A', Ax - 12, Ay - 22);
      ctx.fillText('B', Bx + 10, By - 14);
      ctx.fillText('C', Cx + 12, Cy - 16);
      ctx.fillText('D', Dx + 18, Dy + 6);

      ctx.fillStyle = '#2563eb';
      ctx.font = 'italic 16px "Times New Roman", serif';
      ctx.fillText('l1', (Ax + Bx) / 2 - 14, (Ay + By) / 2 + 8);
      ctx.fillText('l4', (Ax + Dx) / 2, Ay - 16);
      ctx.fillText('l2', (Bx + Cx) / 2, (By + Cy) / 2 - 14);
      ctx.fillText('l3', (Cx + Dx) / 2 + 14, (Cy + Dy) / 2 + 4);
      ctx.restore();
    }

    if (document.getElementById('fb-show-ic').checked) {
      this.drawInstantCenters(ctx, Ax, Ay, Bx, By, Cx, Cy, Dx, Dy, p, pos, w, h);
    } else {
      document.getElementById('fb-vel-ratio').textContent = '--';
      document.getElementById('fb-vel-ratio').style.color = '';
      this.examProblem = null;
    }

    if (this.synthResult) {
      this.drawSynthesisResult(ctx, w, h);
    }

    this.tracePoints.push({ x: pos.C.x, y: pos.C.y });
    if (this.tracePoints.length > 800) this.tracePoints.shift();

    this.syncWorkbenchUI(pos, gp);
    this.drawCurves();
    ctx.restore();
  },

  syncWorkbenchUI: function(pos, gp) {
    var rawDeg = MechMath.rad2deg(this.theta) % 360;
    if (rawDeg < 0) rawDeg += 360;
    var deg = 180 - rawDeg;
    if (deg < 0) deg += 360;
    var angleEl = document.getElementById('fb-angle-readout');
    if (angleEl) angleEl.textContent = deg.toFixed(2) + '°';

    var driveEl = document.getElementById('fb-drive-readout');
    if (driveEl) {
      var gearEnabled = gp ? gp.enabled : (document.getElementById('fb-gear-drive') && document.getElementById('fb-gear-drive').checked);
      driveEl.textContent = gearEnabled ? '齿轮驱动' : '曲柄驱动';
    }

    var modeEl = document.getElementById('fb-mode-readout');
    if (modeEl) {
      modeEl.textContent = this.examProblem ? '题型演示' : (this.deadDemoMode ? '死点分析' : '运动仿真');
    }

    document.querySelectorAll('[data-mirror]').forEach(function(el) {
      var source = document.getElementById(el.getAttribute('data-mirror'));
      if (source) el.textContent = source.textContent || '--';
    });
  },

  drawCurves: function() {
    var canvas = document.getElementById('fb-curves');
    var container = canvas.parentElement;
    var info = CanvasUtil.setupHiDPI(canvas, container);
    var ctx = info.ctx, w = info.w, h = info.h;
    var curDeg = Math.round(MechMath.rad2deg(this.theta) % 360);
    if (curDeg < 0) curDeg += 360;
    var velocityDegHistory = this.velocityHistory.map(function(v) { return MechMath.rad2deg(v); });

    CanvasUtil.drawCurveChart(ctx, w, h, [
      { data: this.angleHistory, color: '#2563eb', label: '角位移 θ3' },
      { data: velocityDegHistory, color: '#f97316', label: '角速度 ω3' }
    ], '运动参数曲线');
    this.updateCurveStats(this.angleHistory, velocityDegHistory);

    if (curDeg >= 0 && curDeg < this.gammaHistory.length) {
      var margin = { top: 38, right: 44, bottom: 42, left: 48 };
      var pw = w - margin.left - margin.right;
      var px = margin.left + (curDeg / 359) * pw;
      ctx.save(); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(px, margin.top); ctx.lineTo(px, h - margin.bottom); ctx.stroke();
      ctx.restore();
    }
  },

  updateCurveStats: function(thetaValues, omegaValues) {
    function stats(values) {
      var clean = values.filter(function(v) { return Number.isFinite(v); });
      if (!clean.length) return null;
      var min = Math.min.apply(null, clean);
      var max = Math.max.apply(null, clean);
      var sum = clean.reduce(function(total, value) { return total + value; }, 0);
      return {
        min: min,
        max: max,
        avg: sum / clean.length,
        p2p: max - min,
        maxAbs: Math.max(Math.abs(min), Math.abs(max))
      };
    }

    function fmt(value, unit, digits) {
      if (!Number.isFinite(value)) return '--';
      return value.toFixed(digits == null ? 2 : digits) + (unit || '');
    }

    var theta = stats(thetaValues);
    var omega = stats(omegaValues);
    if (!theta || !omega) return;

    var pane = document.querySelector('[data-analysis-pane="curves"]');
    if (!pane) return;

    var summaryValues = pane.querySelectorAll('.summary-grid strong');
    if (summaryValues.length >= 4) {
      summaryValues[0].textContent = fmt(theta.max, '°', 1);
      summaryValues[1].textContent = fmt(omega.maxAbs, '°/s', 1);
      var gammaMin = document.getElementById('fb-gamma-min');
      var k = document.getElementById('fb-k');
      summaryValues[2].textContent = gammaMin ? gammaMin.textContent : '--';
      summaryValues[3].textContent = k ? k.textContent : '--';
    }

    var rows = pane.querySelectorAll('.legend-table tbody tr');
    var rowsData = [
      { row: rows[0], s: theta, unit: '°' },
      { row: rows[1], s: omega, unit: '°/s' }
    ];
    rowsData.forEach(function(item) {
      if (!item.row || !item.s) return;
      var cells = item.row.querySelectorAll('td');
      if (cells.length < 5) return;
      cells[1].textContent = fmt(item.s.min, item.unit, 2);
      cells[2].textContent = fmt(item.s.max, item.unit, 2);
      cells[3].textContent = fmt(item.s.avg, item.unit, 2);
      cells[4].textContent = fmt(item.s.p2p, item.unit, 2);
    });
  },

  toggleRun: function() {
    this.stopDeadDemo();
    this.running = !this.running;
    var btn = document.getElementById('fb-play');
    if (this.running) { btn.textContent = '暂停仿真'; btn.classList.add('running'); this.animate(); }
    else { btn.textContent = '开始仿真'; btn.classList.remove('running'); if (this.animId) cancelAnimationFrame(this.animId); }
  },

  animate: function() {
    if (!this.running) return;
    var p = this.getParams();
    var gp = this.getGearParams();
    var dt = 0.02;

    if (gp.enabled) {
      var ratio = gp.z2 / gp.z1;
      var driverOmega = gp.omega1;
      this.driverGearAngle += driverOmega * dt;
      if (this.driverGearAngle > Math.PI * 2) this.driverGearAngle -= Math.PI * 2;
      var crankOmega = driverOmega / ratio;
      this.theta += crankOmega * dt;
    } else {
      this.theta += p.omega * dt;
    }

    if (this.theta > Math.PI * 2) this.theta -= Math.PI * 2;

    this.draw();
    var self = this;
    this.animId = requestAnimationFrame(function() { self.animate(); });
  },

  reset: function() {
    this.running = false;
    this.stopDeadDemo();
    if (this.animId) cancelAnimationFrame(this.animId);
    this.theta = 51.53 * Math.PI / 180; this.driverGearAngle = 0; this.tracePoints = [];
    this.zoomScale = 1; this.panX = 0; this.panY = 0;
    document.getElementById('fb-play').textContent = '开始仿真';
    document.getElementById('fb-play').classList.remove('running');
    try {
      this.updateAnalysis();
    } catch (err) {
      console.error('FourBar.updateAnalysis failed during reset:', err);
    }
    this.draw();
  },

  stepForward: function() {
    if (this.running) return;
    var gp = this.getGearParams();
    var step = Math.PI / 180;

    if (gp.enabled) {
      this.driverGearAngle += step * (gp.z2 / gp.z1);
      if (this.driverGearAngle > Math.PI * 2) this.driverGearAngle -= Math.PI * 2;
    }
    this.theta += step;
    if (this.theta > Math.PI * 2) this.theta -= Math.PI * 2;
    this.draw();
  },

  isDeadPoint: function(p, theta) {
    var BDx = p.l4 - p.l1 * Math.cos(theta);
    var BDy = -p.l1 * Math.sin(theta);
    var BD = Math.sqrt(BDx * BDx + BDy * BDy);
    if (Math.abs(BD - (p.l2 + p.l3)) < 1.5) return '共线死点(伸展)';
    if (Math.abs(BD - Math.abs(p.l2 - p.l3)) < 1.5) return '共线死点(重叠)';
    var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, theta);
    if (pos && MechMath.rad2deg(pos.gamma) < 5) return '传动角过小';
    return null;
  },

  drawDeadPointHighlight: function(ctx, x, y, text) {
    ctx.save();
    ctx.shadowColor = 'rgba(248,113,113,0.6)';
    ctx.shadowBlur = 15;
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(248,113,113,0.15)';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('死点', x, y - 24);
    if (text) {
      ctx.font = '9px sans-serif';
      ctx.fillText(text, x, y + 30);
    }
    ctx.restore();
  },

  drawForceVector: function(ctx, x, y, fx, fy, color, label) {
    var mag = Math.sqrt(fx * fx + fy * fy);
    if (mag < 0.3) return;
    var arrowLen = Math.min(mag * 4, 50);
    var nx = fx / mag * arrowLen;
    var ny = fy / mag * arrowLen;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + nx, y + ny);
    ctx.stroke();

    var headLen = 9;
    var angle = Math.atan2(ny, nx);
    ctx.beginPath();
    ctx.moveTo(x + nx, y + ny);
    ctx.lineTo(x + nx - headLen * Math.cos(angle - 0.4), y + ny - headLen * Math.sin(angle - 0.4));
    ctx.lineTo(x + nx - headLen * Math.cos(angle + 0.4), y + ny - headLen * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + nx * 1.3, y + ny * 1.3);
    }
    ctx.restore();
  },

  couplerTracePoints: [],
  couplerT: 0.3,

  drawCouplerPoint: function(ctx, Bx, By, Cx, Cy, p, pos) {
    var t = this.couplerT;
    var PxMech = pos.B.x + t * (pos.C.x - pos.B.x);
    var PyMech = pos.B.y + t * (pos.C.y - pos.B.y);

    var perpX = -(pos.C.y - pos.B.y);
    var perpY = pos.C.x - pos.B.x;
    var perpLen = Math.sqrt(perpX * perpX + perpY * perpY);
    if (perpLen > 0) {
      var offset = p.l2 * 0.3;
      PxMech += perpX / perpLen * offset;
      PyMech += perpY / perpLen * offset;
    }

    this.couplerTracePoints.push({ x: PxMech, y: PyMech });
    if (this.couplerTracePoints.length > 1200) this.couplerTracePoints.shift();

    if (this.couplerTracePoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251,146,60,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      var cp0 = this.couplerTracePoints[0];
      ctx.moveTo(this.ox + cp0.x * this.scale, this.oy - cp0.y * this.scale);
      for (var i = 1; i < this.couplerTracePoints.length; i++) {
        var cp = this.couplerTracePoints[i];
        ctx.lineTo(this.ox + cp.x * this.scale, this.oy - cp.y * this.scale);
      }
      ctx.stroke();
      ctx.restore();
    }

    var Px = this.ox + PxMech * this.scale;
    var Py = this.oy - PyMech * this.scale;

    ctx.save();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(Px, Py, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#fb923c';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P', Px, Py - 8);
    ctx.restore();
  },

  lineIntersection: function(x1, y1, x2, y2, x3, y3, x4, y4) {
    var denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 1e-10) return null;
    var t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
  },

  computeInstantCenters: function(p, pos) {
    var P12 = { x: 0, y: 0 };
    var P23 = { x: pos.B.x, y: pos.B.y };
    var P34 = { x: pos.C.x, y: pos.C.y };
    var P14 = { x: p.l4, y: 0 };

    var P13 = this.lineIntersection(
      P12.x, P12.y, P23.x, P23.y,
      P14.x, P14.y, P34.x, P34.y
    );

    var P24 = this.lineIntersection(
      P12.x, P12.y, P14.x, P14.y,
      P23.x, P23.y, P34.x, P34.y
    );

    return { P12: P12, P23: P23, P34: P34, P14: P14, P13: P13, P24: P24 };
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

  drawInstantCenters: function(ctx, Ax, Ay, Bx, By, Cx, Cy, Dx, Dy, p, pos, w, h) {
    var ics = this.computeInstantCenters(p, pos);

    var self = this;
    function toScreen(mx, my) {
      return { x: self.ox + mx * self.scale, y: self.oy - my * self.scale };
    }

    var sP13 = ics.P13 ? toScreen(ics.P13.x, ics.P13.y) : null;
    var sP24 = ics.P24 ? toScreen(ics.P24.x, ics.P24.y) : null;

    var maxDist = Math.max(w, h) * 2;

    ctx.save();

    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);

    if (sP13) {
      var d13 = Math.sqrt((sP13.x - w / 2) * (sP13.x - w / 2) + (sP13.y - h / 2) * (sP13.y - h / 2));
      if (d13 < maxDist) {
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
        ctx.beginPath();
        ctx.moveTo(Ax, Ay);
        ctx.lineTo(sP13.x, sP13.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(Dx, Dy);
        ctx.lineTo(sP13.x, sP13.y);
        ctx.stroke();
      }
    }

    if (sP24) {
      var d24 = Math.sqrt((sP24.x - w / 2) * (sP24.x - w / 2) + (sP24.y - h / 2) * (sP24.y - h / 2));
      if (d24 < maxDist) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.beginPath();
        ctx.moveTo(Ax, Ay);
        ctx.lineTo(sP24.x, sP24.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(Bx, By);
        ctx.lineTo(sP24.x, sP24.y);
        ctx.stroke();
      }
    }

    ctx.setLineDash([]);

    var knownICs = [
      { x: Ax, y: Ay, label: 'P₁₄', type: 'pin' },
      { x: Bx, y: By, label: 'P₁₂', type: 'pin' },
      { x: Cx, y: Cy, label: 'P34', ox: 0, oy: 22 },
      { x: Dx, y: Dy, label: 'P14', ox: 18, oy: 6 }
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

    if (sP13) {
      var d13b = Math.sqrt((sP13.x - w / 2) * (sP13.x - w / 2) + (sP13.y - h / 2) * (sP13.y - h / 2));
      if (d13b < maxDist) {
        this.drawICDiamond(ctx, sP13.x, sP13.y, 'P13', '#a78bfa');
      }
    }
    if (sP24) {
      var d24b = Math.sqrt((sP24.x - w / 2) * (sP24.x - w / 2) + (sP24.y - h / 2) * (sP24.y - h / 2));
      if (d24b < maxDist) {
        this.drawICDiamond(ctx, sP24.x, sP24.y, 'P24', '#f59e0b');
      }
    }

    if (ics.P24 && Math.abs(ics.P24.x) > 0.01) {
      var P12P24 = ics.P24.x;
      var P14P24 = ics.P24.x - p.l4;
      var ratio = P14P24 / P12P24;

      if (sP24 && d24b < maxDist) {
        var dimY = Dy + 38;

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(Ax, dimY);
        ctx.lineTo(sP24.x, dimY);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Ax, dimY - 4); ctx.lineTo(Ax, dimY + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sP24.x, dimY - 4); ctx.lineTo(sP24.x, dimY + 4); ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P12P24=' + Math.abs(P12P24).toFixed(1), (Ax + sP24.x) / 2, dimY - 6);

        ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
        ctx.beginPath();
        ctx.moveTo(Dx, dimY + 16);
        ctx.lineTo(sP24.x, dimY + 16);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Dx, dimY + 12); ctx.lineTo(Dx, dimY + 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sP24.x, dimY + 12); ctx.lineTo(sP24.x, dimY + 20); ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.fillText('P14P24=' + Math.abs(P14P24).toFixed(1), (Dx + sP24.x) / 2, dimY + 28);
      }

      ctx.fillStyle = 'rgba(255, 252, 246, 0.98)';
      var boxW = 290;
      var boxH = 62;
      var infoY = 64;
      ctx.fillRect(8, infoY, boxW, boxH);
      ctx.strokeStyle = 'rgba(212, 179, 137, 0.95)';
      ctx.lineWidth = 1;
      ctx.strokeRect(8, infoY, boxW, boxH);

      ctx.fillStyle = '#8b5e34';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('瞬心法求速度比（三心定理）', 14, infoY + 16);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#6b7280';
      ctx.fillText('P12、P23、P13 共线；P12、P14、P24 共线', 14, infoY + 30);
      ctx.fillStyle = '#374151';
      ctx.font = '11px sans-serif';
      ctx.fillText('ω2/ω4 = P14P24 / P12P24 = ' + P14P24.toFixed(1) + '/' + P12P24.toFixed(1), 14, infoY + 46);
      ctx.fillStyle = ratio < 0 ? '#d66a57' : '#2f9e83';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('= ' + ratio.toFixed(3), 240, infoY + 46);

      document.getElementById('fb-vel-ratio').textContent = ratio.toFixed(3);
      document.getElementById('fb-vel-ratio').style.color = ratio < 0 ? '#f87171' : '#34d399';
    } else {
      document.getElementById('fb-vel-ratio').textContent = '--';
      document.getElementById('fb-vel-ratio').style.color = '';
    }

    ctx.restore();
  },

  examProblem: null,

  loadExam: function(num) {
    if (this.running) this.toggleRun();
    this.stopDeadDemo();
    this.tracePoints = [];
    this.couplerTracePoints = [];

    document.getElementById('fb-show-ic').checked = true;
    document.getElementById('fb-show-gamma').checked = false;
    document.getElementById('fb-show-deadpoint').checked = false;
    document.getElementById('fb-trace').checked = false;
    document.getElementById('fb-gear-drive').checked = false;
    var gearSection = document.getElementById('fb-gear-section');
    if (gearSection) gearSection.style.display = 'none';

    function setSlider(id, val) {
      var el = document.getElementById(id);
      el.value = val;
      var valEl = document.getElementById(id + '-val');
      valEl.textContent = parseFloat(val).toFixed(el.step && el.step < 1 ? 1 : 0);
    }

    if (num === 1) {
      setSlider('fb-l1', 50); setSlider('fb-l2', 150);
      setSlider('fb-l3', 120); setSlider('fb-l4', 100);
      setSlider('fb-omega', 5);
      this.theta = 60 * Math.PI / 180;
      this.examProblem = {
        title: '真题1: 曲柄摇杆机构求速度比',
        given: 'l1=50, l2=150, l3=120, l4=100, ω=5 rad/s',
        find: '用瞬心法求图示位置摇杆角速度 ω4',
        steps: [
          '1. 标出 4 个已知瞬心：P12(A)、P23(B)、P34(C)、P14(D)。',
          '2. 由三心定理求 P13：连 P12P23，与连 P14P34 的交点。',
          '3. 由三心定理求 P24：连 P12P14，与连 P23P34 的交点。',
          '4. 速度比 ω2/ω4 = P14P24 / P12P24（同向为正）。'
        ]
      };
    } else if (num === 2) {
      setSlider('fb-l1', 100); setSlider('fb-l2', 100);
      setSlider('fb-l3', 80); setSlider('fb-l4', 40);
      setSlider('fb-omega', 3);
      this.theta = 45 * Math.PI / 180;
      this.examProblem = {
        title: '真题2: 双曲柄机构求速度比',
        given: 'l1=100, l2=100, l3=80, l4=40（最短杆为机架）, ω=3 rad/s',
        find: '用瞬心法求图示位置从动曲柄角速度 ω4',
        steps: [
          '1. 先判断机构类型：最短杆为机架时可形成双曲柄机构',
          '2. 标出已知瞬心，并由三心定理求 P13 与 P24。',
          '3. 注意 P24 位于 AD 延长线上，位置会随姿态变化。',
          '4. 利用 ω2/ω4 = P14P24 / P12P24 求速度比。'
        ]
      };
    } else if (num === 3) {
      setSlider('fb-l1', 50); setSlider('fb-l2', 150);
      setSlider('fb-l3', 120); setSlider('fb-l4', 100);
      setSlider('fb-omega', 5);
      this.theta = 0;
      var p = this.getParams();
      var bestAngle = 0;
      var bestGamma = 90;
      for (var deg = 0; deg < 360; deg += 0.5) {
        var th = deg * Math.PI / 180;
        var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, th);
        if (pos) {
          var g = MechMath.rad2deg(pos.gamma);
          if (g < bestGamma) { bestGamma = g; bestAngle = th; }
        }
      }
      this.theta = bestAngle;
      this.examProblem = {
        title: '真题3: 极限位置速度比分析',
        given: 'l1=50, l2=150, l3=120, l4=100，曲柄处在极限位置附近',
        find: '分析极限位置附近瞬心位置与速度比特征',
        steps: [
          '1. 极限位置时，连杆与曲柄近共线，传动角趋近于 0。',
          '2. P24 会逼近机架铰点附近，速度比出现突变。',
          '3. 速度比 ω2/ω4 = P14P24 / P12P24，极限位置附近会急剧变化',
          '4. 曲柄仍转动但摇杆几乎不动，这就是死点附近特征。'
        ]
      };
    } else if (num === 4) {
      setSlider('fb-l1', 50); setSlider('fb-l2', 150);
      setSlider('fb-l3', 120); setSlider('fb-l4', 100);
      setSlider('fb-omega', 5);
      this.theta = 120 * Math.PI / 180;
      this.examProblem = {
        title: '真题4: 曲柄摇杆不同位置速度比对比',
        given: 'l1=50, l2=150, l3=120, l4=100, ω=5 rad/s, θ=120°',
        find: '拖拽 B 点，对比不同位置下速度比的变化规律',
        steps: [
          '1. 同一机构在不同位置时，P24 的位置会变化。',
          '2. 曲柄与连杆拉直共线时，P24 更靠近远端。',
          '3. 曲柄与连杆重叠共线时，P24 落在 AD 之间。',
          '4. 拖动 B 点旋转，观察速度比的连续变化',
        ]
      };
    } else if (num === 5) {
      setSlider('fb-l1', 80); setSlider('fb-l2', 120);
      setSlider('fb-l3', 100); setSlider('fb-l4', 60);
      setSlider('fb-omega', 4);
      this.theta = 200 * Math.PI / 180;
      this.examProblem = {
        title: '真题5: 速度比符号判断(反向转动)',
        given: 'l1=80, l2=120, l3=100, l4=60, ω=4 rad/s, θ=200°',
        find: '判断 ω2 与 ω4 转向关系，理解速度比负号含义',
        steps: [
          '1. 当 P24 位于 P12 与 P14 之间时，ω2/ω4 > 0（同向）。',
          '2. 当 P24 位于 P12 外侧时，ω2/ω4 < 0（反向）。',
          '3. 本题在 θ=200° 时，速度比为负，说明转向相反。',
          '4. 负号表示：曲柄与摇杆转向相反'
        ]
      };
    }

    this.driverGearAngle = 0;
    this.updateGearRatio();
    try {
      this.updateAnalysis();
    } catch (err) {
      console.error('FourBar.updateAnalysis failed during exam load:', err);
    }
    this.draw();
  },

  drawExamProblem: function(ctx, w) {
    if (!this.examProblem) return;
    var prob = this.examProblem;

    ctx.save();
    var boxW = Math.min(310, w - 16);
    var lineH = 16;
    var boxH = 28 + lineH * (1 + prob.steps.length) + 10;

    var boxTop = 132;
    var titleY = boxTop + 16;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.fillRect(8, boxTop, boxW, boxH);
    ctx.strokeStyle = 'rgba(191, 210, 230, 0.98)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, boxTop, boxW, boxH);

    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(prob.title, 14, titleY);

    ctx.fillStyle = '#475569';
    ctx.font = '10px sans-serif';
    ctx.fillText('已知：' + prob.given, 14, titleY + lineH);

    ctx.fillStyle = '#b8872f';
    ctx.fillText('求解：' + prob.find, 14, titleY + lineH * 2);

    ctx.fillStyle = '#334155';
    ctx.font = '10px sans-serif';
    var stepsY = titleY + lineH * 3;
    for (var i = 0; i < prob.steps.length; i++) {
      ctx.fillText(prob.steps[i], 14, stepsY + i * lineH);
    }

    ctx.restore();
  },

  deadDemoMode: null,
  deadDemoAnimId: null,
  deadDemoAngle: 0,

  stopDeadDemo: function() {
    this.deadDemoMode = null;
    if (this.deadDemoAnimId) {
      cancelAnimationFrame(this.deadDemoAnimId);
      this.deadDemoAnimId = null;
    }
    document.getElementById('fb-dead-info').style.display = 'none';
    if (!this.running) this.draw();
  },

  findNearestDeadPoint: function() {
    var p = this.getParams();
    var bestAngle = 0;
    var bestGamma = 90;
    for (var deg = 0; deg < 360; deg += 0.5) {
      var th = deg * Math.PI / 180;
      var pos = MechMath.fourBarPosition(p.l1, p.l2, p.l3, p.l4, th);
      if (pos) {
        var g = MechMath.rad2deg(pos.gamma);
        if (g < bestGamma) {
          bestGamma = g;
          bestAngle = th;
        }
      }
    }
    return bestAngle;
  },

  deadPointDemo: function() {
    if (this.running) this.toggleRun();
    this.stopDeadDemo();

    var targetAngle = this.findNearestDeadPoint();
    this.deadDemoAngle = this.theta;
    this.deadDemoMode = 'approach';

    document.getElementById('fb-dead-info').style.display = '';
    document.getElementById('fb-dead-status').textContent = '接近死点...';
    document.getElementById('fb-dead-status').style.color = '#fbbf24';

    var self = this;
    var approachSpeed = 0.008;

    function step() {
      if (self.deadDemoMode !== 'approach') return;

      var diff = targetAngle - self.deadDemoAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      if (Math.abs(diff) < 0.005) {
        self.deadDemoAngle = targetAngle;
        self.theta = targetAngle;
        self.deadDemoMode = 'stuck';
        document.getElementById('fb-dead-status').textContent = '卡滞在死点';
        document.getElementById('fb-dead-status').style.color = '#f87171';
        self.draw();
        return;
      }

      self.deadDemoAngle += diff * 0.03;
      self.theta = self.deadDemoAngle;
      self.draw();
      self.deadDemoAnimId = requestAnimationFrame(step);
    }
    step();
  },

  getSynthParams: function() {
    return {
      p1: { x: parseFloat(document.getElementById('fb-sp1x').value), y: parseFloat(document.getElementById('fb-sp1y').value), theta: MechMath.deg2rad(parseFloat(document.getElementById('fb-sp1a').value)) },
      p2: { x: parseFloat(document.getElementById('fb-sp2x').value), y: parseFloat(document.getElementById('fb-sp2y').value), theta: MechMath.deg2rad(parseFloat(document.getElementById('fb-sp2a').value)) },
      p3: { x: parseFloat(document.getElementById('fb-sp3x').value), y: parseFloat(document.getElementById('fb-sp3y').value), theta: MechMath.deg2rad(parseFloat(document.getElementById('fb-sp3a').value)) }
    };
  },

  solveSynthesis: function() {
    var sp = this.getSynthParams();
    var positions = [sp.p1, sp.p2, sp.p3];
    var bLocal = { x: parseFloat(document.getElementById('fb-sb-locx').value), y: parseFloat(document.getElementById('fb-sb-locy').value) };
    var cLocal = { x: parseFloat(document.getElementById('fb-sc-locx').value), y: parseFloat(document.getElementById('fb-sc-locy').value) };

    var result = MechMath.fourBarSynthesis3Pos(positions, bLocal, cLocal);
    if (!result) {
      document.getElementById('fb-synth-info').textContent = '求解失败：三点共线或参数不合理';
      document.getElementById('fb-synth-info').style.color = '#f87171';
      this.synthResult = null;
      if (!this.running) this.draw();
      return;
    }

    this.synthResult = result;

    var info = 'A(' + result.A.x.toFixed(1) + ',' + result.A.y.toFixed(1) + ') '
             + 'D(' + result.D.x.toFixed(1) + ',' + result.D.y.toFixed(1) + ') | '
      + ' l₁=' + result.l1.toFixed(1) + ' l₂=' + result.l2.toFixed(1)
      + ' l₃=' + result.l3.toFixed(1) + ' l₄=' + result.l4.toFixed(1);
    document.getElementById('fb-synth-info').textContent = info;
    document.getElementById('fb-synth-info').style.color = '#34d399';

    if (!this.running) this.draw();
  },

  applySynthesis: function() {
    if (!this.synthResult) return;
    var r = this.synthResult;

    function setSlider(id, val) {
      var el = document.getElementById(id);
      el.value = val;
      var valEl = document.getElementById(id + '-val');
      valEl.textContent = parseFloat(val).toFixed(el.step && el.step < 1 ? 1 : 0);
    }

    setSlider('fb-l1', Math.round(r.l1));
    setSlider('fb-l2', Math.round(r.l2));
    setSlider('fb-l3', Math.round(r.l3));
    setSlider('fb-l4', Math.round(r.l4));

    this.theta = r.theta1Init;
    if (this.theta < 0) this.theta += Math.PI * 2;
    this.tracePoints = [];
    this.couplerTracePoints = [];
    this.updateGearRatio();
    try {
      this.updateAnalysis();
    } catch (err) {
      console.error('FourBar.updateAnalysis failed during synthesis apply:', err);
    }
    this.draw();
  },

  clearSynthesis: function() {
    this.synthResult = null;
    document.getElementById('fb-synth-info').textContent = '';
    if (!this.running) this.draw();
  },

  drawSynthesisResult: function(ctx, canvasW, canvasH) {
    var r = this.synthResult;
    if (!r) return;

    ctx.save();

    var colors = ['#f87171', '#fbbf24', '#34d399'];
    var labels = ['位置1', '位置2', '位置3'];
    var sp = this.getSynthParams();
    var positions = [sp.p1, sp.p2, sp.p3];

    for (var i = 0; i < 3; i++) {
      var p = positions[i];
      var ct = Math.cos(p.theta), st = Math.sin(p.theta);
      var Bi = r.B[i], Ci = r.C[i];
      var bSx = this.ox + Bi.x * this.scale, bSy = this.oy - Bi.y * this.scale;
      var cSx = this.ox + Ci.x * this.scale, cSy = this.oy - Ci.y * Ci.y * 0 + this.oy - Ci.y * this.scale;
      cSx = this.ox + Ci.x * this.scale;
      cSy = this.oy - Ci.y * this.scale;

      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(bSx, bSy);
      ctx.lineTo(cSx, cSy);
      ctx.stroke();

      var pSx = this.ox + p.x * this.scale, pSy = this.oy - p.y * this.scale;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(pSx, pSy, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pSx, pSy - 10);

      ctx.fillStyle = colors[i];
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(bSx, bSy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cSx, cSy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    var aSx = this.ox + r.A.x * this.scale, aSy = this.oy - r.A.y * this.scale;
    var dSx = this.ox + r.D.x * this.scale, dSy = this.oy - r.D.y * this.scale;

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(aSx, aSy);
    ctx.lineTo(dSx, dSy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(aSx, aSy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(dSx, dSy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A*', aSx, aSy + 18);
    ctx.fillText('D*', dSx, dSy + 18);

    var boxW = Math.min(280, canvasW * 0.4);
    var boxH = 90;
    var boxX = 8;
    var boxY = canvasH - boxH - 10;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('三位置综合结果', boxX + 8, boxY + 16);

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('固定铰链 A*(' + r.A.x.toFixed(1) + ', ' + r.A.y.toFixed(1) + ')', boxX + 8, boxY + 32);
    ctx.fillText('固定铰链 D*(' + r.D.x.toFixed(1) + ', ' + r.D.y.toFixed(1) + ')', boxX + 8, boxY + 46);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('l1=' + r.l1.toFixed(1) + '  l2=' + r.l2.toFixed(1) + '  l3=' + r.l3.toFixed(1) + '  l4=' + r.l4.toFixed(1), boxX + 8, boxY + 62);

    var type = MechMath.fourBarType(r.l1, r.l2, r.l3, r.l4);
    ctx.fillStyle = type.indexOf('不满足') >= 0 ? '#f87171' : '#34d399';
    ctx.fillText('类型: ' + type, boxX + 8, boxY + 78);

    ctx.restore();
  },

  exportData: function() {
    var p = this.getParams();
    var gp = this.getGearParams();
    var lines = [
      '参数,值',
      '曲柄长度l1,' + p.l1,
      '连杆长度l2,' + p.l2,
      '摇杆长度l3,' + p.l3,
      '机架长度l4,' + p.l4,
      '曲柄转速,' + p.omega,
      '机构类型,' + document.getElementById('fb-type').textContent,
      '最小传动角,' + document.getElementById('fb-gamma-min').textContent
    ];

    if (this.gammaHistory.length > 0) {
      lines.push('');
      lines.push('角度(°),传动角(°)');
      for (var i = 0; i < this.gammaHistory.length; i++) {
        lines.push(i + ',' + this.gammaHistory[i].toFixed(2));
      }
    }

    var BOM = '\uFEFF';
    var blob = new Blob([BOM + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'fourbar_data.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
