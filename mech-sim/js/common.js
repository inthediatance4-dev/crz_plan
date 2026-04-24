﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿var MechMath = {
  deg2rad: function(d) { return d * Math.PI / 180; },
  rad2deg: function(r) { return r * 180 / Math.PI; },
  clamp: function(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },

  solveTriangle: function(a, b, c) {
    var cosA = (b * b + c * c - a * a) / (2 * b * c);
    cosA = MechMath.clamp(cosA, -1, 1);
    return Math.acos(cosA);
  },

  fourBarPosition: function(l1, l2, l3, l4, theta1) {
    var BDx = l4 - l1 * Math.cos(theta1);
    var BDy = -l1 * Math.sin(theta1);
    var BD = Math.sqrt(BDx * BDx + BDy * BDy);
    if (BD > l2 + l3 || BD < Math.abs(l2 - l3) || BD < 1e-9) return null;

    var beta = Math.atan2(BDy, BDx);
    var psi = MechMath.solveTriangle(l3, l2, BD);
    if (psi === null) return null;

    var theta3 = beta + psi;
    var Bx = l1 * Math.cos(theta1);
    var By = l1 * Math.sin(theta1);
    var Cx = Bx + l2 * Math.cos(theta3);
    var Cy = By + l2 * Math.sin(theta3);

    var theta2 = Math.atan2(Cy, Cx);
    var gamma = MechMath.solveTriangle(l3, l2, BD);

    return {
      B: { x: Bx, y: By },
      C: { x: Cx, y: Cy },
      theta2: theta2,
      theta3: theta3,
      gamma: gamma
    };
  },

  fourBarVelocity: function(l1, l2, l3, l4, theta1, omega1) {
    var pos = this.fourBarPosition(l1, l2, l3, l4, theta1);
    if (!pos) return null;

    var theta3 = pos.theta3;
    var gamma = pos.gamma;
    if (Math.abs(Math.sin(gamma)) < 1e-9) return null;

    var omega3 = omega1 * l1 * Math.sin(theta3 - theta1) / (l3 * Math.sin(gamma));
    var omega2 = omega1 * l1 * Math.sin(theta1 - theta3 + gamma) / (l2 * Math.sin(gamma));

    var vB = { x: -omega1 * l1 * Math.sin(theta1), y: omega1 * l1 * Math.cos(theta1) };
    var vC = { x: -omega3 * l3 * Math.sin(theta3), y: omega3 * l3 * Math.cos(theta3) };
    var vCB = { x: vC.x - vB.x, y: vC.y - vB.y };

    return {
      vB: vB, vC: vC, vCB: vCB,
      omega2: omega2, omega3: omega3
    };
  },

  fourBarAcceleration: function(l1, l2, l3, l4, theta1, omega1) {
    var pos = this.fourBarPosition(l1, l2, l3, l4, theta1);
    if (!pos) return null;

    var vel = this.fourBarVelocity(l1, l2, l3, l4, theta1, omega1);
    if (!vel) return null;

    var theta3 = pos.theta3;
    var gamma = pos.gamma;
    var omega2 = vel.omega2;
    var omega3 = vel.omega3;

    var aBn = omega1 * omega1 * l1;
    var aB = { x: -aBn * Math.cos(theta1), y: -aBn * Math.sin(theta1) };

    var aCBn = omega2 * omega2 * l2;
    var aCB = { x: -aCBn * Math.cos(theta3), y: -aCBn * Math.sin(theta3) };

    var sinGamma = Math.sin(gamma);
    if (Math.abs(sinGamma) < 1e-9) return null;

    var aCn = omega3 * omega3 * l3;
    var aC = { x: -aCn * Math.cos(theta3), y: -aCn * Math.sin(theta3) };

    var alpha3_num = aB.x * Math.sin(theta3) - aB.y * Math.cos(theta3)
                   + aCB.x * Math.sin(theta3) - aCB.y * Math.cos(theta3);
    var alpha3 = alpha3_num / (l3 * sinGamma);

    var aCt_x = -alpha3 * l3 * Math.sin(theta3);
    var aCt_y = alpha3 * l3 * Math.cos(theta3);
    var aCfull = { x: aC.x + aCt_x, y: aC.y + aCt_y };

    var aCBt_x = aCfull.x - aB.x - aCB.x;
    var aCBt_y = aCfull.y - aB.y - aCB.y;
    var aCBfull = { x: aCB.x + aCBt_x, y: aCB.y + aCBt_y };

    return {
      aB: aB, aC: aCfull, aCB: aCBfull,
      aBn: aB, aCBn: aCB, aCn: aC,
      alpha3: alpha3
    };
  },

  circleCenter: function(x1, y1, x2, y2, x3, y3) {
    var ax = (x1 + x2) / 2, ay = (y1 + y2) / 2;
    var bx = (x2 + x3) / 2, by = (y2 + y3) / 2;
    var dx1 = x2 - x1, dy1 = y2 - y1;
    var dx2 = x3 - x2, dy2 = y3 - y2;
    var det = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(det) < 1e-9) return null;
    var t = ((ax - bx) * dy2 - (ay - by) * dx2) / det;
    return { x: ax + t * dy1, y: ay - t * dx1 };
  },

  fourBarSynthesis3Pos: function(positions, bLocal, cLocal) {
    var cos = Math.cos, sin = Math.sin;
    var B = [], C = [];
    for (var i = 0; i < 3; i++) {
      var p = positions[i];
      var ct = cos(p.theta), st = sin(p.theta);
      B.push({ x: p.x + ct * bLocal.x - st * bLocal.y, y: p.y + st * bLocal.x + ct * bLocal.y });
      C.push({ x: p.x + ct * cLocal.x - st * cLocal.y, y: p.y + st * cLocal.x + ct * cLocal.y });
    }

    var A = this.circleCenter(B[0].x, B[0].y, B[1].x, B[1].y, B[2].x, B[2].y);
    var D = this.circleCenter(C[0].x, C[0].y, C[1].x, C[1].y, C[2].x, C[2].y);
    if (!A || !D) return null;

    var l1 = Math.sqrt((B[0].x - A.x) * (B[0].x - A.x) + (B[0].y - A.y) * (B[0].y - A.y));
    var l2 = Math.sqrt((C[0].x - B[0].x) * (C[0].x - B[0].x) + (C[0].y - B[0].y) * (C[0].y - B[0].y));
    var l3 = Math.sqrt((C[0].x - D.x) * (C[0].x - D.x) + (C[0].y - D.y) * (C[0].y - D.y));
    var l4 = Math.sqrt((D.x - A.x) * (D.x - A.x) + (D.y - A.y) * (D.y - A.y));

    var theta1Init = Math.atan2(B[0].y - A.y, B[0].x - A.x);

    return {
      A: A, D: D, B: B, C: C,
      l1: l1, l2: l2, l3: l3, l4: l4,
      theta1Init: theta1Init,
      bLocal: bLocal, cLocal: cLocal
    };
  },

  fourBarType: function(l1, l2, l3, l4) {
    var bars = [l1, l2, l3, l4];
    var sum = bars[0] + bars[1] + bars[2] + bars[3];
    var maxBar = Math.max.apply(null, bars);
    var rest = sum - maxBar;
    if (rest <= maxBar) return '不满足杆长条件';
    var shortest = Math.min.apply(null, bars);
    if (shortest === l1) return '双曲柄机构';
    if (shortest === l4) return '曲柄摇杆机构';
    return '双摇杆机构';
  },

  crankSliderPosition: function(r, l, e, theta) {
    var sinT = Math.sin(theta);
    var cosT = Math.cos(theta);
    var discriminant = l * l - (e - r * sinT) * (e - r * sinT);
    if (discriminant < 0) return null;
    var x = r * cosT + Math.sqrt(discriminant);
    var y = e;
    var phi = Math.atan2(y - r * sinT, x - r * cosT);
    var pressureAngle = Math.abs(Math.PI / 2 - Math.abs(phi));
    return {
      B: { x: r * cosT, y: r * sinT },
      C: { x: x, y: y },
      phi: phi,
      pressureAngle: pressureAngle
    };
  },

  camDisplacement: function(phi, phi1, phi2, phi3, h, riseLaw, returnLaw) {
    if (phi >= 0 && phi < phi1) {
      var t = phi / phi1;
      return MechMath._motionLaw(t, h, phi1, riseLaw);
    } else if (phi >= phi1 && phi < phi1 + phi2) {
      return { s: h, v: 0, a: 0, j: 0 };
    } else if (phi >= phi1 + phi2 && phi < phi1 + phi2 + phi3) {
      var t2 = (phi - phi1 - phi2) / phi3;
      var ret = MechMath._motionLaw(t2, h, phi3, returnLaw);
      return { s: h - ret.s, v: -ret.v, a: -ret.a, j: -ret.j };
    } else {
      return { s: 0, v: 0, a: 0, j: 0 };
    }
  },

  _motionLaw: function(t, h, phi, law) {
    var omega = 1;
    var s, v, a, j;
    switch (law) {
      case 'simple-harmonic':
        s = h / 2 * (1 - Math.cos(Math.PI * t));
        v = h * Math.PI / (2 * phi) * Math.sin(Math.PI * t) * omega;
        a = h * Math.PI * Math.PI / (2 * phi * phi) * Math.cos(Math.PI * t) * omega * omega;
        j = -h * Math.PI * Math.PI * Math.PI / (2 * phi * phi * phi) * Math.sin(Math.PI * t) * omega * omega * omega;
        break;
      case 'cycloidal':
        s = h * (t - Math.sin(2 * Math.PI * t) / (2 * Math.PI));
        v = h / phi * (1 - Math.cos(2 * Math.PI * t)) * omega;
        a = h * 2 * Math.PI / (phi * phi) * Math.sin(2 * Math.PI * t) * omega * omega;
        j = h * 4 * Math.PI * Math.PI / (phi * phi * phi) * Math.cos(2 * Math.PI * t) * omega * omega * omega;
        break;
      case 'poly5':
        s = h * (10 * t * t * t - 15 * t * t * t * t + 6 * t * t * t * t * t);
        v = h / phi * (30 * t * t - 60 * t * t * t + 30 * t * t * t * t) * omega;
        a = h / (phi * phi) * (60 * t - 180 * t * t + 120 * t * t * t) * omega * omega;
        j = h / (phi * phi * phi) * (60 - 360 * t + 360 * t * t) * omega * omega * omega;
        break;
      default:
        s = 0; v = 0; a = 0; j = 0;
    }
    return { s: s, v: v, a: a, j: j };
  },

  involute: function(rb, theta) {
    return {
      x: rb * (Math.cos(theta) + theta * Math.sin(theta)),
      y: rb * (Math.sin(theta) - theta * Math.cos(theta))
    };
  },

  gearContactRatio: function(m, z1, z2, alpha) {
    var ra1 = m * (z1 / 2 + 1);
    var ra2 = m * (z2 / 2 + 1);
    var rb1 = m * z1 / 2 * Math.cos(alpha);
    var rb2 = m * z2 / 2 * Math.cos(alpha);
    var a = m * (z1 + z2) / 2;
    var pb = Math.PI * m * Math.cos(alpha);
    var ga = Math.sqrt(ra1 * ra1 - rb1 * rb1) + Math.sqrt(ra2 * ra2 - rb2 * rb2) - a * Math.sin(alpha);
    return ga / pb;
  }
};

