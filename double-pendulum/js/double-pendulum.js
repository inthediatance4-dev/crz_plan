var DoublePendulum = {
  running: false,
  animId: null,
  time: 0,
  timeDirection: 1,
  pendulums: [],
  trailCtx: null,
  mainCtx: null,
  phaseCtx: null,
  lyapunovSum: 0,
  lyapunovCount: 0,
  lyapunovRef: 0,
  activePreset: "",
  scale: 180,
  panX: 0,
  panY: 0,
  panning: false,
  colorTime: 0,
  poincarePoints: [],
  prevTheta1: null,
  lastStrobeTime: 0,
  particles: [],
  maxParticles: 1500,

  init: function() {
    var self = this;
    this.trailCanvas = document.getElementById("dp-trail-canvas");
    this.mainCanvas = document.getElementById("dp-canvas");
    this.phaseCanvas = document.getElementById("dp-phase-canvas");
    this.trailCtx = this.trailCanvas.getContext("2d");
    this.mainCtx = this.mainCanvas.getContext("2d");
    this.phaseCtx = this.phaseCanvas.getContext("2d");

    this.resizeCanvases();
    window.addEventListener("resize", function() {
      self.resizeCanvases();
      self.draw();
    });

    [
      "dp-g", "dp-l1", "dp-l2", "dp-m1", "dp-m2", "dp-damp",
      "dp-theta1", "dp-theta2", "dp-count", "dp-delta",
      "dp-trail-width", "dp-dt", "dp-speed"
    ].forEach(function(id) {
      var el = document.getElementById(id);
      var valEl = document.getElementById(id + "-val");
      if (!el) return;
      el.addEventListener("input", function() {
        if (valEl) valEl.textContent = self.formatValue(el.value, el.step);
        if (!self.running) self.draw();
      });
    });

    document.getElementById("dp-play").addEventListener("click", function() { self.toggleRun(); });
    document.getElementById("dp-reverse").addEventListener("click", function() { self.reverseTime(); });
    document.getElementById("dp-step").addEventListener("click", function() { self.stepForward(); });
    document.getElementById("dp-reset").addEventListener("click", function() { self.reset(); });
    document.getElementById("dp-clear-trail").addEventListener("click", function() { self.clearTrail(); });
    document.getElementById("dp-export").addEventListener("click", function() { self.exportImage(); });

    document.getElementById("dp-show-phase").addEventListener("change", function() {
      self.phaseCanvas.style.display = this.checked ? "block" : "none";
    });
    document.getElementById("dp-color-theme").addEventListener("change", function() { self.applyColorTheme(); });
    document.getElementById("dp-color-mode").addEventListener("change", function() { if (!self.running) self.draw(); });

    document.querySelectorAll("[data-toggle]").forEach(function(h3) {
      h3.addEventListener("click", function() {
        this.parentElement.classList.toggle("open");
      });
    });

    document.getElementById("dp-help-btn").addEventListener("click", function() {
      document.getElementById("dp-help-overlay").style.display = "flex";
    });
    document.getElementById("dp-help-close").addEventListener("click", function() {
      document.getElementById("dp-help-overlay").style.display = "none";
    });
    document.getElementById("dp-help-overlay").addEventListener("click", function(e) {
      if (e.target === this) this.style.display = "none";
    });

    document.querySelectorAll("[data-preset]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        self.applyPreset(this.getAttribute("data-preset"));
      });
    });

    var canvas = this.mainCanvas;
    canvas.addEventListener("wheel", function(e) {
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var delta = e.deltaY > 0 ? 0.9 : 1.1;
      var newScale = Math.max(30, Math.min(600, self.scale * delta));
      self.panX = mx - (mx - self.panX) * (newScale / self.scale);
      self.panY = my - (my - self.panY) * (newScale / self.scale);
      self.scale = newScale;
      if (!self.running) self.draw();
    }, { passive: false });
    canvas.style.cursor = "grab";
    canvas.addEventListener("mousedown", function(e) {
      if (e.button !== 0 && e.button !== 1) return;
      e.preventDefault();
      self.panning = true;
      self.panStartX = e.clientX;
      self.panStartY = e.clientY;
      self.panStartPanX = self.panX;
      self.panStartPanY = self.panY;
      canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("mousemove", function(e) {
      if (!self.panning) return;
      self.panX = self.panStartPanX + (e.clientX - self.panStartX);
      self.panY = self.panStartPanY + (e.clientY - self.panStartY);
      if (!self.running) self.draw();
    });
    ["mouseup", "mouseleave"].forEach(function(type) {
      canvas.addEventListener(type, function() {
        if (!self.panning) return;
        self.panning = false;
        canvas.style.cursor = "grab";
      });
    });

    this.reset();
  },

  formatValue: function(value, step) {
    var decimals = step && step.indexOf(".") >= 0 ? step.split(".")[1].length : 0;
    return parseFloat(value).toFixed(decimals);
  },

  resizeCanvases: function() {
    var area = this.mainCanvas.parentElement;
    var w = area.clientWidth;
    var h = area.clientHeight;
    var dpr = window.devicePixelRatio || 1;
    [this.mainCanvas, this.trailCanvas].forEach(function(c) {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = w + "px";
      c.style.height = h + "px";
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    this.phaseCanvas.width = 240 * dpr;
    this.phaseCanvas.height = 240 * dpr;
    this.phaseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.canvasW = w;
    this.canvasH = h;
  },

  getParams: function() {
    return {
      g: parseFloat(document.getElementById("dp-g").value),
      l1: parseFloat(document.getElementById("dp-l1").value),
      l2: parseFloat(document.getElementById("dp-l2").value),
      m1: parseFloat(document.getElementById("dp-m1").value),
      m2: parseFloat(document.getElementById("dp-m2").value),
      damp: parseFloat(document.getElementById("dp-damp").value),
      theta1: parseFloat(document.getElementById("dp-theta1").value) * Math.PI / 180,
      theta2: parseFloat(document.getElementById("dp-theta2").value) * Math.PI / 180,
      count: parseInt(document.getElementById("dp-count").value, 10),
      delta: parseFloat(document.getElementById("dp-delta").value) * Math.PI / 180,
      trailWidth: parseFloat(document.getElementById("dp-trail-width").value),
      dt: parseFloat(document.getElementById("dp-dt").value),
      speed: parseInt(document.getElementById("dp-speed").value, 10),
      showPendulum: document.getElementById("dp-show-pendulum").checked,
      showTrail: document.getElementById("dp-show-trail").checked,
      showPhase: document.getElementById("dp-show-phase").checked,
      fadeTrail: document.getElementById("dp-fade-trail").checked,
      glow: document.getElementById("dp-glow").checked,
      colorTheme: document.getElementById("dp-color-theme").value,
      colorMode: document.getElementById("dp-color-mode").value,
      drawMode: document.getElementById("dp-draw-mode").value
    };
  },

  setSlider: function(id, val) {
    var el = document.getElementById(id);
    if (!el) return;
    el.value = val;
    var valEl = document.getElementById(id + "-val");
    if (valEl) valEl.textContent = this.formatValue(val, el.step);
  },

  updatePresetSelection: function(name) {
    document.querySelectorAll("[data-preset]").forEach(function(btn) {
      btn.classList.toggle("active", btn.getAttribute("data-preset") === name);
    });
  },

  applyPreset: function(name) {
    this.activePreset = name;
    this.updatePresetSelection(name);
    var presets = {
      fireworks: { g:9.81, l1:1, l2:1, m1:1, m2:1, damp:0, theta1:170, theta2:155, count:3, delta:0.01, drawMode:"spark", colorMode:"time", colorTheme:"fire", glow:true },
      flower: { g:9.81, l1:1, l2:1, m1:1, m2:1, damp:0, theta1:90, theta2:60, count:1, delta:0.001, drawMode:"tip", colorMode:"time", colorTheme:"rainbow" },
      mandala: { g:9.81, l1:1, l2:1, m1:1, m2:1, damp:0, theta1:60, theta2:45, count:1, delta:0.001, drawMode:"mandala", colorMode:"time", colorTheme:"neon" },
      ribbon: { g:9.81, l1:1.2, l2:0.8, m1:1, m2:1, damp:0, theta1:100, theta2:70, count:3, delta:0.05, drawMode:"strobe", colorMode:"pendulum", colorTheme:"ocean" },
      starfield: { g:9.81, l1:2.0, l2:1.5, m1:1, m2:1, damp:0, theta1:170, theta2:160, count:5, delta:0.02, drawMode:"strobe", colorMode:"pendulum", colorTheme:"ocean", scale:70, showPendulum:false },
      lissajous: { g:9.81, l1:1, l2:1, m1:1, m2:1, damp:0, theta1:30, theta2:20, count:1, delta:0.001, drawMode:"dual", colorMode:"time", colorTheme:"pastel" },
      springmountain: { g:9.81, l1:1.45, l2:1.1, m1:1.0, m2:0.9, damp:0.001, theta1:118, theta2:84, count:3, delta:0.018, drawMode:"dual", colorMode:"pendulum", colorTheme:"mono", scale:132, glow:true, fadeTrail:true, showPendulum:true, showTrail:true, showPhase:false, trailWidth:1.1 },
      damped: { g:9.81, l1:1, l2:1, m1:1, m2:1, damp:0.015, theta1:150, theta2:120, count:1, delta:0.001, drawMode:"tip", colorMode:"time", colorTheme:"fire" }
    };
    var p = presets[name];
    if (!p) return;
    this.setSlider("dp-g", p.g);
    this.setSlider("dp-l1", p.l1);
    this.setSlider("dp-l2", p.l2);
    this.setSlider("dp-m1", p.m1);
    this.setSlider("dp-m2", p.m2);
    this.setSlider("dp-damp", p.damp);
    this.setSlider("dp-theta1", p.theta1);
    this.setSlider("dp-theta2", p.theta2);
    this.setSlider("dp-count", p.count);
    this.setSlider("dp-delta", p.delta);
    if (p.trailWidth) this.setSlider("dp-trail-width", p.trailWidth);
    if (p.drawMode) document.getElementById("dp-draw-mode").value = p.drawMode;
    if (p.colorMode) document.getElementById("dp-color-mode").value = p.colorMode;
    if (p.colorTheme) document.getElementById("dp-color-theme").value = p.colorTheme;
    if (p.scale) this.scale = p.scale;
    document.getElementById("dp-show-pendulum").checked = p.showPendulum !== undefined ? p.showPendulum : true;
    document.getElementById("dp-show-trail").checked = p.showTrail !== undefined ? p.showTrail : true;
    document.getElementById("dp-show-phase").checked = p.showPhase !== undefined ? p.showPhase : false;
    document.getElementById("dp-glow").checked = p.glow || false;
    document.getElementById("dp-fade-trail").checked = p.fadeTrail || false;
    this.phaseCanvas.style.display = document.getElementById("dp-show-phase").checked ? "block" : "none";
    this.reset();
  },

  applyColorTheme: function() {
    var p = this.getParams();
    var colors = this.generateColors(this.pendulums.length, p.colorTheme);
    for (var i = 0; i < this.pendulums.length; i++) this.pendulums[i].color = colors[i];
    if (!this.running) this.draw();
  },

  generateColors: function(n, theme) {
    var colors = [];
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 0.5 : i / (n - 1);
      if (theme === "fire") colors.push("hsl(" + (t * 60) + ", 100%, " + (50 + t * 20) + "%)");
      else if (theme === "ocean") colors.push("hsl(" + (180 + t * 60) + ", 80%, " + (45 + t * 25) + "%)");
      else if (theme === "neon") colors.push("hsl(" + (t * 360) + ", 100%, 60%)");
      else if (theme === "pastel") colors.push("hsl(" + (t * 360) + ", 60%, 75%)");
      else if (theme === "mono") colors.push("hsl(270, " + (30 + t * 50) + "%, " + (40 + t * 40) + "%)");
      else colors.push("hsl(" + (t * 360) + ", 85%, 65%)");
    }
    return colors;
  },

  getTrailColor: function(pend, p, idx) {
    if (p.colorMode === "pendulum") return pend.color;
    if (p.colorMode === "time") return "hsl(" + ((this.colorTime * 30 + idx * 40) % 360) + ", 85%, 62%)";
    var speed = Math.hypot(p.l1 * pend.omega1, p.l2 * pend.omega2);
    if (p.colorMode === "velocity") {
      var ratio = Math.min(speed / 10, 1);
      return "hsl(" + ((1 - ratio) * 240) + ", 90%, " + (45 + ratio * 25) + "%)";
    }
    if (p.colorMode === "energy") {
      var ratio2 = Math.min((speed * speed) / 100, 1);
      return "hsl(" + (270 - ratio2 * 270) + ", 85%, " + (35 + ratio2 * 40) + "%)";
    }
    return pend.color;
  },

  reset: function() {
    if (this.running) this.toggleRun();
    var p = this.getParams();
    this.time = 0;
    this.timeDirection = 1;
    this.colorTime = 0;
    this.lyapunovSum = 0;
    this.lyapunovCount = 0;
    this.panX = 0;
    this.panY = 0;
    this.poincarePoints = [];
    this.prevTheta1 = null;
    this.lastStrobeTime = 0;
    this.particles = [];
    this.pendulums = [];

    var colors = this.generateColors(p.count, p.colorTheme);
    for (var i = 0; i < p.count; i++) {
      var offset = (i - (p.count - 1) / 2) * p.delta;
      this.pendulums.push({
        theta1: p.theta1 + offset,
        omega1: 0,
        theta2: p.theta2 + offset,
        omega2: 0,
        color: colors[i],
        prevX1: null,
        prevY1: null,
        prevX2: null,
        prevY2: null
      });
    }
    this.lyapunovRef = 0;
    this.clearTrail();
    this.draw();
    this.updateInfo();
  },

  clearTrail: function() {
    this.trailCtx.clearRect(0, 0, this.canvasW, this.canvasH);
    this.pendulums.forEach(function(p) {
      p.prevX1 = null; p.prevY1 = null; p.prevX2 = null; p.prevY2 = null;
    });
    this.poincarePoints = [];
    this.particles = [];
  },

  derivatives: function(state, p) {
    var t1 = state[0], w1 = state[1], t2 = state[2], w2 = state[3];
    var g = p.g, l1 = p.l1, l2 = p.l2, m1 = p.m1, m2 = p.m2, damp = p.damp;
    var d = t1 - t2;
    var den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
    var a1 = (-g * (2 * m1 + m2) * Math.sin(t1) - m2 * g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(d))) / (l1 * den);
    var a2 = (2 * Math.sin(d) * (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(t1) + w2 * w2 * l2 * m2 * Math.cos(d))) / (l2 * den);
    return [w1, a1 - damp * w1, w2, a2 - damp * w2];
  },

  rk4Step: function(state, p, dt) {
    var k1 = this.derivatives(state, p);
    var s2 = state.map(function(v, i) { return v + k1[i] * dt / 2; });
    var k2 = this.derivatives(s2, p);
    var s3 = state.map(function(v, i) { return v + k2[i] * dt / 2; });
    var k3 = this.derivatives(s3, p);
    var s4 = state.map(function(v, i) { return v + k3[i] * dt; });
    var k4 = this.derivatives(s4, p);
    return state.map(function(v, i) { return v + (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt / 6; });
  },

  computeEnergy: function(pend, p) {
    var l1 = p.l1, l2 = p.l2, m1 = p.m1, m2 = p.m2, g = p.g;
    var t1 = pend.theta1, w1 = pend.omega1, t2 = pend.theta2, w2 = pend.omega2;
    var ke = 0.5 * m1 * l1 * l1 * w1 * w1 + 0.5 * m2 * (l1 * l1 * w1 * w1 + l2 * l2 * w2 * w2 + 2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2));
    var pe = -(m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
    return ke + pe;
  },

  stepForward: function() {
    var p = this.getParams();
    var dt = p.dt * this.timeDirection;
    var steps = p.speed;
    for (var s = 0; s < steps; s++) {
      this.pendulums.forEach(function(pend) {
        var ns = this.rk4Step([pend.theta1, pend.omega1, pend.theta2, pend.omega2], p, dt);
        pend.theta1 = ns[0]; pend.omega1 = ns[1]; pend.theta2 = ns[2]; pend.omega2 = ns[3];
      }.bind(this));
      this.time += dt;
      this.colorTime += Math.abs(dt);
      if (p.drawMode === "poincare" && this.pendulums.length > 0) this.capturePoincare();
    }
    this.updateLyapunov(p);
    this.drawTrails(p);
    this.draw();
    this.updateInfo();
  },

  capturePoincare: function() {
    var curT1 = this.pendulums[0].theta1;
    if (this.prevTheta1 !== null) {
      var prevNorm = ((this.prevTheta1 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      var curNorm = ((curT1 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (prevNorm > Math.PI && curNorm <= Math.PI) {
        this.poincarePoints.push({ theta2: this.pendulums[0].theta2, omega2: this.pendulums[0].omega2 });
        if (this.poincarePoints.length > 5000) this.poincarePoints.shift();
      }
    }
    this.prevTheta1 = curT1;
  },

  reverseTime: function() {
    this.timeDirection *= -1;
    var btn = document.getElementById("dp-reverse");
    btn.style.color = this.timeDirection === -1 ? "#f87171" : "";
    btn.style.borderColor = this.timeDirection === -1 ? "rgba(248,113,113,0.3)" : "";
  },

  updateLyapunov: function(p) {
    if (this.pendulums.length < 2) return;
    var p0 = this.pendulums[0], p1 = this.pendulums[1];
    var dist = Math.hypot(p0.theta1 - p1.theta1, p0.omega1 - p1.omega1);
    if (dist > 1e-15) {
      if (this.lyapunovRef > 0) {
        var ratio = dist / this.lyapunovRef;
        if (ratio > 0) {
          this.lyapunovSum += Math.log(ratio);
          this.lyapunovCount++;
        }
      }
      this.lyapunovRef = dist;
    }
  },

  getCanvasOrigin: function(p) {
    return {
      cx: this.canvasW / 2 + this.panX,
      cy: this.canvasH / 2 - (p.l1 + p.l2) * this.scale / 4 + this.panY
    };
  },

  drawTrails: function(p) {
    if (!p.showTrail) return;
    var ctx = this.trailCtx;
    var origin = this.getCanvasOrigin(p);
    if (p.fadeTrail) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.018)";
      ctx.fillRect(0, 0, this.canvasW, this.canvasH);
      ctx.restore();
    }
    if (p.drawMode === "poincare") {
      this.drawPoincareTrail(ctx, p);
      return;
    }
    this.pendulums.forEach(function(pend, idx) {
      var x1 = origin.cx + p.l1 * Math.sin(pend.theta1) * this.scale;
      var y1 = origin.cy + p.l1 * Math.cos(pend.theta1) * this.scale;
      var x2 = x1 + p.l2 * Math.sin(pend.theta2) * this.scale;
      var y2 = y1 + p.l2 * Math.cos(pend.theta2) * this.scale;
      var color = this.getTrailColor(pend, p, idx);
      if (p.glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
      }
      if (p.drawMode === "tip") {
        if (pend.prevX2 !== null) this.strokeTrail(ctx, pend.prevX2, pend.prevY2, x2, y2, color, p.trailWidth, 0.62);
      } else if (p.drawMode === "dual") {
        if (pend.prevX2 !== null) {
          this.strokeTrail(ctx, pend.prevX1, pend.prevY1, x1, y1, color, p.trailWidth * 0.7, 0.42);
          this.strokeTrail(ctx, pend.prevX2, pend.prevY2, x2, y2, color, p.trailWidth, 0.68);
        }
      } else if (p.drawMode === "strobe") {
        if (this.time - this.lastStrobeTime >= 0.15) {
          this.lastStrobeTime = this.time;
          ctx.beginPath();
          ctx.arc(x2, y2, Math.max(2, p.trailWidth * 2.5), 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.85;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (pend.prevX2 !== null) this.strokeTrail(ctx, pend.prevX2, pend.prevY2, x2, y2, color, p.trailWidth * 0.3, 0.16);
      } else if (p.drawMode === "mandala") {
        var folds = 6;
        for (var f = 0; f < folds; f++) {
          var angle = (2 * Math.PI / folds) * f;
          var cosA = Math.cos(angle), sinA = Math.sin(angle);
          var rx2 = origin.cx + (x2 - origin.cx) * cosA - (y2 - origin.cy) * sinA;
          var ry2 = origin.cy + (x2 - origin.cx) * sinA + (y2 - origin.cy) * cosA;
          if (pend.prevX2 !== null) {
            var prx2 = origin.cx + (pend.prevX2 - origin.cx) * cosA - (pend.prevY2 - origin.cy) * sinA;
            var pry2 = origin.cy + (pend.prevX2 - origin.cx) * sinA + (pend.prevY2 - origin.cy) * cosA;
            this.strokeTrail(ctx, prx2, pry2, rx2, ry2, color, p.trailWidth * 0.7, 0.55);
          }
        }
      } else if (p.drawMode === "spark") {
        var vx2 = p.l1 * pend.omega1 * Math.cos(pend.theta1) * this.scale + p.l2 * pend.omega2 * Math.cos(pend.theta2) * this.scale;
        var vy2 = -p.l1 * pend.omega1 * Math.sin(pend.theta1) * this.scale - p.l2 * pend.omega2 * Math.sin(pend.theta2) * this.scale;
        var spd = Math.hypot(vx2, vy2);
        var emitCount = Math.min(6, Math.max(1, Math.floor(spd / 30)));
        for (var e = 0; e < emitCount; e++) {
          this.particles.push({
            x: x2, y: y2,
            vx: vx2 * 0.12 + (Math.random() - 0.5) * (15 + spd * 0.25),
            vy: vy2 * 0.12 + (Math.random() - 0.5) * (15 + spd * 0.25),
            life: 1,
            decay: 0.004 + Math.random() * 0.01,
            color: color,
            size: 0.5 + Math.random() * 2.2
          });
        }
      }
      pend.prevX1 = x1; pend.prevY1 = y1; pend.prevX2 = x2; pend.prevY2 = y2;
      ctx.shadowBlur = 0;
    }.bind(this));
    if (p.drawMode === "spark") this.drawParticles(ctx, p);
  },

  strokeTrail: function(ctx, x1, y1, x2, y2, color, width, alpha) {
    if (x1 === null || y1 === null) return;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  drawParticles: function(ctx, p) {
    var alive = [];
    var frameDt = Math.abs(p.dt * p.speed);
    for (var i = 0; i < this.particles.length; i++) {
      var pt = this.particles[i];
      pt.vy += 40 * frameDt;
      pt.x += pt.vx * frameDt;
      pt.y += pt.vy * frameDt;
      pt.vx *= 0.995;
      pt.vy *= 0.995;
      pt.life -= pt.decay;
      if (pt.life <= 0) continue;
      alive.push(pt);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.3, pt.size * pt.life), 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = pt.life * 0.75;
      if (p.glow) {
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 4 * pt.life;
      }
      ctx.fill();
    }
    this.particles = alive.slice(-this.maxParticles);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  },

  drawPoincareTrail: function(ctx) {
    var w = this.canvasW;
    var h = this.canvasH;
    var pw = Math.min(w, h) * 0.7;
    var ox = (w - pw) / 2;
    var oy = (h - pw) / 2;
    ctx.strokeStyle = "rgba(168,85,247,0.08)";
    ctx.lineWidth = 0.5;
    ctx.strokeRect(ox, oy, pw, pw);
    this.poincarePoints.forEach(function(pt, i) {
      var px = ox + pw / 2 + (pt.theta2 / Math.PI) * (pw / 2);
      var py = oy + pw / 2 - (pt.omega2 / 15) * (pw / 2);
      if (px < ox || px > ox + pw || py < oy || py > oy + pw) return;
      ctx.fillStyle = "hsl(" + ((i * 0.5) % 360) + ", 80%, 60%)";
      ctx.globalAlpha = 0.7;
      ctx.fillRect(px - 1, py - 1, 2, 2);
    });
    ctx.globalAlpha = 1;
  },

  draw: function() {
    var p = this.getParams();
    var ctx = this.mainCtx;
    var origin = this.getCanvasOrigin(p);
    ctx.clearRect(0, 0, this.canvasW, this.canvasH);
    this.drawGrid(ctx, origin.cx, origin.cy, p);
    if (p.showPendulum) this.drawPendulums(ctx, origin, p);
    if (p.showPhase) this.drawPhase(p);
  },

  drawGrid: function(ctx, cx, cy, p) {
    ctx.save();
    ctx.strokeStyle = "rgba(168,85,247,0.03)";
    ctx.lineWidth = 1;
    var step = 50;
    for (var x = cx % step; x < this.canvasW; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.canvasH); ctx.stroke();
    }
    for (var y = cy % step; y < this.canvasH; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.canvasW, y); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(168,85,247,0.08)";
    ctx.beginPath();
    ctx.moveTo(cx, 0); ctx.lineTo(cx, this.canvasH);
    ctx.moveTo(0, cy); ctx.lineTo(this.canvasW, cy);
    ctx.stroke();
    ctx.restore();
  },

  drawPendulums: function(ctx, origin, p) {
    this.pendulums.forEach(function(pend, idx) {
      var x1 = origin.cx + p.l1 * Math.sin(pend.theta1) * this.scale;
      var y1 = origin.cy + p.l1 * Math.cos(pend.theta1) * this.scale;
      var x2 = x1 + p.l2 * Math.sin(pend.theta2) * this.scale;
      var y2 = y1 + p.l2 * Math.cos(pend.theta2) * this.scale;
      ctx.beginPath();
      ctx.moveTo(origin.cx, origin.cy);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = "rgba(148,163,184,0.4)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = pend.color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (idx === 0) this.drawBob(ctx, origin.cx, origin.cy, 4, "#475569");
      if (idx === 0) this.drawBob(ctx, x1, y1, 3, "#94a3b8");
      this.drawBob(ctx, x2, y2, 3, pend.color);
    }.bind(this));
  },

  drawBob: function(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;
  },

  drawPhase: function() {
    var ctx = this.phaseCtx;
    var w = 240, h = 240;
    ctx.fillStyle = "rgba(12,10,20,0.12)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(168,85,247,0.12)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
    this.pendulums.forEach(function(pend) {
      var px = w / 2 + (pend.theta2 / Math.PI) * (w / 2);
      var py = h / 2 - (pend.omega2 / 15) * (h / 2);
      px = Math.max(1, Math.min(w - 1, px));
      py = Math.max(1, Math.min(h - 1, py));
      ctx.fillStyle = pend.color;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(px, py, 1.5, 1.5);
      ctx.globalAlpha = 1;
    });
  },

  updateInfo: function() {
    var p = this.getParams();
    document.getElementById("dp-time").textContent = this.time.toFixed(2) + "s";
    if (this.pendulums.length > 0) document.getElementById("dp-energy").textContent = this.computeEnergy(this.pendulums[0], p).toFixed(2);
    if (this.lyapunovCount > 10) {
      var lambda = this.lyapunovSum / (this.lyapunovCount * p.dt);
      var el = document.getElementById("dp-lyapunov");
      el.textContent = (lambda > 0 ? "+" : "") + lambda.toFixed(3);
      el.style.color = lambda > 0.01 ? "#f87171" : lambda < -0.01 ? "#34d399" : "#fbbf24";
    }
    if (this.pendulums.length >= 2) {
      var p0 = this.pendulums[0], p1 = this.pendulums[this.pendulums.length - 1];
      var dx = Math.abs(p0.theta1 - p1.theta1) * 180 / Math.PI;
      var el2 = document.getElementById("dp-diverge");
      el2.textContent = dx.toFixed(3) + "°";
      el2.style.color = dx > 1 ? "#f87171" : dx > 0.1 ? "#fbbf24" : "#eef2ff";
    }
  },

  toggleRun: function() {
    this.running = !this.running;
    var btn = document.getElementById("dp-play");
    if (this.running) {
      btn.textContent = "Ⅱ 暂停";
      btn.classList.add("running");
      this.animate();
    } else {
      btn.textContent = "▶ 运行";
      btn.classList.remove("running");
      if (this.animId) cancelAnimationFrame(this.animId);
    }
  },

  animate: function() {
    if (!this.running) return;
    var self = this;
    this.stepForward();
    this.animId = requestAnimationFrame(function() { self.animate(); });
  },

  exportImage: function() {
    var exportCanvas = document.createElement("canvas");
    var dpr = window.devicePixelRatio || 1;
    exportCanvas.width = this.canvasW * dpr;
    exportCanvas.height = this.canvasH * dpr;
    var ctx = exportCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0c0a14";
    ctx.fillRect(0, 0, this.canvasW, this.canvasH);
    ctx.drawImage(this.trailCanvas, 0, 0, this.canvasW, this.canvasH);
    ctx.drawImage(this.mainCanvas, 0, 0, this.canvasW, this.canvasH);
    var a = document.createElement("a");
    a.download = "chaos_pendulum_" + Date.now() + ".png";
    a.href = exportCanvas.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};

window.addEventListener("load", function() {
  DoublePendulum.init();
});
