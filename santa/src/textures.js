/* Santa Bomber — hand-painted procedural textures for the village, signs and badges. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    return { r: parseInt(v.slice(0, 2), 16), g: parseInt(v.slice(2, 4), 16), b: parseInt(v.slice(4, 6), 16) };
  }
  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return `rgba(${c.r},${c.g},${c.b},${a})`;
  }
  function shade(hex, amount) {
    const c = hexToRgb(hex);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount)));
    return `rgb(${f(c.r)},${f(c.g)},${f(c.b)})`;
  }

  function buildTextures() {
    const T = {};

    T.snowNoise = U.canvasTexture(256, 256, (ctx, w, h) => {
      const rng = U.mulberry32(42);
      ctx.fillStyle = '#eef4ff';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        const x = rng() * w;
        const y = rng() * h;
        const r = 8 + rng() * 34;
        const grd = ctx.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, rng() > 0.5 ? 'rgba(180,204,242,0.18)' : 'rgba(255,255,255,0.32)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 450; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + rng() * 0.45})`;
        const s = rng() > 0.94 ? 2.4 : 1.1;
        ctx.fillRect(rng() * w, rng() * h, s, s);
      }
    }, { repeat: [24, 24], anisotropy: 4 });

    const sidingCache = new Map();
    T.getSiding = (base, line, vertical = false) => {
      const key = `${base}|${line}|${vertical}`;
      if (sidingCache.has(key)) return sidingCache.get(key);
      const tex = U.canvasTexture(256, 256, (ctx, w, h) => {
        const rng = U.mulberry32(hexToRgb(base).r * 13 + 7);
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const y = r * rh;
          const g = ctx.createLinearGradient(0, y, 0, y + rh);
          g.addColorStop(0, 'rgba(255,255,255,0.11)');
          g.addColorStop(0.25, 'rgba(255,255,255,0.02)');
          g.addColorStop(0.82, 'rgba(0,0,0,0.04)');
          g.addColorStop(1, 'rgba(0,0,0,0.2)');
          ctx.fillStyle = g;
          ctx.fillRect(0, y, w, rh);
          ctx.fillStyle = line;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(0, y + rh - 2.5, w, 2.5);
          ctx.globalAlpha = 1;
          // subtle wood grain
          for (let k = 0; k < 9; k++) {
            ctx.strokeStyle = `rgba(40,20,10,${0.035 + rng() * 0.06})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            const gy = y + 6 + rng() * (rh - 12);
            ctx.moveTo(rng() * w, gy);
            ctx.bezierCurveTo(rng() * w, gy + 3, rng() * w, gy - 3, rng() * w, gy + 1);
            ctx.stroke();
          }
          // butt joints
          const joints = 2 + Math.floor(rng() * 2);
          ctx.fillStyle = line;
          ctx.globalAlpha = 0.42;
          for (let j = 0; j < joints; j++) ctx.fillRect(rng() * w, y, 2, rh - 3);
          ctx.globalAlpha = 1;
        }
        // weathered soft light
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, 'rgba(255,240,210,0.08)');
        g.addColorStop(0.5, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(20,20,50,0.1)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }, { repeat: [2.6, 1.9], anisotropy: 4 });
      sidingCache.set(key, tex);
      return tex;
    };

    const shingleCache = new Map();
    T.getShingle = (base, line, cols = 7, rows = 9) => {
      const key = `${base}|${line}|${cols}|${rows}`;
      if (shingleCache.has(key)) return shingleCache.get(key);
      const tex = U.canvasTexture(256, 256, (ctx, w, h) => {
        const rng = U.mulberry32(hexToRgb(base).r * 7 + 5);
        ctx.fillStyle = line;
        ctx.fillRect(0, 0, w, h);
        const tw = w / cols;
        const th = h / rows;
        for (let r = 0; r < rows; r++) {
          const y = r * th;
          for (let c = -1; c <= cols; c++) {
            const x = c * tw + (r % 2 ? tw / 2 : 0);
            const tint = (rng() - 0.5) * 34;
            const grd = ctx.createLinearGradient(0, y, 0, y + th);
            grd.addColorStop(0, shade(base, 16 + tint));
            grd.addColorStop(0.2, shade(base, 6 + tint));
            grd.addColorStop(0.85, shade(base, -8 + tint));
            grd.addColorStop(1, shade(line, 4));
            ctx.fillStyle = grd;
            U.drawRoundedRect(ctx, x + 1.6, y + 1.3, tw - 3.2, th - 1.2, 5);
            ctx.fill();
            // light rim
            ctx.strokeStyle = 'rgba(255,235,210,0.16)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x + 4, y + 4);
            ctx.lineTo(x + tw - 4, y + 4);
            ctx.stroke();
            // speckle
            if (rng() > 0.6) {
              ctx.fillStyle = 'rgba(255,255,255,0.1)';
              ctx.beginPath();
              ctx.arc(x + tw * rng(), y + th * rng(), 1 + rng() * 1.8, 0, U.TAU);
              ctx.fill();
            }
          }
        }
        // dusty snow in seams
        const grd = ctx.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, 'rgba(255,250,240,0.07)');
        grd.addColorStop(1, 'rgba(0,0,0,0.08)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      }, { repeat: [3.1, 2.4], anisotropy: 4 });
      shingleCache.set(key, tex);
      return tex;
    };

    const logCache = new Map();
    T.getLog = (base, line) => {
      const key = `${base}|${line}`;
      if (logCache.has(key)) return logCache.get(key);
      const tex = U.canvasTexture(256, 256, (ctx, w, h) => {
        const rng = U.mulberry32(77);
        ctx.fillStyle = line;
        ctx.fillRect(0, 0, w, h);
        const rows = 6;
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
          const y = r * rh;
          const grd = ctx.createLinearGradient(0, y + 3, 0, y + rh - 3);
          grd.addColorStop(0, shade(base, 32));
          grd.addColorStop(0.25, shade(base, 12));
          grd.addColorStop(0.62, shade(base, -8));
          grd.addColorStop(1, shade(line, 6));
          ctx.fillStyle = grd;
          U.drawRoundedRect(ctx, -8, y + 4, w + 16, rh - 8, 17);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,225,185,0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, y + 11);
          ctx.lineTo(w, y + 10);
          ctx.stroke();
          // knots
          for (let k = 0; k < 2; k++) {
            const kx = rng() * w;
            const ky = y + rh * (0.35 + rng() * 0.3);
            ctx.strokeStyle = 'rgba(43,23,12,0.38)';
            ctx.lineWidth = 1.3;
            for (let n = 0; n < 3; n++) {
              ctx.beginPath();
              ctx.ellipse(kx, ky, 5 + n * 3, 3 + n * 2, 0, 0, U.TAU);
              ctx.stroke();
            }
          }
          // snow dust caught on top of logs
          ctx.fillStyle = 'rgba(235,245,255,0.16)';
          ctx.fillRect(0, y + 5, w, 2.5);
        }
      }, { repeat: [1.9, 2.1], anisotropy: 4 });
      logCache.set(key, tex);
      return tex;
    };

    T.brick = U.canvasTexture(256, 256, (ctx, w, h) => {
      const rng = U.mulberry32(225);
      ctx.fillStyle = '#cbb8a6';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const rh = h / rows;
      const bw = 58;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        for (let c = -1; c < 6; c++) {
          const x = c * bw + (r % 2 ? bw / 2 : 0);
          const hue = ['#a45440', '#b36149', '#8e4838', '#ad5b44'][Math.floor(rng() * 4)];
          const grd = ctx.createLinearGradient(0, y, 0, y + rh);
          grd.addColorStop(0, shade(hue, 14));
          grd.addColorStop(1, shade(hue, -15));
          ctx.fillStyle = grd;
          U.drawRoundedRect(ctx, x + 2.2, y + 2.2, bw - 4.4, rh - 4.4, 4.5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,225,190,0.14)';
          ctx.fillRect(x + 5, y + 4, bw - 10, 1.6);
        }
      }
      ctx.fillStyle = 'rgba(255,245,235,0.06)';
      ctx.fillRect(0, 0, w, h);
    }, { repeat: [2.6, 1.9], anisotropy: 4 });

    T.stone = U.canvasTexture(256, 256, (ctx, w, h) => {
      const rng = U.mulberry32(313);
      ctx.fillStyle = '#4f5872';
      ctx.fillRect(0, 0, w, h);
      const rows = 5;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const n = 4;
        const off = r % 2 ? 22 : 0;
        for (let c = -1; c <= n; c++) {
          const bw = w / n;
          const x = c * bw + off;
          const col = ['#77809a', '#6c7892', '#828aa2', '#65718b'][Math.floor(rng() * 4)];
          const grd = ctx.createLinearGradient(0, r * rh, 0, r * rh + rh);
          grd.addColorStop(0, shade(col, 18));
          grd.addColorStop(1, shade(col, -16));
          ctx.fillStyle = grd;
          U.drawRoundedRect(ctx, x + 3, r * rh + 3, bw - 6, rh - 6, 9);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.13)';
          U.drawRoundedRect(ctx, x + 8, r * rh + 6, bw - 18, 4, 3);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(240,248,255,0.28)';
      for (let i = 0; i < 23; i++) {
        ctx.beginPath();
        ctx.ellipse(rng() * w, rng() * h, 8 + rng() * 20, 3 + rng() * 6, rng() * 3, 0, U.TAU);
        ctx.fill();
      }
    }, { repeat: [2.2, 1.3], anisotropy: 4 });

    T.path = U.canvasTexture(512, 512, (ctx, w, h) => {
      const rng = U.mulberry32(1224);
      ctx.fillStyle = '#c9d8ef';
      ctx.fillRect(0, 0, w, h);
      // snowy cobbles with irregular stones
      for (let r = 0; r < 10; r++) {
        const y = r * 51.2;
        const off = r % 2 ? 28 : 0;
        for (let c = -1; c < 8; c++) {
          const x = c * 64 + off + (rng() - 0.5) * 12;
          const sw = 48 + rng() * 16;
          const sh = 37 + rng() * 9;
          const col = ['#7c88a8', '#8b96b5', '#707e9f', '#95a0ba'][Math.floor(rng() * 4)];
          const grd = ctx.createLinearGradient(x, y, x + sw, y + sh);
          grd.addColorStop(0, shade(col, 18));
          grd.addColorStop(1, shade(col, -14));
          ctx.fillStyle = grd;
          U.drawRoundedRect(ctx, x, y + 4, sw, sh, 14);
          ctx.fill();
          // snow dusting on stones
          ctx.fillStyle = 'rgba(235,245,255,0.28)';
          U.drawRoundedRect(ctx, x + 5, y + 5, sw * (0.35 + rng() * 0.4), 6 + rng() * 7, 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(x + 8, y + sh + 2, sw - 16, 3);
        }
      }
      // snow drifts over edges
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(233,243,255,0.95)');
      g.addColorStop(0.08, 'rgba(233,243,255,0.1)');
      g.addColorStop(0.92, 'rgba(233,243,255,0.1)');
      g.addColorStop(1, 'rgba(233,243,255,0.95)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = `rgba(246,250,255,${0.5 + rng() * 0.35})`;
        ctx.beginPath();
        ctx.ellipse(rng() > 0.5 ? rng() * 60 : w - rng() * 60, rng() * h, 16 + rng() * 34, 9 + rng() * 20, 0, 0, U.TAU);
        ctx.fill();
      }
      // tiny footprints along the center
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(83,99,134,0.35)';
        ctx.beginPath();
        ctx.ellipse(w * 0.5 + (i % 2 ? -11 : 11), 30 + i * 39, 6.5, 12, 0.15, 0, U.TAU);
        ctx.fill();
      }
    }, { repeat: [1, 1], anisotropy: 4 });

    T.plaza = U.canvasTexture(512, 512, (ctx, w, h) => {
      const rng = U.mulberry32(77);
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#cfdcf1';
      ctx.beginPath();
      ctx.arc(cx, cy, 252, 0, U.TAU);
      ctx.fill();
      // concentric mosaic rings
      const rings = [
        [0, 72, '#7a86a5'], [74, 124, '#8e99b6'], [126, 178, '#7885a4'],
        [180, 226, '#8b96b5'], [228, 249, '#697693'],
      ];
      rings.forEach(([r0, r1, col], ri) => {
        const n = 8 + ri * 9;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * U.TAU + 0.008;
          const a1 = ((i + 0.94) / n) * U.TAU;
          const grd = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
          grd.addColorStop(0, shade(col, 18));
          grd.addColorStop(0.55, shade(col, rng() * 16 - 4));
          grd.addColorStop(1, shade(col, -16));
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(cx, cy, r1 - 2, a0, a1);
          ctx.arc(cx, cy, r0 + 2, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(232,242,255,0.66)';
          ctx.lineWidth = 3.5;
          ctx.stroke();
        }
      });
      // center medallion (mostly under the tree)
      ctx.fillStyle = '#d9e6f6';
      ctx.beginPath();
      ctx.arc(cx, cy, 68, 0, U.TAU);
      ctx.fill();
      ctx.strokeStyle = '#f1c873';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, U.TAU);
      ctx.stroke();
      // snow dusting over rings
      for (let i = 0; i < 42; i++) {
        const a = rng() * U.TAU;
        const r = 60 + rng() * 180;
        ctx.fillStyle = `rgba(240,247,255,${0.35 + rng() * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 10 + rng() * 30, 5 + rng() * 13, a + 1.2, 0, U.TAU);
        ctx.fill();
      }
      const edge = ctx.createRadialGradient(cx, cy, 185, cx, cy, 256);
      edge.addColorStop(0, 'rgba(238,246,255,0)');
      edge.addColorStop(0.75, 'rgba(238,246,255,0.5)');
      edge.addColorStop(1, 'rgba(246,250,255,0.96)');
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.arc(cx, cy, 253, 0, U.TAU);
      ctx.fill();
    });

    T.ice = U.canvasTexture(512, 512, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w * 0.42, h * 0.42, 10, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, '#c3e6fa');
      g.addColorStop(0.35, '#84bde3');
      g.addColorStop(0.75, '#4e88b9');
      g.addColorStop(1, '#2c5c8a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const rng = U.mulberry32(1701);
      // frosty swirls
      for (let i = 0; i < 22; i++) {
        ctx.strokeStyle = `rgba(225,246,255,${0.1 + rng() * 0.24})`;
        ctx.lineWidth = 1.2 + rng() * 3.2;
        ctx.beginPath();
        const y0 = rng() * h;
        ctx.moveTo(-20, y0);
        ctx.bezierCurveTo(w * 0.3, y0 - 40 + rng() * 80, w * 0.65, y0 + 60 - rng() * 120, w + 20, y0 + (rng() - 0.5) * 60);
        ctx.stroke();
      }
      // cracks
      function crack(x, y, a, len, depth) {
        if (depth <= 0 || len < 8) return;
        const nx = x + Math.cos(a) * len;
        const ny = y + Math.sin(a) * len;
        ctx.strokeStyle = 'rgba(235,250,255,0.5)';
        ctx.lineWidth = 1.2 + depth * 0.25;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        crack(nx, ny, a + (rng() - 0.5) * 0.95, len * 0.68, depth - 1);
        if (rng() > 0.55) crack(nx, ny, a + (rng() > 0.5 ? 0.6 : -0.6), len * 0.5, depth - 1);
      }
      for (let i = 0; i < 4; i++) crack(w * (0.25 + rng() * 0.5), h * (0.25 + rng() * 0.5), rng() * U.TAU, 65 + rng() * 40, 4);
      // starlight reflection
      ctx.fillStyle = 'rgba(255,248,224,0.7)';
      for (let i = 0; i < 18; i++) {
        const x = rng() * w;
        const y = rng() * h;
        ctx.beginPath();
        ctx.arc(x, y, rng() * 1.8 + 0.6, 0, U.TAU);
        ctx.fill();
      }
      // snow on the rim
      const edge = ctx.createRadialGradient(w / 2, h / 2, w * 0.37, w / 2, h / 2, w * 0.52);
      edge.addColorStop(0, 'rgba(238,247,255,0)');
      edge.addColorStop(1, 'rgba(238,247,255,0.95)');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
    });

    T.candy = U.canvasTexture(64, 256, (ctx, w, h) => {
      ctx.fillStyle = '#fff7ed';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d53843';
      for (let y = -h; y < h * 2; y += 58) {
        ctx.save();
        ctx.translate(0, y);
        ctx.rotate(-0.55);
        ctx.fillRect(-w, 0, w * 3, 26);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 0, w, h);
    }, { repeat: [1, 2], anisotropy: 4 });

    T.lollipop = U.canvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      const colors = ['#ff9eb1', '#fff4e4', '#79cbb4', '#fff4e4', '#ffd175'];
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const a0 = (i / 26) * U.TAU;
        const a1 = ((i + 1.25) / 26) * U.TAU;
        const r0 = 16 + i * 4.2;
        const r1 = 26 + i * 4.6;
        ctx.arc(0, 0, Math.min(r1, 122), a0, a1);
        ctx.arc(0, 0, Math.min(r0, 118), a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 120, 0, U.TAU);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(-40, -46, 26, 12, -0.7, 0, U.TAU);
      ctx.fill();
      ctx.restore();
    });

    T.clock = U.canvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f8ead0';
      ctx.beginPath();
      ctx.arc(128, 128, 119, 0, U.TAU);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#c9973f';
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(100,66,34,0.45)';
      ctx.beginPath();
      ctx.arc(128, 128, 102, 0, U.TAU);
      ctx.stroke();
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * U.TAU;
        const major = i % 5 === 0;
        ctx.strokeStyle = '#3d2d25';
        ctx.lineWidth = major ? 5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
        ctx.lineTo(128 + Math.cos(a) * (major ? 78 : 87), 128 + Math.sin(a) * (major ? 78 : 87));
        ctx.stroke();
      }
      ctx.font = '700 20px Manrope, Arial';
      ctx.fillStyle = '#3d2d25';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      [['XII', 0], ['III', Math.PI / 2], ['VI', Math.PI], ['IX', -Math.PI / 2]].forEach(([t, a]) => {
        ctx.fillText(t, 128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66);
      });
      // 11:55 — almost midnight, time to deliver!
      ctx.strokeStyle = '#2b211d';
      ctx.lineCap = 'round';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(-Math.PI / 2 - 0.38) * 50, 128 + Math.sin(-Math.PI / 2 - 0.38) * 50);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(-Math.PI / 2 + 0.5) * 76, 128 + Math.sin(-Math.PI / 2 + 0.5) * 76);
      ctx.stroke();
      ctx.fillStyle = '#c9973f';
      ctx.beginPath();
      ctx.arc(128, 128, 10, 0, U.TAU);
      ctx.fill();
      ctx.font = '700 15px Manrope, Arial';
      ctx.fillStyle = '#876135';
      ctx.fillText('NORTH POLE POST', 128, 178);
    });

    T.archSign = U.canvasTexture(1280, 300, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      // board
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1c3a2d');
      g.addColorStop(0.55, '#163025');
      g.addColorStop(1, '#0f221b');
      ctx.fillStyle = g;
      U.drawRoundedRect(ctx, 12, 12, w - 24, h - 24, 38);
      ctx.fill();
      ctx.strokeStyle = '#d8a95a';
      ctx.lineWidth = 7;
      U.drawRoundedRect(ctx, 24, 24, w - 48, h - 48, 30);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,221,155,0.35)';
      ctx.lineWidth = 2;
      U.drawRoundedRect(ctx, 38, 38, w - 76, h - 76, 22);
      ctx.stroke();
      // little ornaments
      ctx.fillStyle = '#efc574';
      U.drawStar(ctx, 92, 74, 15, 6.5, 4, 0);
      ctx.fill();
      U.drawStar(ctx, w - 92, 74, 15, 6.5, 4, 0);
      ctx.fill();
      U.drawStar(ctx, 92, h - 74, 11, 5, 4, 0);
      ctx.fill();
      U.drawStar(ctx, w - 92, h - 74, 11, 5, 4, 0);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffedc4';
      ctx.shadowColor = 'rgba(255,185,90,0.5)';
      ctx.shadowBlur = 22;
      ctx.font = '900 136px Fraunces, Georgia, serif';
      ctx.fillText('MISTLETOE HOLLOW', w / 2, h * 0.46, w - 200);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#e8bd74';
      ctx.font = '700 28px Manrope, Arial, sans-serif';
      ctx.fillText('W E L C O M E ,  S A N T A   ·   E S T .  1 2 2 5', w / 2, h * 0.8);
      // holly sprigs by the bottom corners
      for (const sx of [1, -1]) {
        ctx.save();
        ctx.translate(w / 2 + sx * 480, h * 0.32);
        ctx.rotate(sx * -0.35);
        ctx.fillStyle = '#3e8563';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(i * 16 - 14, -i * 8, 24, 8, -0.6 + i * 0.3, 0, U.TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#d9474f';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(i * 13 - 8, 12 - i * 5, 6, 0, U.TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }, { anisotropy: 8 });

    T.cocoaSign = U.canvasTexture(512, 196, (ctx, w, h) => {
      ctx.fillStyle = '#1b2e28';
      U.drawRoundedRect(ctx, 4, 4, w - 8, h - 8, 24);
      ctx.fill();
      ctx.strokeStyle = '#d5a858';
      ctx.lineWidth = 7;
      U.drawRoundedRect(ctx, 12, 12, w - 24, h - 24, 20);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe9bb';
      ctx.font = '700 88px Caveat, Georgia, cursive';
      ctx.fillText('Hot Cocoa', w / 2, h * 0.43);
      ctx.fillStyle = '#e7bd78';
      ctx.font = '700 25px Manrope, Arial';
      ctx.fillText('F R E S H  &  W A R M', w / 2, h * 0.77);
      ctx.fillStyle = '#f1c77a';
      U.drawStar(ctx, 58, 58, 12, 5, 4, 0);
      ctx.fill();
      U.drawStar(ctx, w - 58, 58, 12, 5, 4, 0);
      ctx.fill();
    }, { anisotropy: 8 });

    T.moon = U.canvasTexture(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const halo = ctx.createRadialGradient(256, 256, 100, 256, 256, 252);
      halo.addColorStop(0, 'rgba(255,239,194,0.46)');
      halo.addColorStop(0.42, 'rgba(255,227,174,0.16)');
      halo.addColorStop(1, 'rgba(255,231,185,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      const grd = ctx.createRadialGradient(212, 205, 20, 256, 256, 138);
      grd.addColorStop(0, '#fffbe9');
      grd.addColorStop(0.5, '#ffefc4');
      grd.addColorStop(0.9, '#f3d69c');
      grd.addColorStop(1, '#d8b47d');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(256, 256, 128, 0, U.TAU);
      ctx.fill();
      // craters
      const rng = U.mulberry32(88);
      ctx.save();
      ctx.beginPath();
      ctx.arc(256, 256, 127, 0, U.TAU);
      ctx.clip();
      const craters = [
        [218, 208, 29], [300, 225, 20], [247, 287, 34], [314, 296, 16], [192, 272, 15], [283, 176, 12], [332, 247, 9], [221, 333, 11],
      ];
      craters.forEach(([x, y, r]) => {
        const cg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 2, x, y, r);
        cg.addColorStop(0, 'rgba(194,158,105,0.34)');
        cg.addColorStop(0.65, 'rgba(211,176,118,0.24)');
        cg.addColorStop(1, 'rgba(255,243,210,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, U.TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,248,225,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r - 2, Math.PI * 0.95, Math.PI * 1.75);
        ctx.stroke();
      });
      for (let i = 0; i < 25; i++) {
        ctx.fillStyle = `rgba(150,116,72,${0.06 + rng() * 0.08})`;
        ctx.beginPath();
        ctx.arc(140 + rng() * 230, 140 + rng() * 230, 3 + rng() * 16, 0, U.TAU);
        ctx.fill();
      }
      // soft shadow on lower edge
      const sh = ctx.createRadialGradient(210, 200, 40, 256, 256, 150);
      sh.addColorStop(0, 'rgba(255,255,255,0)');
      sh.addColorStop(0.75, 'rgba(119,82,68,0)');
      sh.addColorStop(1, 'rgba(96,63,76,0.32)');
      ctx.fillStyle = sh;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    });

    T.marker = U.canvasTexture(256, 320, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = 128;
      const cy = 128;
      // halo
      const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 124);
      halo.addColorStop(0, 'rgba(255,214,128,0.55)');
      halo.addColorStop(0.62, 'rgba(255,195,98,0.18)');
      halo.addColorStop(1, 'rgba(255,195,98,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      // gold rim
      ctx.fillStyle = '#f4cd7e';
      ctx.beginPath();
      ctx.arc(cx, cy, 80, 0, U.TAU);
      ctx.fill();
      ctx.fillStyle = '#b98035';
      ctx.beginPath();
      ctx.arc(cx, cy, 71, 0, U.TAU);
      ctx.fill();
      const inner = ctx.createRadialGradient(cx - 18, cy - 24, 10, cx, cy, 68);
      inner.addColorStop(0, '#c43a3d');
      inner.addColorStop(0.65, '#9d2832');
      inner.addColorStop(1, '#711b27');
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(cx, cy, 64, 0, U.TAU);
      ctx.fill();
      // present icon
      ctx.save();
      ctx.translate(cx, cy + 5);
      ctx.fillStyle = '#fff1d2';
      U.drawRoundedRect(ctx, -31, -19, 62, 47, 6);
      ctx.fill();
      ctx.fillStyle = '#ffce77';
      U.drawRoundedRect(ctx, -36, -27, 72, 17, 5);
      ctx.fill();
      ctx.fillStyle = '#ffce77';
      ctx.fillRect(-7, -27, 14, 55);
      ctx.fillStyle = '#ffe7ae';
      ctx.beginPath();
      ctx.ellipse(-12, -33, 11, 7, -0.5, 0, U.TAU);
      ctx.ellipse(12, -33, 11, 7, 0.5, 0, U.TAU);
      ctx.fill();
      ctx.restore();
      // tiny stars around
      ctx.fillStyle = '#ffe7ad';
      U.drawStar(ctx, 40, 62, 9, 4, 4, 0);
      ctx.fill();
      U.drawStar(ctx, 216, 73, 7, 3, 4, 0);
      ctx.fill();
      // chevron
      ctx.strokeStyle = '#ffe0a0';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 30, 232);
      ctx.lineTo(cx, 262);
      ctx.lineTo(cx + 30, 232);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 38, 236);
      ctx.lineTo(cx, 274);
      ctx.lineTo(cx + 38, 236);
      ctx.stroke();
    }, { anisotropy: 8 });

    T.check = U.canvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
      g.addColorStop(0, 'rgba(182,255,218,0.5)');
      g.addColorStop(1, 'rgba(182,255,218,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#aef3ce';
      ctx.beginPath();
      ctx.arc(128, 128, 74, 0, U.TAU);
      ctx.fill();
      ctx.fillStyle = '#1c5f4a';
      ctx.beginPath();
      ctx.arc(128, 128, 64, 0, U.TAU);
      ctx.fill();
      ctx.strokeStyle = '#eafff2';
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(92, 130);
      ctx.lineTo(117, 156);
      ctx.lineTo(170, 97);
      ctx.stroke();
    });

    T.softDisc = U.canvasTexture(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(0,0,0,0.62)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });

    return T;
  }

  SB.buildTextures = buildTextures;
})();