var CanvasUtil = {
  moduleGridVisible: {},

  getActiveTabId: function() {
    var active = document.querySelector('.tab-btn.active');
    return active ? active.getAttribute('data-tab') : '';
  },

  isGridVisible: function(tabId) {
    var key = tabId || this.getActiveTabId();
    return this.moduleGridVisible[key] !== false;
  },

  fillPanelBackground: function(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  },

  fillCurveBackground: function(ctx, x, y, w, h) {
    if (arguments.length === 3) {
      h = y;
      w = x;
      x = 0;
      y = 0;
    }
    if (![x, y, w, h].every(Number.isFinite) || w < 1 || h < 1) return;
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  },

  setupHiDPI: function(canvas, container) {
    var dpr = window.devicePixelRatio || 1;
    var rect = container.getBoundingClientRect();
    var cs = getComputedStyle(container);
    var w = Math.round(rect.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    var h = Math.round(rect.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));

    if (w < 1 || h < 1) return { w: 0, h: 0, ctx: canvas.getContext('2d'), dpr: dpr };

    if (canvas._cacheW === w && canvas._cacheH === h && canvas._cacheDpr === dpr) {
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h, ctx: ctx, dpr: dpr };
    }

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas._cacheW = w;
    canvas._cacheH = h;
    canvas._cacheDpr = dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { w: w, h: h, ctx: ctx, dpr: dpr };
  },

  drawGrid: function(ctx, w, h, step) {
    if (!this.isGridVisible()) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 0.5;
    for (var x = 0; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (var y = 0; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(71,85,105,0.18)';
    ctx.lineWidth = 1;
    for (var x2 = 0; x2 < w; x2 += step * 5) {
      ctx.beginPath(); ctx.moveTo(x2, 0); ctx.lineTo(x2, h); ctx.stroke();
    }
    for (var y2 = 0; y2 < h; y2 += step * 5) {
      ctx.beginPath(); ctx.moveTo(0, y2); ctx.lineTo(w, y2); ctx.stroke();
    }
    ctx.restore();
  },

  _metalGrad: function(ctx, x1, y1, x2, y2, baseR, baseG, baseB) {
    var g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, 'rgba(' + (baseR + 40) + ',' + (baseG + 40) + ',' + (baseB + 50) + ',1)');
    g.addColorStop(0.2, 'rgba(' + (baseR + 70) + ',' + (baseG + 70) + ',' + (baseB + 80) + ',1)');
    g.addColorStop(0.45, 'rgba(' + (baseR + 100) + ',' + (baseG + 100) + ',' + (baseB + 110) + ',1)');
    g.addColorStop(0.55, 'rgba(' + (baseR + 60) + ',' + (baseG + 60) + ',' + (baseB + 70) + ',1)');
    g.addColorStop(0.8, 'rgba(' + (baseR + 30) + ',' + (baseG + 30) + ',' + (baseB + 40) + ',1)');
    g.addColorStop(1, 'rgba(' + baseR + ',' + baseG + ',' + (baseB + 10) + ',1)');
    return g;
  },

  drawRealLink: function(ctx, x1, y1, x2, y2, width, color) {
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.1) return;
    var nx = -dy / len * width / 2;
    var ny = dx / len * width / 2;
    var r = width / 2;

    ctx.save();
    var base = color || [80, 90, 110];
    var fill = 'rgba(' + base[0] + ',' + base[1] + ',' + base[2] + ',0.12)';
    var stroke = 'rgb(' + Math.max(base[0] - 12, 0) + ',' + Math.max(base[1] - 12, 0) + ',' + Math.max(base[2] - 12, 0) + ')';

    ctx.beginPath();
    ctx.moveTo(x1 + nx, y1 + ny);
    ctx.lineTo(x2 + nx, y2 + ny);
    ctx.arc(x2, y2, r, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
    ctx.lineTo(x1 - nx, y1 - ny);
    ctx.arc(x1, y1, r, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
    ctx.closePath();

    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = 'rgba(15,23,42,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  },

  drawRealPin: function(ctx, x, y, outerR, innerR) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, outerR, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (innerR > 0) {
      ctx.beginPath();
      ctx.arc(x, y, innerR, 0, Math.PI * 2);
      ctx.fillStyle = '#64748b';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
    ctx.restore();
  },

  drawRealGround: function(ctx, x, y, w, vertical) {
    ctx.save();
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;

    if (vertical) {
      ctx.fillRect(x - 6, y, 12, w);
      ctx.strokeRect(x - 6, y, 12, w);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      var step = 7;
      for (var i = 0; i < w; i += step) {
        ctx.beginPath();
        ctx.moveTo(x - 6, y + i);
        ctx.lineTo(x - 14, y + i + step);
        ctx.stroke();
      }
    } else {
      ctx.fillRect(x, y - 6, w, 12);
      ctx.strokeRect(x, y - 6, w, 12);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      var step2 = 7;
      for (var j = 0; j < w; j += step2) {
        ctx.beginPath();
        ctx.moveTo(x + j, y + 6);
        ctx.lineTo(x + j - 8, y + 14);
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  drawRealSlider: function(ctx, cx, cy, w, h, guideY) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;

    var grad = this._metalGrad(ctx, cx - w / 2, cy - h / 2, cx - w / 2, cy + h / 2, 70, 80, 100);
    ctx.fillStyle = grad;
    ctx.beginPath();
    var r = 4;
    ctx.moveTo(cx - w / 2 + r, cy - h / 2);
    ctx.lineTo(cx + w / 2 - r, cy - h / 2);
    ctx.arcTo(cx + w / 2, cy - h / 2, cx + w / 2, cy - h / 2 + r, r);
    ctx.lineTo(cx + w / 2, cy + h / 2 - r);
    ctx.arcTo(cx + w / 2, cy + h / 2, cx + w / 2 - r, cy + h / 2, r);
    ctx.lineTo(cx - w / 2 + r, cy + h / 2);
    ctx.arcTo(cx - w / 2, cy + h / 2, cx - w / 2, cy + h / 2 - r, r);
    ctx.lineTo(cx - w / 2, cy - h / 2 + r);
    ctx.arcTo(cx - w / 2, cy - h / 2, cx - w / 2 + r, cy - h / 2, r);
    ctx.closePath();
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(180,190,200,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(cx - w / 2 + 3, cy - h / 2 + 2, w - 6, h * 0.3);

    ctx.strokeStyle = 'rgba(60,70,80,0.4)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 5, cy);
    ctx.lineTo(cx + w / 2 - 5, cy);
    ctx.stroke();

    ctx.restore();
  },

  drawRealGuideRail: function(ctx, x1, y1, x2, y2, railW) {
    ctx.save();
    var grad = this._metalGrad(ctx, x1, y1 - railW, x1, y1 + railW, 50, 55, 65);
    ctx.fillStyle = grad;
    ctx.fillRect(x1, y1 - railW / 2, x2 - x1, railW);
    ctx.strokeStyle = 'rgba(100,110,120,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x1, y1 - railW / 2, x2 - x1, railW);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x1, y1 - railW / 2, x2 - x1, railW * 0.3);
    ctx.restore();
  },

  drawAngleArc: function(ctx, cx, cy, r, startAngle, endAngle, color, label) {
    ctx.save();
    ctx.strokeStyle = color || '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.stroke();
    if (label) {
      var midAngle = (startAngle + endAngle) / 2;
      var lx = cx + (r + 12) * Math.cos(midAngle);
      var ly = cy + (r + 12) * Math.sin(midAngle);
      ctx.fillStyle = color || '#fbbf24';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  },

  drawCurveChart: function(ctx, w, h, datasets, title) {
    var margin = { top: 38, right: 44, bottom: 42, left: 48 };
    var pw = w - margin.left - margin.right;
    var ph = h - margin.top - margin.bottom;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#374151';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title || '', w / 2, 20);

    var leftDs = datasets[0] || { data: [] };
    var rightDs = datasets[1] || datasets[0] || { data: [] };
    function extent(data) {
      var vals = data.filter(function(v) { return Number.isFinite(v); });
      if (!vals.length) return { min: -1, max: 1 };
      var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      var pad = (max - min) * 0.12 || 1;
      return { min: min - pad, max: max + pad };
    }
    var extents = datasets.map(function(ds) {
      return extent(ds.data || []);
    });
    var left = extents[0] || extent([]);
    var right = extents[1] || left;
    function yFor(v, ex) {
      return margin.top + (1 - (v - ex.min) / Math.max(0.0001, ex.max - ex.min)) * ph;
    }

    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var yy = margin.top + ph * i / 4;
      ctx.beginPath(); ctx.moveTo(margin.left, yy); ctx.lineTo(margin.left + pw, yy); ctx.stroke();
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText((left.max - (left.max - left.min) * i / 4).toFixed(0), margin.left - 7, yy + 3);
      ctx.textAlign = 'left';
      ctx.fillText((right.max - (right.max - right.min) * i / 4).toFixed(0), margin.left + pw + 7, yy + 3);
    }
    for (var gx = 0; gx <= 4; gx++) {
      var xx = margin.left + pw * gx / 4;
      ctx.beginPath(); ctx.moveTo(xx, margin.top); ctx.lineTo(xx, margin.top + ph); ctx.stroke();
    }

    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + ph);
    ctx.lineTo(margin.left + pw, margin.top + ph);
    ctx.moveTo(margin.left + pw, margin.top);
    ctx.lineTo(margin.left + pw, margin.top + ph);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    [0, 90, 180, 270, 360].forEach(function(v) {
      var px = margin.left + (v / 360) * pw;
      ctx.fillText(String(v), px, h - 22);
    });
    ctx.fillText('曲柄转角 θ1 (°)', margin.left + pw / 2, h - 7);
    ctx.save();
    ctx.translate(14, margin.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('角位移 θ3 (°)', 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(w - 10, margin.top + ph / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('角速度 ω3 (°/s)', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(margin.left, margin.top, pw, ph);
    ctx.clip();

    datasets.forEach(function(ds, idx) {
      var ex = idx === 0 ? left : (idx === 1 ? right : (extents[idx] || left));
      ctx.strokeStyle = ds.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      var hasPoint = false;
      for (var j = 0; j < ds.data.length; j++) {
        var px = margin.left + (j / Math.max(1, ds.data.length - 1)) * pw;
        var value = ds.data[j];
        if (!Number.isFinite(value)) {
          hasPoint = false;
          continue;
        }
        var py = yFor(value, ex);
        if (!hasPoint) {
          ctx.moveTo(px, py);
          hasPoint = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    });
    ctx.restore();

    var legendY = 27;
    datasets.forEach(function(ds, idx) {
      var lx = margin.left + 10 + idx * 110;
      ctx.fillStyle = ds.color;
      ctx.fillRect(lx, legendY, 12, 3);
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(ds.label, lx + 16, legendY + 4);
    });

    ctx.restore();
  }
};

var BalanceFlywheel = {
  ensureUI: function() {},
  init: function() {},
  updateAnalysis: function() {},
  draw: function() {},
  drawCurves: function() {},
  toggleRun: function() {},
  reset: function() {},
  stepForward: function() {}
};
