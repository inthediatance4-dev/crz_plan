(function () {
  const $ = (id) => document.getElementById(id);

  const defaults = {
    mass: 1500,
    maxPower: 200,
    dragCoeff: 0.3,
    frontalArea: 2.2,
    rollingCoeff: 0.015,
    dt: 0.005,
    maxTime: 120,
  };

  function readParams() {
    return {
      massKg: Number($("mass").value),
      maxPowerKw: Number($("maxPower").value),
      dragCoeff: Number($("dragCoeff").value),
      frontalAreaM2: Number($("frontalArea").value),
      rollingCoeff: Number($("rollingCoeff").value),
      dt: Number($("dt").value),
      maxTimeS: Number($("maxTime").value),
    };
  }

  function applyDefaults() {
    Object.keys(defaults).forEach((k) => {
      $(k).value = String(defaults[k]);
    });
  }

  function formatTime(s) {
    if (s == null || !isFinite(s)) return "—";
    return (Math.round(s * 100) / 100).toFixed(2) + " 秒";
  }

  /**
   * @param {{ t: number, v: number }[]} vt
   */
  function velocityToAccelSeries(vt) {
    if (vt.length < 2) return [];
    /** @type {{ t: number, y: number }[]} */
    const out = [];
    for (let i = 1; i < vt.length; i++) {
      const prev = vt[i - 1];
      const cur = vt[i];
      const dt = cur.t - prev.t;
      const a = dt > 1e-15 ? (cur.v - prev.v) / dt : 0;
      out.push({ t: cur.t, y: a });
    }
    if (out.length) {
      out.unshift({ t: vt[0].t, y: out[0].y });
    }
    return out;
  }

  /**
   * @param {{ t: number, v: number }[]} vt
   */
  function velocityToDistanceSeries(vt) {
    if (!vt.length) return [];
    /** @type {{ t: number, y: number }[]} */
    const out = [{ t: vt[0].t, y: 0 }];
    let x = 0;
    for (let i = 1; i < vt.length; i++) {
      const prev = vt[i - 1];
      const cur = vt[i];
      const dt = cur.t - prev.t;
      x += 0.5 * (prev.v + cur.v) * dt;
      out.push({ t: cur.t, y: x });
    }
    return out;
  }

  function renderMetrics(p, time0to100, reached100) {
    const el = $("metrics");
    const hp = Math.round(p.maxPowerKw * 1.341);
    const items = [
      {
        label: "从静止加速到 100 km/h",
        value: reached100 ? formatTime(time0to100) : "在设定时间内未达到 100 km/h",
        highlight: reached100,
      },
      { label: "车重", value: Math.round(p.massKg) + " 千克" },
      { label: "发动机最大功率（您填的）", value: Math.round(p.maxPowerKw) + " 千瓦（约 " + hp + " 马力）" },
      { label: "外形风阻 Cd（越小越流线）", value: String(p.dragCoeff) },
      { label: "正面挡风面积", value: p.frontalAreaM2 + " 平方米" },
    ];

    el.innerHTML = items
      .map((it) => {
        const cls = it.highlight ? " metric-card--hero" : "";
        return `<div class="metric-card${cls}"><div class="label">${it.label}</div><div class="value">${it.value}</div></div>`;
      })
      .join("");
  }

  function downsampleVt(vt, maxPts) {
    if (vt.length <= maxPts) return vt;
    const step = Math.ceil(vt.length / maxPts);
    const out = [];
    for (let i = 0; i < vt.length; i += step) out.push(vt[i]);
    if (out[out.length - 1] !== vt[vt.length - 1]) out.push(vt[vt.length - 1]);
    return out;
  }

  function run() {
    const p = readParams();
    if (p.massKg <= 0 || p.dt <= 0 || p.maxTimeS <= 0) return;

    const { velocityTime, time0to100 } = VehiclePhysics.simulateZeroTo100(
      p.massKg,
      p.maxPowerKw,
      p.dragCoeff,
      {
        frontalAreaM2: p.frontalAreaM2,
        rollingCoeff: p.rollingCoeff,
        dt: p.dt,
        maxTimeS: p.maxTimeS,
      }
    );

    const reached100 = time0to100 != null && isFinite(time0to100);
    renderMetrics(p, time0to100, reached100);

    const pts = downsampleVt(velocityTime, 800);

    const speedSeries = pts.map((pt) => ({ t: pt.t, y: pt.v * 3.6 }));
    VehicleCharts.drawLineChart($("chartSpeed"), speedSeries, {
      labelX: "时间 (秒)",
      labelY: "车速 (km/h)",
      yFormatter: (v) => String(Math.round(v)),
    });

    const accelSeries = velocityToAccelSeries(pts);
    VehicleCharts.drawLineChart($("chartAccel"), accelSeries, {
      labelX: "时间 (秒)",
      labelY: "加速度 (m/s²)",
      colorLine: "#4ade80",
      yFormatter: (v) => String(Math.round(v * 100) / 100),
    });

    const distSeries = velocityToDistanceSeries(pts);
    VehicleCharts.drawLineChart($("chartDistance"), distSeries, {
      labelX: "时间 (秒)",
      labelY: "走了多远 (m)",
      colorLine: "#c084fc",
      yFormatter: (v) => String(Math.round(v)),
    });
  }

  $("btnRun").addEventListener("click", run);
  $("btnReset").addEventListener("click", () => {
    applyDefaults();
    run();
  });

  function sizeCharts() {
    ["chartSpeed", "chartAccel", "chartDistance"].forEach((id) => {
      const c = $(id);
      const rect = c.getBoundingClientRect();
      const w = Math.max(400, Math.floor(rect.width || (c.parentElement && c.parentElement.clientWidth)));
      c.width = w;
      c.height = 240;
      c.style.height = "240px";
    });
  }

  window.addEventListener("resize", () => {
    sizeCharts();
    run();
  });

  applyDefaults();
  sizeCharts();
  run();
})();
