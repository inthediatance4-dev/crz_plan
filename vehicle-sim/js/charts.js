/**
 * Canvas 折线图（无第三方库）
 */

(function (global) {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ t: number, y: number }[]} series
   * @param {Object} opts
   */
  function drawLineChart(canvas, series, opts) {
    const o = Object.assign(
      {
        labelX: "t (s)",
        labelY: "y",
        colorLine: "#3d9eff",
        colorGrid: "#2d3a4f",
        colorText: "#8b9cb3",
        yFormatter: (v) => String(Math.round(v * 100) / 100),
      },
      opts || {}
    );

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const padL = 48;
    const padR = 16;
    const padT = 14;
    const padB = 36;

    ctx.fillStyle = "#0f1419";
    ctx.fillRect(0, 0, w, h);

    if (!series.length) {
      ctx.fillStyle = o.colorText;
      ctx.font = "13px sans-serif";
      ctx.fillText("无数据", padL, h / 2);
      return;
    }

    let minX = series[0].t;
    let maxX = series[series.length - 1].t;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < series.length; i++) {
      const yy = series[i].y;
      if (yy < minY) minY = yy;
      if (yy > maxY) maxY = yy;
    }
    if (minY === maxY) {
      minY -= 1;
      maxY += 1;
    }
    const yPad = (maxY - minY) * 0.08 || 1;
    minY -= yPad;
    maxY += yPad;

    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    function xScale(t) {
      return padL + ((t - minX) / (maxX - minX || 1)) * plotW;
    }
    function yScale(y) {
      return padT + (1 - (y - minY) / (maxY - minY || 1)) * plotH;
    }

    ctx.strokeStyle = o.colorGrid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const ty = padT + (i / 5) * plotH;
      ctx.beginPath();
      ctx.moveTo(padL, ty);
      ctx.lineTo(padL + plotW, ty);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const tx = padL + (i / 5) * plotW;
      ctx.beginPath();
      ctx.moveTo(tx, padT);
      ctx.lineTo(tx, padT + plotH);
      ctx.stroke();
    }

    ctx.strokeStyle = o.colorLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < series.length; i++) {
      const pt = series[i];
      const px = xScale(pt.t);
      const py = yScale(pt.y);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    ctx.fillStyle = o.colorText;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 5; i++) {
      const val = maxY - (i / 5) * (maxY - minY);
      const ty = padT + (i / 5) * plotH;
      ctx.fillText(o.yFormatter(val), padL - 6, ty + 4);
    }

    ctx.textAlign = "center";
    ctx.fillText(o.labelX, padL + plotW / 2, h - 10);

    ctx.save();
    ctx.translate(14, padT + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText(o.labelY, 0, 0);
    ctx.restore();
  }

  global.VehicleCharts = {
    drawLineChart,
  };
})(typeof window !== "undefined" ? window : globalThis);
