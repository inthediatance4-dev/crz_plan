/**
 * 车辆直线加速物理引擎
 * - 发动机：抛物线近似功率曲线 P(rpm) ≤ P_max
 * - 牵引力：P = F·v ⇒ F = min(P/v, μ 未建模，仅功率限制)
 * - 阻力：空气阻力 + 滚动阻力
 */

(function (global) {
  const RHO_AIR = 1.225; // kg/m^3，海平面标准大气

  /**
   * 根据曲轴转速查发动机功率 (kW)
   * @param {number} rpm
   * @param {number} maxPowerKw
   * @param {number} peakRpm 功率峰值转速
   */
  function enginePowerKw(rpm, maxPowerKw, peakRpm) {
    if (rpm <= 0) return 0;
    const idle = 800;
    if (rpm < idle) return 0;
    // 归一化到峰值：简化为抛物线，在 peakRpm 处达到 maxPowerKw，红线外衰减
    const redline = peakRpm * 1.15;
    if (rpm >= redline) return 0;
    const x = rpm / peakRpm;
    if (x < idle / peakRpm) {
      const t = (rpm - idle) / (peakRpm * (1 - idle / peakRpm));
      return Math.max(0, maxPowerKw * Math.max(0, Math.min(1, t)));
    }
    const shaped = 1 - (x - 1) * (x - 1) * 0.35;
    return Math.max(0, maxPowerKw * Math.max(0, shaped));
  }

  /**
   * @typedef {Object} VehicleParams
   * @property {number} massKg
   * @property {number} maxPowerKw
   * @property {number} peakRpm
   * @property {number} gearTotalRatio 主减速比 × 挡位传动比
   * @property {number} wheelRadiusM
   * @property {number} dragCoeff
   * @property {number} frontalAreaM2
   * @property {number} rollingCoeff
   * @property {number} dt
   * @property {number} maxTimeS
   */

  /**
   * @typedef {Object} SimPoint
   * @property {number} t
   * @property {number} v  m/s
   * @property {number} a  m/s²
   * @property {number} x  m
   * @property {number} rpm
   * @property {number} powerKw
   */

  /**
   * 运行仿真
   * @param {VehicleParams} p
   * @returns {{ points: SimPoint[], summary: Object }}
   */
  function simulate(p) {
    const g = 9.81;
    let v = 0;
    let x = 0;
    let t = 0;

    /** @type {SimPoint[]} */
    const points = [];

    const halfRhoCdA = 0.5 * RHO_AIR * p.dragCoeff * p.frontalAreaM2;

    while (t <= p.maxTimeS + 1e-9) {
      const F_roll = p.rollingCoeff * p.massKg * g;
      const F_drag = halfRhoCdA * v * v;

      const wheelOmega = v / p.wheelRadiusM;
      const rpmFromWheel = Math.abs(wheelOmega) * p.gearTotalRatio * (60 / (2 * Math.PI));
      const blendCoupling = Math.min(1, v / 12);
      const launchRpm = Math.min(p.peakRpm * 0.72, 4800);
      const rpm = rpmFromWheel * blendCoupling + launchRpm * (1 - blendCoupling);

      const powerKw = enginePowerKw(rpm, p.maxPowerKw, p.peakRpm);
      const powerW = powerKw * 1000;
      const eta = 0.92;
      const vEff = Math.max(v, 0.25);
      let F_drive = 0;
      if (powerW > 0) {
        F_drive = (powerW / vEff) * eta;
      }

      const F_net = Math.max(0, F_drive - F_drag - F_roll);
      const a = F_net / p.massKg;

      points.push({
        t,
        v,
        a,
        x,
        rpm: Math.min(Math.max(0, rpm), p.peakRpm * 1.25),
        powerKw,
      });

      const v0 = v;
      v = Math.max(0, v0 + a * p.dt);
      x += v0 * p.dt + 0.5 * a * p.dt * p.dt;
      t += p.dt;
    }

    const summary = computeSummary(points, p.massKg, p.maxPowerKw);
    return { points, summary };
  }

  /**
   * @param {SimPoint[]} points
   * @param {number} massKg
   * @param {number} maxPowerKw
   */
  function computeSummary(points, massKg, maxPowerKw) {
    const ms100 = findTimeToSpeed(points, 100 / 3.6);
    const ms200 = findTimeToSpeed(points, 200 / 3.6);
    const quarterMile = 402.336;
    const tQuarter = findTimeToDistance(points, quarterMile);
    const last = points[points.length - 1];
    const maxV = points.reduce((m, pt) => Math.max(m, pt.v), 0);

    return {
      time0to100: ms100,
      time0to200: ms200,
      quarterMileTime: tQuarter,
      maxSpeedKmh: maxV * 3.6,
      finalDistanceM: last.x,
      peakPowerHp: maxPowerKw * 1.34102,
      massKg,
    };
  }

  function findTimeToSpeed(points, targetMs) {
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      if (cur.v >= targetMs && prev.v < targetMs) {
        const frac = (targetMs - prev.v) / (cur.v - prev.v + 1e-12);
        return prev.t + frac * (cur.t - prev.t);
      }
    }
    return null;
  }

  function findTimeToDistance(points, targetM) {
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      if (cur.x >= targetM && prev.x < targetM) {
        const frac = (targetM - prev.x) / (cur.x - prev.x + 1e-12);
        return prev.t + frac * (cur.t - prev.t);
      }
    }
    return null;
  }

  /**
   * 0–100 km/h 加速仿真（功率–阻力平衡 + 显式欧拉积分）
   *
   * 模型：轮端可用功率 P 恒定；牵引力 F_P = P·η/ max(v, vMin)；
   * 阻力 F_d = ½ρ Cd A v²，F_r = f_r·m·g；a = (F_P − F_d − F_r) / m。
   * 仅给定 Cd 时，迎风面积与滚动系数使用默认值（见 opts）。
   *
   * @param {number} massKg 质量 (kg)
   * @param {number} maxPowerKw 最大功率 (kW)
   * @param {number} dragCoeffCd 风阻系数 Cd
   * @param {Object} [opts]
   * @param {number} [opts.frontalAreaM2=2.2] 迎风面积 (m²)，仅质量/kW/Cd 未给定时使用
   * @param {number} [opts.rollingCoeff=0.015] 滚动阻力系数
   * @param {number} [opts.drivetrainEta=0.95] 传动效率（功率到达车轮的比例）
   * @param {number} [opts.dt=0.001] 时间步长 (s)
   * @param {number} [opts.maxTimeS=120] 最长仿真时间 (s)
   * @param {number} [opts.vMin=0.2] 避免 P/v 奇异的地板速度 (m/s)
   * @returns {{
   *   velocityTime: { t: number, v: number }[],
   *   time0to100: number | null,
   *   targetSpeedMs: number
   * }}
   */
  function simulateZeroTo100(massKg, maxPowerKw, dragCoeffCd, opts) {
    const g = 9.81;
    const o = opts || {};
    const frontalAreaM2 = o.frontalAreaM2 != null ? o.frontalAreaM2 : 2.2;
    const rollingCoeff = o.rollingCoeff != null ? o.rollingCoeff : 0.015;
    const drivetrainEta = o.drivetrainEta != null ? o.drivetrainEta : 0.95;
    const dt = o.dt != null ? o.dt : 0.001;
    const maxTimeS = o.maxTimeS != null ? o.maxTimeS : 120;
    const vMin = o.vMin != null ? o.vMin : 0.2;

    const P_wheel = maxPowerKw * 1000 * drivetrainEta;
    const halfRhoCdA = 0.5 * RHO_AIR * dragCoeffCd * frontalAreaM2;
    const F_roll = rollingCoeff * massKg * g;

    const targetSpeedMs = 100 / 3.6;
    /** @type {{ t: number, v: number }[]} */
    const velocityTime = [];

    let v = 0;
    let t = 0;
    /** @type {number | null} */
    let time0to100 = null;

    while (t <= maxTimeS + 1e-12) {
      velocityTime.push({ t, v });

      if (v >= targetSpeedMs - 1e-12) {
        time0to100 = t;
        break;
      }

      const vEff = Math.max(v, vMin);
      const F_power = P_wheel / vEff;
      const F_drag = halfRhoCdA * v * v;
      const F_net = Math.max(0, F_power - F_drag - F_roll);
      const a = F_net / massKg;

      const vNext = v + a * dt;
      const tNext = t + dt;

      if (v < targetSpeedMs && vNext >= targetSpeedMs) {
        const frac =
          (targetSpeedMs - v) / (vNext - v + 1e-15);
        time0to100 = t + frac * dt;
        velocityTime.push({ t: time0to100, v: targetSpeedMs });
        break;
      }

      v = vNext;
      t = tNext;
    }

    return {
      velocityTime,
      time0to100,
      targetSpeedMs,
    };
  }

  global.VehiclePhysics = {
    simulate,
    simulateZeroTo100,
    enginePowerKw,
    RHO_AIR,
  };
})(typeof window !== "undefined" ? window : globalThis);
