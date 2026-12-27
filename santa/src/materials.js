/* Santa Bomber — house palettes and shared physically-lit storybook materials. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});

  SB.STYLE_CFG = {
    snowman: {
      name: '雪人小屋', wall: '#d7e6f5', wallLine: '#9db7d0', roof: '#4f7ea8', roofLine: '#2e5273',
      trim: '#7b98b5', accent: '#e75b63', door: '#365779', w: 11.0, d: 8.6,
      log: false, shutters: false, dormer: true, tower: false, star: false, type: 'siding',
    },
    pine: {
      name: '松果小屋', wall: '#8b5e3d', wallLine: '#573a27', roof: '#235b46', roofLine: '#143c2d',
      trim: '#ecd9b6', accent: '#f1bf63', door: '#4b2f23', w: 11.6, d: 8.8,
      log: true, shutters: true, dormer: true, tower: false, star: false, type: 'log',
    },
    candy: {
      name: '糖果屋', wall: '#e9a7b2', wallLine: '#bc7c8a', roof: '#62b09e', roofLine: '#3c877a',
      trim: '#fff3e4', accent: '#f36b80', door: '#c8435b', w: 11.0, d: 8.5,
      log: false, shutters: true, dormer: true, tower: false, star: false, type: 'siding',
    },
    workshop: {
      name: '蓝顶工坊', wall: '#83654e', wallLine: '#5a4335', roof: '#3c74a2', roofLine: '#264e74',
      trim: '#eee0cb', accent: '#f3c36b', door: '#274b62', w: 11.7, d: 8.7,
      log: false, shutters: true, dormer: true, tower: false, star: false, type: 'siding',
    },
    crimson: {
      name: '红顶木屋', wall: '#ead7b8', wallLine: '#baa07c', roof: '#b7313b', roofLine: '#7a1e28',
      trim: '#4e3027', accent: '#2b5c49', door: '#2a5646', w: 11.2, d: 8.8,
      log: false, shutters: true, dormer: true, tower: false, star: false, type: 'siding',
    },
    gingerbread: {
      name: '姜饼屋', wall: '#aa744a', wallLine: '#7d5031', roof: '#744832', roofLine: '#4e3022',
      trim: '#fff0d9', accent: '#e95053', door: '#743c29', w: 11.0, d: 8.5,
      log: false, shutters: false, dormer: true, tower: false, star: false, type: 'siding',
    },
    aurora: {
      name: '极光庄园', wall: '#33466e', wallLine: '#212f50', roof: '#583d7a', roofLine: '#3a2858',
      trim: '#ecd6a2', accent: '#f2ca77', door: '#3b284f', w: 11.8, d: 8.8,
      log: false, shutters: true, dormer: false, tower: false, star: true, type: 'siding',
    },
    post: {
      name: '钟楼邮局', wall: '#ead9bc', wallLine: '#bda783', roof: '#8c2b32', roofLine: '#5e1a21',
      trim: '#4e3528', accent: '#2d5c49', door: '#2d4e3f', w: 10.4, d: 8.3,
      log: false, shutters: true, dormer: false, tower: true, star: false, type: 'siding',
    },
  };

  function std(color, o = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: o.roughness ?? 0.84,
      metalness: o.metalness ?? 0,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.emissiveIntensity ?? 0,
      flatShading: !!o.flatShading,
      side: o.side ?? THREE.FrontSide,
    });
  }

  SB.buildMaterials = function (T) {
    const shared = {
      snow: std('#e9f2ff', { roughness: 0.93 }),
      snowBright: std('#f8fbff', { roughness: 0.8 }),
      snowSoft: std('#cfdff5', { roughness: 0.96 }),
      wood: std('#4e3328', { roughness: 0.86 }),
      woodLight: std('#7d573c', { roughness: 0.84 }),
      woodWarm: std('#976b46', { roughness: 0.82 }),
      woodDark: std('#2b1c17', { roughness: 0.86 }),
      trimCream: std('#f2e5cb', { roughness: 0.68 }),
      gold: std('#efc06b', { roughness: 0.34, metalness: 0.3, emissive: '#6d440f', emissiveIntensity: 0.25 }),
      goldGlow: new THREE.MeshStandardMaterial({
        color: '#ffe29a', roughness: 0.28, metalness: 0.25, emissive: '#ffb84e', emissiveIntensity: 1.7,
      }),
      stone: new THREE.MeshStandardMaterial({ map: T.stone, roughness: 0.9 }),
      brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.88 }),
      window: new THREE.MeshStandardMaterial({
        color: '#ffeab4', roughness: 0.24, metalness: 0.04, emissive: '#ffb447', emissiveIntensity: 1.9,
      }),
      windowSoft: new THREE.MeshStandardMaterial({
        color: '#ffe0a4', roughness: 0.26, metalness: 0.04, emissive: '#ffab3d', emissiveIntensity: 1.25,
      }),
      coal: std('#12151f', { roughness: 0.76 }),
      carrot: std('#e97b35', { roughness: 0.7 }),
      leafDark: std('#1d4c39', { roughness: 0.9, flatShading: true }),
      leafMid: std('#29664d', { roughness: 0.9, flatShading: true }),
      leafLight: std('#3d7c5c', { roughness: 0.9, flatShading: true }),
      leafSnow: std('#eaf3ff', { roughness: 0.9, flatShading: true }),
      trunk: std('#4d3426', { roughness: 0.96 }),
      candyStripe: new THREE.MeshStandardMaterial({ map: T.candy, roughness: 0.45 }),
      ice: new THREE.MeshStandardMaterial({
        color: '#d4eeff', roughness: 0.18, metalness: 0.12,
        emissive: '#4e8fbd', emissiveIntensity: 0.3,
      }),
      darkMetal: std('#28303d', { roughness: 0.48, metalness: 0.42 }),
      red: std('#c4383f', { roughness: 0.58 }),
      redDeep: std('#87212b', { roughness: 0.62 }),
      green: std('#235846', { roughness: 0.62 }),
      greenDeep: std('#173c31', { roughness: 0.66 }),
      cream: std('#f4e7cd', { roughness: 0.64 }),
      pink: std('#f191a3', { roughness: 0.6 }),
      mint: std('#7ecbb5', { roughness: 0.58 }),
      blue: std('#5f8ec4', { roughness: 0.58 }),
      purple: std('#8061ae', { roughness: 0.6 }),
      orange: std('#e9894d', { roughness: 0.62 }),
      chimneyRim: std('#f4dfb7', { roughness: 0.42, metalness: 0.22, emissive: '#5e411e', emissiveIntensity: 0.22 }),
      star: new THREE.MeshStandardMaterial({
        color: '#ffe49c', roughness: 0.25, metalness: 0.35, emissive: '#ffb744', emissiveIntensity: 2.3,
      }),
      warmPane: new THREE.MeshBasicMaterial({ color: '#ffd083', toneMapped: false }),
      holeMat: new THREE.MeshBasicMaterial({ color: '#090b14', side: THREE.DoubleSide, toneMapped: false }),
      emberMat: new THREE.MeshBasicMaterial({
        color: '#ffb45e', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }),
      bulbMat: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    };

    shared.giftMats = {
      red: std('#cf3c43', { roughness: 0.5 }),
      green: std('#2a7157', { roughness: 0.52 }),
      gold: std('#e8b753', { roughness: 0.38, metalness: 0.28 }),
      cream: std('#f4e5c8', { roughness: 0.58 }),
      blue: std('#4e79b5', { roughness: 0.54 }),
      pink: std('#ed8fa4', { roughness: 0.54 }),
      purple: std('#8060a8', { roughness: 0.56 }),
      ribbonGold: std('#ffd277', { roughness: 0.34, metalness: 0.32 }),
      ribbonCream: std('#fff4de', { roughness: 0.5 }),
      ribbonRed: std('#d63e45', { roughness: 0.48 }),
      ribbonGreen: std('#2a6d52', { roughness: 0.52 }),
    };

    const styles = {};
    for (const [key, cfg] of Object.entries(SB.STYLE_CFG)) {
      const wallTex = cfg.type === 'log' ? T.getLog(cfg.wall, cfg.wallLine) : T.getSiding(cfg.wall, cfg.wallLine);
      const roofTex = T.getShingle(cfg.roof, cfg.roofLine);
      styles[key] = {
        cfg,
        siding: new THREE.MeshStandardMaterial({ map: wallTex, roughness: cfg.type === 'log' ? 0.9 : 0.85 }),
        roof: new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.82 }),
        gable: std(cfg.wall, { roughness: 0.86 }),
        trim: std(cfg.trim, { roughness: 0.72 }),
        accent: std(cfg.accent, { roughness: 0.66 }),
        door: std(cfg.door, { roughness: 0.62 }),
        doorPanel: std(cfg.door, { roughness: 0.58 }),
        roofSolid: std(cfg.roof, { roughness: 0.78 }),
        roofSnowSolid: std(cfg.roofLine, { roughness: 0.84 }),
      };
    }
    return { shared, styles };
  };

  SB.std = std;

  // Small mesh helpers shared by the building and prop builders.
  function transform(mesh, x, y, z, o) {
    mesh.position.set(x, y, z);
    if (o.rx) mesh.rotation.x = o.rx;
    if (o.ry) mesh.rotation.y = o.ry;
    if (o.rz) mesh.rotation.z = o.rz;
    if (o.sx != null || o.sy != null || o.sz != null) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    mesh.castShadow = o.cast !== false;
    mesh.receiveShadow = o.receive !== false;
    return mesh;
  }

  let _glowTex;
  const G = {
    box(parent, w, h, d, mat, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      parent.add(transform(m, x, y, z, o));
      return m;
    },
    cyl(parent, rt, rb, h, seg, mat, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, o.hseg || 1, !!o.open), mat);
      parent.add(transform(m, x, y, z, o));
      return m;
    },
    sphere(parent, r, mat, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.wseg || 14, o.hseg || 10), mat);
      parent.add(transform(m, x, y, z, o));
      return m;
    },
    cone(parent, r, h, seg, mat, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 12, o.hseg || 1, !!o.open), mat);
      parent.add(transform(m, x, y, z, o));
      return m;
    },
    torus(parent, r, tube, mat, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, o.rseg || 10, o.tseg || 24, o.arc || Math.PI * 2), mat);
      parent.add(transform(m, x, y, z, o));
      return m;
    },
    glow(parent, color, x, y, z, size, opacity = 0.5, o = {}) {
      if (!_glowTex) _glowTex = SB.U.makeGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.4)');
      const mat = new THREE.SpriteMaterial({
        map: _glowTex, color, transparent: true, opacity,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      if (Array.isArray(size)) sp.scale.set(size[0], size[1], 1);
      else sp.scale.set(size, size, 1);
      sp.renderOrder = o.renderOrder ?? 11;
      sp.userData.noMerge = true;
      parent.add(sp);
      return sp;
    },
    starGeometry(outer = 1, inner = 0.46, depth = 0.28) {
      const shape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 1,
      });
      geo.center();
      return geo;
    },
  };
  SB.G = G;
})();
