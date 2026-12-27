/* Santa Bomber — snow, magic sparkles, chimney smoke, shockwaves and fireworks. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;

  class Snowfall {
    constructor(scene, count = 1500) {
      this.count = count;
      this.rng = U.mulberry32(991225);
      this.pos = new Float32Array(count * 3);
      this.size = new Float32Array(count);
      this.alpha = new Float32Array(count);
      this.speed = new Float32Array(count);
      this.sway = new Float32Array(count);
      this.phase = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        this.pos[i * 3] = (this.rng() - 0.5) * 130;
        this.pos[i * 3 + 1] = this.rng() * 65;
        this.pos[i * 3 + 2] = (this.rng() - 0.5) * 130;
        this.size[i] = 0.055 + this.rng() * this.rng() * 0.18;
        this.alpha[i] = 0.36 + this.rng() * 0.62;
        this.speed[i] = 2.8 + this.rng() * 4.2;
        this.sway[i] = 0.25 + this.rng() * 0.8;
        this.phase[i] = this.rng() * U.TAU;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
      this.material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: { uScale: { value: 500 } },
        vertexShader: [
          'attribute float aSize; attribute float aAlpha;',
          'varying float vAlpha; uniform float uScale;',
          'void main(){',
          '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  gl_Position = projectionMatrix * mv;',
          '  gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 34.0);',
          '  vAlpha = aAlpha;',
          '}',
        ].join('\n'),
        fragmentShader: [
          'varying float vAlpha;',
          'void main(){',
          '  vec2 p = gl_PointCoord * 2.0 - 1.0;',
          '  float d = length(p);',
          '  if (d > 1.0) discard;',
          '  float a = smoothstep(1.0, 0.12, d);',
          '  gl_FragColor = vec4(vec3(0.86, 0.93, 1.0), a * vAlpha * 0.82);',
          '}',
        ].join('\n'),
      });
      this.points = new THREE.Points(geo, this.material);
      this.points.frustumCulled = false;
      this.points.renderOrder = 20;
      scene.add(this.points);
    }

    setScale(pixelHeight) {
      this.material.uniforms.uScale.value = pixelHeight * 0.5;
    }

    update(dt, time, camera) {
      const p = this.pos;
      const cx = camera.position.x;
      const cz = camera.position.z;
      const rng = 65;
      for (let i = 0; i < this.count; i++) {
        const j = i * 3;
        p[j + 1] -= this.speed[i] * dt;
        if (p[j + 1] < 0) p[j + 1] += 65;
        p[j] += (1.1 + Math.sin(time * 0.45 + this.phase[i]) * this.sway[i] * 1.7) * dt;
        p[j + 2] += (0.45 + Math.cos(time * 0.33 + this.phase[i]) * this.sway[i]) * dt;
        let dx = p[j] - cx;
        if (dx > rng) p[j] -= rng * 2;
        else if (dx < -rng) p[j] += rng * 2;
        let dz = p[j + 2] - cz;
        if (dz > rng) p[j + 2] -= rng * 2;
        else if (dz < -rng) p[j + 2] += rng * 2;
      }
      this.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  class SparklePool {
    constructor(scene, max = 1000) {
      this.max = max;
      this.cursor = 0;
      this.alive = 0;
      this.pos = new Float32Array(max * 3);
      this.color = new Float32Array(max * 3);
      this.size = new Float32Array(max);
      this.alpha = new Float32Array(max);
      this.parts = new Array(max);
      for (let i = 0; i < max; i++) {
        this.parts[i] = { life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, gravity: 0, drag: 0, size: 0, r: 1, g: 1, b: 1, twinkle: 0, phase: 0 };
        this.pos[i * 3 + 1] = -999;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
      this.uniforms = { uScale: { value: 500 }, uTime: { value: 0 } };
      this.material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: this.uniforms,
        vertexShader: [
          'attribute vec3 aColor; attribute float aSize; attribute float aAlpha;',
          'varying vec3 vColor; varying float vAlpha; uniform float uScale; uniform float uTime;',
          'void main(){',
          '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
          '  gl_Position = projectionMatrix * mv;',
          '  gl_PointSize = clamp(aSize * uScale / max(1.0, -mv.z), 1.0, 64.0);',
          '  vColor = aColor; vAlpha = aAlpha;',
          '}',
        ].join('\n'),
        fragmentShader: [
          'varying vec3 vColor; varying float vAlpha;',
          'void main(){',
          '  vec2 p = gl_PointCoord * 2.0 - 1.0;',
          '  float d = length(p);',
          '  if (d > 1.0) discard;',
          '  float core = exp(-d * d * 11.0);',
          '  float h = exp(-abs(p.y) * 13.0) * exp(-abs(p.x) * 2.6);',
          '  float v = exp(-abs(p.x) * 13.0) * exp(-abs(p.y) * 2.6);',
          '  float rays = (h + v) * 0.58;',
          '  float spark = max(core, rays);',
          '  float a = spark * vAlpha;',
          '  if (a < 0.006) discard;',
          '  gl_FragColor = vec4(vColor * (0.72 + core * 0.9), a);',
          '}',
        ].join('\n'),
      });
      this.points = new THREE.Points(geo, this.material);
      this.points.frustumCulled = false;
      this.points.renderOrder = 18;
      scene.add(this.points);
    }

    setScale(pixelHeight) {
      this.uniforms.uScale.value = pixelHeight * 0.5;
    }

    emit(opts) {
      const p = this.parts[this.cursor];
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const c = opts.color || '#ffd77a';
      const col = new THREE.Color(c);
      p.life = p.maxLife = opts.life || 1;
      p.vx = opts.vx || 0; p.vy = opts.vy || 0; p.vz = opts.vz || 0;
      p.gravity = opts.gravity ?? 2;
      p.drag = opts.drag ?? 0.8;
      p.size = opts.size || 0.32;
      p.r = col.r; p.g = col.g; p.b = col.b;
      p.twinkle = opts.twinkle || 0;
      p.phase = Math.random() * U.TAU;
      this.pos[i * 3] = opts.x; this.pos[i * 3 + 1] = opts.y; this.pos[i * 3 + 2] = opts.z;
      this.color[i * 3] = col.r; this.color[i * 3 + 1] = col.g; this.color[i * 3 + 2] = col.b;
      this.size[i] = p.size;
      this.alpha[i] = 1;
      this.points.geometry.attributes.aColor.needsUpdate = true;
      this.points.geometry.attributes.aSize.needsUpdate = true;
    }

    burst(position, opts = {}) {
      const count = opts.count || 24;
      const colors = opts.colors || ['#ffd77a', '#ffe9b0', '#fff7e0'];
      const spMin = opts.speedMin ?? 2;
      const spMax = opts.speedMax ?? 7;
      const up = opts.up ?? 0.35;
      const radius = opts.radius || 0;
      const gravity = opts.gravity ?? 4;
      const drag = opts.drag ?? 0.9;
      const lifeMin = opts.lifeMin ?? 0.55;
      const lifeMax = opts.lifeMax ?? 1.25;
      const sizeMin = opts.sizeMin ?? 0.22;
      const sizeMax = opts.sizeMax ?? 0.6;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * U.TAU;
        const z = Math.random() * 2 - 1;
        const r = Math.sqrt(Math.max(0, 1 - z * z));
        const sp = spMin + Math.random() * (spMax - spMin);
        const dirx = Math.cos(a) * r;
        const diry = z;
        const dirz = Math.sin(a) * r;
        const ox = (Math.random() - 0.5) * radius;
        const oy = (Math.random() - 0.5) * radius;
        const oz = (Math.random() - 0.5) * radius;
        this.emit({
          x: position.x + ox, y: position.y + oy, z: position.z + oz,
          vx: dirx * sp + (opts.vx || 0),
          vy: diry * sp * 0.8 + up * sp + (opts.vy || 0),
          vz: dirz * sp + (opts.vz || 0),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: lifeMin + Math.random() * (lifeMax - lifeMin),
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          gravity, drag, twinkle: Math.random() < 0.25 ? 1 : 0,
        });
      }
    }

    update(dt, time) {
      let any = false;
      for (let i = 0; i < this.max; i++) {
        const p = this.parts[i];
        if (p.life <= 0) {
          if (this.alpha[i] !== 0) { this.alpha[i] = 0; any = true; }
          continue;
        }
        any = true;
        p.life -= dt;
        if (p.life <= 0) {
          this.alpha[i] = 0;
          this.pos[i * 3 + 1] = -999;
          continue;
        }
        const dragF = Math.exp(-p.drag * dt);
        p.vx *= dragF; p.vz *= dragF;
        p.vy = p.vy * dragF - p.gravity * dt;
        this.pos[i * 3] += p.vx * dt;
        this.pos[i * 3 + 1] += p.vy * dt;
        this.pos[i * 3 + 2] += p.vz * dt;
        const t = p.life / p.maxLife;
        let a = Math.min(1, t * 2.8) * (0.55 + 0.45 * t);
        if (p.twinkle) a *= 0.62 + 0.38 * Math.sin(time * 22 + p.phase);
        this.alpha[i] = Math.max(0, a);
      }
      if (any) {
        this.uniforms.uTime.value = time;
        this.points.geometry.attributes.position.needsUpdate = true;
        this.points.geometry.attributes.aAlpha.needsUpdate = true;
      }
    }
  }

  class SmokeSystem {
    constructor(scene, max = 120) {
      this.max = max;
      this.cursor = 0;
      this.pos = new Float32Array(max * 3);
      this.size = new Float32Array(max);
      this.alpha = new Float32Array(max);
      this.parts = new Array(max);
      for (let i = 0; i < max; i++) {
        this.parts[i] = { life: 0, maxLife: 1, vx: 0, vy: 0.5, vz: 0, growth: 1, baseSize: 1, alpha: 0.2 };
        this.pos[i * 3 + 1] = -999;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
      geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
      this.uniforms = { uScale: { value: 500 } };
      this.material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: this.uniforms,
        vertexShader: [
          'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale;',
          'void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;',
          ' gl_PointSize = clamp(aSize * uScale / max(1.0,-mv.z), 1.0, 110.0); vA = aAlpha; }',
        ].join('\n'),
        fragmentShader: [
          'varying float vA;',
          'void main(){ vec2 p=gl_PointCoord*2.0-1.0; float d=length(p); if(d>1.0) discard;',
          ' float a = smoothstep(1.0,0.0,d); a *= a;',
          ' gl_FragColor=vec4(vec3(1.0,0.87,0.69), a*vA); }',
        ].join('\n'),
      });
      this.points = new THREE.Points(geo, this.material);
      this.points.frustumCulled = false;
      this.points.renderOrder = 14;
      scene.add(this.points);
    }

    setScale(pixelHeight) {
      this.uniforms.uScale.value = pixelHeight * 0.55;
    }

    emit(position, opts = {}) {
      const p = this.parts[this.cursor];
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      p.life = p.maxLife = opts.life || 2.8;
      p.vx = opts.vx ?? (Math.random() - 0.5) * 0.4;
      p.vy = opts.vy ?? (0.9 + Math.random() * 0.8);
      p.vz = opts.vz ?? (Math.random() - 0.5) * 0.4;
      p.growth = opts.growth ?? 2.3;
      p.baseSize = opts.size ?? 1.0;
      p.alpha = opts.alpha ?? 0.22;
      this.pos[i * 3] = position.x + (Math.random() - 0.5) * 0.8;
      this.pos[i * 3 + 1] = position.y;
      this.pos[i * 3 + 2] = position.z + (Math.random() - 0.5) * 0.8;
      this.size[i] = p.baseSize;
      this.alpha[i] = 0;
    }

    update(dt, time) {
      let any = false;
      for (let i = 0; i < this.max; i++) {
        const p = this.parts[i];
        if (p.life <= 0) {
          if (this.alpha[i] !== 0) { this.alpha[i] = 0; any = true; }
          continue;
        }
        any = true;
        p.life -= dt;
        if (p.life <= 0) { this.alpha[i] = 0; this.pos[i * 3 + 1] = -999; continue; }
        const age = 1 - p.life / p.maxLife;
        p.vx += Math.sin(time * 0.9 + i * 1.7) * 0.14 * dt;
        this.pos[i * 3] += (p.vx + Math.sin(time * 0.8 + i) * 0.35) * dt;
        this.pos[i * 3 + 1] += p.vy * dt;
        this.pos[i * 3 + 2] += (p.vz + Math.cos(time * 0.7 + i * 2.1) * 0.3) * dt;
        this.size[i] = p.baseSize * (0.7 + age * p.growth);
        this.alpha[i] = p.alpha * Math.sin(Math.min(1, age * 5) * Math.PI * 0.5) * Math.pow(1 - age, 1.4);
      }
      if (any) {
        this.points.geometry.attributes.position.needsUpdate = true;
        this.points.geometry.attributes.aSize.needsUpdate = true;
        this.points.geometry.attributes.aAlpha.needsUpdate = true;
      }
    }
  }

  class RingFx {
    constructor(scene, count = 8) {
      this.items = [];
      const geo = new THREE.RingGeometry(0.68, 0.86, 56);
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffd77a, transparent: true, opacity: 0, side: THREE.DoubleSide,
          depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        mesh.renderOrder = 15;
        scene.add(mesh);
        this.items.push({ mesh, mat, life: 0, maxLife: 1, from: 1, to: 5 });
      }
      this.cursor = 0;
    }

    spawn(position, color = '#ffd77a', from = 1.5, to = 7, life = 0.85, vertical = false) {
      const it = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;
      it.mesh.position.copy(position);
      it.mesh.rotation.x = vertical ? 0 : -Math.PI / 2;
      it.mesh.rotation.z = 0;
      it.mat.color.set(color);
      it.mat.opacity = 0.95;
      it.mesh.visible = true;
      it.life = it.maxLife = life;
      it.from = from;
      it.to = to;
      it.mesh.scale.setScalar(from);
    }

    update(dt) {
      for (const it of this.items) {
        if (it.life <= 0) continue;
        it.life -= dt;
        if (it.life <= 0) { it.mesh.visible = false; it.mat.opacity = 0; continue; }
        const t = 1 - it.life / it.maxLife;
        const e = U.easeOutCubic(t);
        it.mesh.scale.setScalar(U.lerp(it.from, it.to, e));
        it.mat.opacity = 0.9 * Math.pow(1 - t, 1.7);
      }
    }
  }

  class FlashPool {
    constructor(scene, count = 10) {
      this.items = [];
      const tex = U.makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.38)');
      for (let i = 0; i < count; i++) {
        const mat = new THREE.SpriteMaterial({
          map: tex, color: 0xffd77a, transparent: true, opacity: 0,
          depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
        });
        const s = new THREE.Sprite(mat);
        s.visible = false;
        s.renderOrder = 17;
        scene.add(s);
        this.items.push({ sprite: s, mat, life: 0, maxLife: 1, from: 4, to: 15 });
      }
      this.cursor = 0;
      this.shake = 0;
    }

    spawn(position, color = '#ffe2a0', from = 4, to = 15, life = 0.55) {
      const it = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;
      it.sprite.position.copy(position);
      it.sprite.visible = true;
      it.mat.color.set(color);
      it.mat.opacity = 0.9;
      it.life = it.maxLife = life;
      it.from = from; it.to = to;
      it.sprite.scale.setScalar(from);
    }

    update(dt) {
      for (const it of this.items) {
        if (it.life <= 0) continue;
        it.life -= dt;
        if (it.life <= 0) { it.sprite.visible = false; it.mat.opacity = 0; continue; }
        const t = 1 - it.life / it.maxLife;
        it.sprite.scale.setScalar(U.lerp(it.from, it.to, U.easeOutCubic(t)));
        it.mat.opacity = 0.85 * Math.pow(1 - t, 1.8);
      }
    }
  }

  class Fx {
    constructor(scene) {
      this.scene = scene;
      this.snow = new Snowfall(scene, document.documentElement.classList.contains('touch') ? 980 : 1850);
      this.sparkles = new SparklePool(scene, 1000);
      this.smoke = new SmokeSystem(scene, 130);
      this.rings = new RingFx(scene, 8);
      this.flashes = new FlashPool(scene, 10);
      this.delayed = [];
      this.quality = 'high';
      this.colorCache = {};
    }

    setViewport(pixelHeight) {
      this.snow.setScale(pixelHeight);
      this.sparkles.setScale(pixelHeight);
      this.smoke.setScale(pixelHeight);
    }

    reset() {
      this.delayed.length = 0;
      for (const pool of [this.sparkles, this.smoke]) {
        for (let i = 0; i < pool.max; i++) {
          pool.parts[i].life = 0;
          pool.alpha[i] = 0;
          pool.pos[i * 3 + 1] = -999;
        }
        pool.points.geometry.attributes.position.needsUpdate = true;
        pool.points.geometry.attributes.aAlpha.needsUpdate = true;
        if (pool.points.geometry.attributes.aSize) pool.points.geometry.attributes.aSize.needsUpdate = true;
      }
      for (const r of this.rings.items) { r.life = 0; r.mesh.visible = false; r.mat.opacity = 0; }
      for (const f of this.flashes.items) { f.life = 0; f.sprite.visible = false; f.mat.opacity = 0; }
    }

    delay(seconds, fn) {
      this.delayed.push({ t: seconds, fn });
    }

    giftTrail(pos, color = '#ffd77a') {
      this.sparkles.emit({
        x: pos.x + (Math.random() - 0.5) * 0.45,
        y: pos.y + (Math.random() - 0.5) * 0.45,
        z: pos.z + (Math.random() - 0.5) * 0.45,
        vx: (Math.random() - 0.5) * 0.6,
        vy: 0.2 + Math.random() * 0.6,
        vz: (Math.random() - 0.5) * 0.6,
        life: 0.5 + Math.random() * 0.5,
        size: 0.16 + Math.random() * 0.22,
        color: Math.random() < 0.6 ? color : '#fff4d6',
        gravity: -0.2, drag: 1.2, twinkle: 1,
      });
    }

    hitBurst(pos, accent = '#ffd77a') {
      const p = new THREE.Vector3(pos.x, pos.y + 0.5, pos.z);
      this.sparkles.burst(p, {
        count: 62, colors: ['#ffe6a3', '#ffc65c', accent, '#fff8e8'],
        speedMin: 2.6, speedMax: 9.5, up: 0.55, radius: 1.2,
        gravity: 4.6, drag: 0.85, lifeMin: 0.7, lifeMax: 1.9, sizeMin: 0.24, sizeMax: 0.74,
      });
      this.sparkles.burst(p, {
        count: 24, colors: ['#ffffff', '#b8ffe5', '#ffd77a'],
        speedMin: 0.4, speedMax: 2.2, up: 1.2, radius: 0.8,
        gravity: -0.6, drag: 1.4, lifeMin: 0.8, lifeMax: 2.2, sizeMin: 0.18, sizeMax: 0.38,
      });
      this.rings.spawn(new THREE.Vector3(pos.x, U.lerp(pos.y, 14.4, 0.2), pos.z), '#ffd77a', 1.7, 6.8, 0.9);
      this.rings.spawn(new THREE.Vector3(pos.x, pos.y, pos.z), '#fff1c4', 1.3, 4.2, 0.65, true);
      this.flashes.spawn(p, '#ffe2a0', 5, 17, 0.6);
      this.delay(0.16, () => {
        this.sparkles.burst(new THREE.Vector3(pos.x, pos.y + 1.2, pos.z), {
          count: 26, colors: ['#ffd77a', '#ff9e82', '#c3ffd8'],
          speedMin: 0.5, speedMax: 3.2, up: 1.6, radius: 0.8, gravity: 1.2, drag: 1.6,
          lifeMin: 1.0, lifeMax: 2.3, sizeMin: 0.18, sizeMax: 0.4,
        });
      });
    }

    missPuff(pos, accent = '#ffd77a') {
      this.sparkles.burst(new THREE.Vector3(pos.x, pos.y + 0.2, pos.z), {
        count: 22, colors: ['#e8f2ff', '#ffffff', '#a9c5e8'],
        speedMin: 0.7, speedMax: 3.8, up: 0.85, radius: 0.4,
        gravity: 3.2, drag: 1.6, lifeMin: 0.45, lifeMax: 1.1, sizeMin: 0.2, sizeMax: 0.55,
      });
      this.sparkles.burst(new THREE.Vector3(pos.x, pos.y + 0.3, pos.z), {
        count: 7, colors: [accent, '#ffb3a1'],
        speedMin: 0.8, speedMax: 2.3, up: 1.4, radius: 0.2, gravity: 4, drag: 1.1,
        lifeMin: 0.4, lifeMax: 0.9, sizeMin: 0.14, sizeMax: 0.3,
      });
    }

    firework(position, palette) {
      const pal = palette || ['#ffd77a', '#ff8c7c', '#9ff5d1', '#fff5df', '#cdb4ff', '#ffbd67'];
      this.sparkles.burst(position, {
        count: 68, colors: pal, speedMin: 5.5, speedMax: 14.5, up: 0.1, radius: 0.5,
        gravity: 2.4, drag: 1.15, lifeMin: 1.0, lifeMax: 2.3, sizeMin: 0.3, sizeMax: 0.74,
      });
      this.sparkles.burst(position, {
        count: 26, colors: ['#fff7df', '#ffd77a'], speedMin: 1.2, speedMax: 4.2, up: 0.05,
        radius: 0.3, gravity: 1.2, drag: 1.5, lifeMin: 0.9, lifeMax: 1.8, sizeMin: 0.22, sizeMax: 0.48,
      });
      this.flashes.spawn(position, '#ffe7b0', 10, 28, 0.35);
      this.delay(0.25, () => {
        this.sparkles.burst(position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6)), {
          count: 20, colors: pal, speedMin: 2, speedMax: 6, up: 0.05, radius: 0.2,
          gravity: 3, drag: 1.3, lifeMin: 0.6, lifeMax: 1.4, sizeMin: 0.2, sizeMax: 0.42,
        });
      });
    }

    update(dt, time, camera) {
      for (let i = this.delayed.length - 1; i >= 0; i--) {
        const d = this.delayed[i];
        d.t -= dt;
        if (d.t <= 0) { this.delayed.splice(i, 1); d.fn(); }
      }
      this.snow.update(dt, time, camera);
      this.sparkles.update(dt, time);
      this.smoke.update(dt, time);
      this.rings.update(dt);
      this.flashes.update(dt);
    }
  }

  SB.Fx = Fx;
})();
