/* Santa Bomber — shared math, canvas textures and geometry helpers. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const TAU = Math.PI * 2;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const damp = (a, b, lambda, dt) => b + (a - b) * Math.exp(-lambda * dt);
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const dampAngle = (angle, target, lambda, dt) => {
    const delta = ((target - angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return angle + delta * (1 - Math.exp(-lambda * dt));
  };
  const angleDelta = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fmt(n) {
    return Math.max(0, Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function pad(n, len = 2) {
    return String(Math.max(0, Math.floor(n))).padStart(len, '0');
  }
  function shuffle(arr, rng = Math.random) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function canvasTexture(w, h, draw, options = {}) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = options.colorSpace === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    if (options.repeat) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(options.repeat[0], options.repeat[1]);
    }
    if (options.anisotropy) tex.anisotropy = options.anisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rotation + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // Soft radial glow, reused for lamps, windows, stars and missiles.
  function makeGlowTexture(inner = '#ffffff', mid = 'rgba(255,255,255,0.45)') {
    return canvasTexture(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, inner);
      g.addColorStop(0.22, inner);
      g.addColorStop(0.48, mid);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  function makeSparkTexture() {
    return canvasTexture(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.18, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.translate(w / 2, h / 2);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * 0.46, 0);
        ctx.lineTo(0, w * 0.035);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  // Thin, subtle paper grain. Used on the UI and on sign textures.
  function makeGrainTexture(size = 256) {
    return canvasTexture(size, size, (ctx, w, h) => {
      const img = ctx.createImageData(w, h);
      const rng = mulberry32(1225);
      for (let i = 0; i < w * h; i++) {
        const v = 225 + Math.floor(rng() * 30);
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v;
        img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = Math.floor(rng() * 28);
      }
      ctx.putImageData(img, 0, 0);
    }, { colorSpace: false });
  }

  function makeLabelTexture(lines, opts = {}) {
    const w = opts.width || 1024;
    const h = opts.height || 256;
    return canvasTexture(w, h, (ctx) => {
      if (opts.background) {
        drawRoundedRect(ctx, 8, 8, w - 16, h - 16, opts.radius || 42);
        ctx.fillStyle = opts.background;
        ctx.fill();
        if (opts.border) {
          ctx.lineWidth = 8;
          ctx.strokeStyle = opts.border;
          ctx.stroke();
        }
      }
      const arr = Array.isArray(lines) ? lines : [lines];
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      arr.forEach((line, i) => {
        const cfg = typeof line === 'string' ? { text: line } : line;
        ctx.font = cfg.font || `900 ${Math.round(h * 0.5)}px Georgia, serif`;
        ctx.fillStyle = cfg.color || '#fff3dd';
        if (cfg.shadow) {
          ctx.shadowColor = cfg.shadow;
          ctx.shadowBlur = cfg.shadowBlur || 12;
        } else {
          ctx.shadowBlur = 0;
        }
        const x = cfg.x != null ? cfg.x : w / 2;
        const y = cfg.y != null ? cfg.y : (h / (arr.length + 0.35)) * (i + 0.72);
        ctx.fillText(cfg.text, x, y, cfg.maxWidth || w * 0.9);
      });
    });
  }

  // Build a horizontal ribbon following a list of {x,z} points. Used for snowy roads.
  function makeRibbonGeometry(points, width, y = 0.06, segmentsPer = 12) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, 0, p.z)), !!points.closed);
    const count = Math.max(2, Math.floor(points.length * segmentsPer));
    const pts = curve.getSpacedPoints(count);
    const positions = [];
    const uvs = [];
    const normals = [];
    const indices = [];
    const up = new THREE.Vector3(0, 1, 0);
    let dist = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      if (i > 0) dist += p.distanceTo(prev);
      const tan = new THREE.Vector3(next.x - prev.x, 0, next.z - prev.z).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();
      const wobble = 1 + 0.08 * Math.sin(i * 0.71);
      const lx = p.x - side.x * width * 0.5 * wobble;
      const lz = p.z - side.z * width * 0.5 * wobble;
      const rx = p.x + side.x * width * 0.5 * wobble;
      const rz = p.z + side.z * width * 0.5 * wobble;
      positions.push(lx, y, lz, rx, y, rz);
      uvs.push(0, dist / 7.6, 1, dist / 7.6);
      normals.push(0, 1, 0, 0, 1, 0);
      if (i < pts.length - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    return geo;
  }

  // Merge opaque, non-dynamic meshes under a root into a handful of draw calls.
  // Anything marked userData.noMerge (or inside a noMerge subtree) is left alone.
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    const buckets = new Map();
    const remove = [];
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
      if (Array.isArray(obj.material)) return;
      let p = obj;
      while (p && p !== root) {
        if (p.userData.noMerge) return;
        p = p.parent;
      }
      if (obj.userData.noMerge) return;
      const mat = obj.material;
      if (!mat || mat.transparent || mat.depthWrite === false || mat.blending !== THREE.NormalBlending) return;
      if (!obj.geometry || !obj.geometry.attributes.position) return;
      if (mat.userData && mat.userData.noMerge) return;
      const key = [mat.uuid, obj.castShadow ? 1 : 0, obj.renderOrder || 0].join('|');
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material: mat, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, renderOrder: obj.renderOrder || 0, parts: [], count: 0 };
        buckets.set(key, bucket);
      }
      if (obj.receiveShadow) bucket.receiveShadow = true;
      const g = obj.geometry.clone();
      g.applyMatrix4(obj.matrixWorld);
      const ni = g.index ? g.toNonIndexed() : g;
      const pos = ni.attributes.position;
      if (!pos) return;
      const normal = ni.attributes.normal;
      const uv = ni.attributes.uv;
      const color = ni.attributes.color;
      const n = pos.count;
      bucket.parts.push({ pos, normal, uv, color, n });
      bucket.count += n;
      remove.push(obj);
    });
    for (const obj of remove) {
      obj.parent?.remove(obj);
    }
    for (const bucket of buckets.values()) {
      const positions = new Float32Array(bucket.count * 3);
      const normals = new Float32Array(bucket.count * 3);
      const uvs = new Float32Array(bucket.count * 2);
      const hasColor = bucket.parts.some((part) => part.color);
      const colors = hasColor ? new Float32Array(bucket.count * 4).fill(1) : null;
      let o = 0;
      for (const part of bucket.parts) {
        positions.set(part.pos.array, o * 3);
        if (part.normal) normals.set(part.normal.array, o * 3);
        if (part.uv) uvs.set(part.uv.array, o * 2);
        if (hasColor) {
          if (part.color) {
            for (let k = 0; k < part.n; k++) {
              colors[(o + k) * 4] = part.color.getX(k);
              colors[(o + k) * 4 + 1] = part.color.getY(k);
              colors[(o + k) * 4 + 2] = part.color.getZ(k);
              colors[(o + k) * 4 + 3] = part.color.itemSize === 4 ? part.color.getW(k) : 1;
            }
          }
        }
        o += part.n;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      if (hasColor) geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.renderOrder = bucket.renderOrder;
      mesh.frustumCulled = false;
      mesh.name = 'merged-static';
      root.add(mesh);
    }
    return buckets.size;
  }

  // Create a text sprite (for 3D signs / markers) with a transparent canvas.
  function makeTextSprite(text, opts = {}) {
    const font = opts.font || '800 110px Manrope, Arial, sans-serif';
    const c = makeCanvas(10, 10);
    const ctx = c.getContext('2d');
    ctx.font = font;
    const metrics = ctx.measureText(text);
    const pad = opts.pad || 26;
    const w = Math.ceil(metrics.width + pad * 2);
    const h = opts.height || 150;
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (opts.bg) {
      drawRoundedRect(g, 4, 4, w - 8, h - 8, h * 0.35);
      g.fillStyle = opts.bg;
      g.fill();
      if (opts.border) {
        g.lineWidth = 5;
        g.strokeStyle = opts.border;
        g.stroke();
      }
    }
    if (opts.shadow) {
      g.shadowColor = opts.shadow;
      g.shadowBlur = 16;
    }
    g.fillStyle = opts.color || '#fff3dd';
    g.fillText(text, w / 2, h * 0.52 + (opts.offsetY || 0));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    const material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: opts.depthTest !== false, toneMapped: false, fog: false });
    const sprite = new THREE.Sprite(material);
    const scale = opts.scale || 5;
    sprite.scale.set((scale * w) / h, scale, 1);
    return sprite;
  }

  SB.U = {
    TAU, clamp, lerp, invLerp, damp, smoothstep, easeOutCubic, easeOutBack, easeInOut,
    dampAngle, angleDelta, mulberry32, fmt, pad, shuffle, makeCanvas, canvasTexture,
    drawRoundedRect, drawStar, makeGlowTexture, makeSparkTexture, makeGrainTexture,
    makeLabelTexture, makeRibbonGeometry, mergeStatic, makeTextSprite,
  };
})();
