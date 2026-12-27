/* Santa Bomber — the big storybook props of Mistletoe Hollow. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;
  const G = SB.G;
  const std = SB.std;

  function createGiftBox(M, opts = {}) {
    const S = M.shared;
    const g = new THREE.Group();
    const w = opts.w || 1.0;
    const h = opts.h || 0.82;
    const d = opts.d || 0.95;
    const bodyKey = opts.body || 'red';
    const ribbonKey = opts.ribbon || 'ribbonGold';
    const body = S.giftMats[bodyKey] || S.giftMats.red;
    const ribbon = S.giftMats[ribbonKey] || S.giftMats.ribbonGold;
    G.box(g, w, h, d, body, 0, h / 2, 0);
    G.box(g, w * 0.2, h + 0.025, 0.055, ribbon, 0, h / 2, d / 2 + 0.015, { cast: false });
    G.box(g, w * 0.2, h + 0.025, 0.055, ribbon, 0, h / 2, -d / 2 - 0.015, { cast: false });
    G.box(g, 0.055, h + 0.025, d * 0.2, ribbon, w / 2 + 0.015, h / 2, 0, { cast: false });
    G.box(g, 0.055, h + 0.025, d * 0.2, ribbon, -w / 2 - 0.015, h / 2, 0, { cast: false });
    G.box(g, w + 0.055, 0.065, d * 0.2, ribbon, 0, h + 0.018, 0, { cast: false });
    G.box(g, w * 0.2, 0.065, d + 0.055, ribbon, 0, h + 0.024, 0, { cast: false });
    if (opts.bow !== false) {
      const by = h + 0.15;
      G.torus(g, 0.17, 0.055, ribbon, -0.16, by, 0, { rz: 0.55, rx: 0.15, rseg: 6, tseg: 14 });
      G.torus(g, 0.17, 0.055, ribbon, 0.16, by, 0, { rz: -0.55, rx: 0.15, rseg: 6, tseg: 14 });
      G.sphere(g, 0.085, ribbon, 0, by, 0.01, { wseg: 8, hseg: 6 });
      G.box(g, 0.11, 0.28, 0.045, ribbon, -0.14, h + 0.08, 0.12, { rz: -0.4, cast: false });
      G.box(g, 0.11, 0.28, 0.045, ribbon, 0.14, h + 0.08, 0.12, { rz: 0.4, cast: false });
    }
    g.scale.setScalar(opts.scale || 1);
    return g;
  }

  // -------------------------------------------------------------------------
  // The great Christmas tree in the centre of the plaza
  // -------------------------------------------------------------------------
  function createGiantTree(T, M) {
    const S = M.shared;
    const rng = U.mulberry32(1225);
    const g = new THREE.Group();
    g.name = 'giant-tree';
    // snow ring at the base
    G.sphere(g, 5.9, S.snow, 0, 0.12, 0, { sy: 0.22, sz: 1.05, wseg: 24, hseg: 10, cast: false });
    G.sphere(g, 4.6, S.snowBright, 0.8, 0.22, 0.4, { sy: 0.25, wseg: 18, hseg: 8, cast: false });
    // trunk
    G.cyl(g, 0.95, 1.28, 6.4, 10, S.trunk, 0, 3.2, 0);
    for (let i = 0; i < 3; i++) {
      G.cyl(g, 0.76, 1.12, 0.25, 10, S.woodDark, 0, 2.2 + i * 1.3, 0, { cast: false });
    }
    const tiers = [
      { y: 5.25, h: 5.6, r: 5.35, mat: S.leafDark },
      { y: 7.6, h: 5.2, r: 4.58, mat: S.leafMid },
      { y: 9.85, h: 4.8, r: 3.78, mat: S.leafDark },
      { y: 12.0, h: 4.35, r: 2.98, mat: S.leafMid },
      { y: 14.0, h: 3.85, r: 2.2, mat: S.leafDark },
      { y: 15.7, h: 3.1, r: 1.42, mat: S.leafMid },
    ];
    tiers.forEach((t, i) => {
      G.cone(g, t.r, t.h, 13, t.mat, 0, t.y, 0, { ry: i * 0.37, hseg: 1 });
      const capH = t.h * 0.48;
      const capR = t.r * 0.62;
      const apex = t.y + t.h / 2;
      G.cone(g, capR, capH, 13, S.leafSnow, 0, apex - capH / 2 + 0.05, 0, { ry: i * 0.37 + 0.15, hseg: 1 });
      // little snow drips on the rim
      for (let k = 0; k < 3; k++) {
        const a = rng() * U.TAU;
        G.sphere(g, 0.34 + rng() * 0.25, S.snow, Math.cos(a) * t.r * 0.68, t.y - t.h * 0.12, Math.sin(a) * t.r * 0.68,
          { sy: 0.55, sx: 1.3, sz: 1.0, wseg: 8, hseg: 6, cast: false });
      }
    });
    // star on top
    const star = new THREE.Mesh(G.starGeometry(1.3, 0.57, 0.3), S.star);
    star.position.set(0, 18.25, 0.1);
    star.castShadow = true;
    g.add(star);
    G.torus(g, 0.72, 0.11, S.gold, 0, 18.25, -0.08, { rseg: 8, tseg: 24 });
    const glows = [];
    glows.push({ s: G.glow(g, '#ffd27a', 0, 18.25, 0.25, 9.5, 0.82), base: 9.5, phase: 0 });
    glows.push({ s: G.glow(g, '#ffc36b', 0, 18.25, 0.2, 24, 0.26), base: 24, phase: 1.2 });
    glows.push({ s: G.glow(g, '#ffb96b', 0, 3.1, 0, 19, 0.2), base: 19, phase: 2.4 });
    // ornaments (instanced)
    const ornCount = 64;
    const ornColors = ['#f3c66e', '#df454a', '#f8ecd6', '#72c7ac', '#c6a4ff', '#ef8f70'];
    const ornGeo = new THREE.SphereGeometry(0.24, 10, 8);
    const ornMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.25, emissive: '#33200b', emissiveIntensity: 0.55 });
    const ornaments = new THREE.InstancedMesh(ornGeo, ornMat, ornCount);
    ornaments.castShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < ornCount; i++) {
      const tier = tiers[Math.floor(rng() * tiers.length)];
      const yy = tier.y - tier.h * 0.36 + rng() * tier.h * 0.64;
      const envelope = tier.r * (1 - ((yy - (tier.y - tier.h / 2)) / tier.h));
      const rr = Math.max(0.25, envelope * 0.92 + 0.08);
      const a = rng() * U.TAU;
      dummy.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      const sc = 0.75 + rng() * 0.85;
      dummy.scale.setScalar(sc);
      dummy.rotation.set(rng() * 2, rng() * 2, rng() * 2);
      dummy.updateMatrix();
      ornaments.setMatrixAt(i, dummy.matrix);
      ornaments.setColorAt(i, col.set(ornColors[Math.floor(rng() * ornColors.length)]));
    }
    ornaments.instanceMatrix.needsUpdate = true;
    ornaments.instanceColor.needsUpdate = true;
    g.add(ornaments);
    // spiral fairy lights
    const lightCount = 260;
    const lpos = new Float32Array(lightCount * 3);
    const lcol = new Float32Array(lightCount * 3);
    const lightPalette = ['#ffd982', '#fff2c9', '#ffb46d', '#ff7d7d', '#9ff5d1'];
    for (let i = 0; i < lightCount; i++) {
      const t = i / lightCount;
      const y = 3.7 + t * 13.4;
      // approximate radius of the silhouette at this height
      let env = 5.35 * Math.pow(1 - t * 0.92, 0.82) + 0.32;
      env *= 0.94;
      const a = t * U.TAU * 7.5 + Math.sin(t * 11) * 0.7;
      lpos[i * 3] = Math.cos(a) * env;
      lpos[i * 3 + 1] = y + 0.08 * Math.sin(a * 5);
      lpos[i * 3 + 2] = Math.sin(a) * env;
      const c = new THREE.Color(lightPalette[Math.floor(rng() * lightPalette.length)]);
      const twinkle = 0.65 + rng() * 0.35;
      lcol[i * 3] = c.r * twinkle;
      lcol[i * 3 + 1] = c.g * twinkle;
      lcol[i * 3 + 2] = c.b * twinkle;
    }
    const lgeo = new THREE.BufferGeometry();
    lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    lgeo.setAttribute('color', new THREE.BufferAttribute(lcol, 3));
    const lmat = new THREE.PointsMaterial({
      size: 0.58, map: U.makeSparkTexture(), vertexColors: true, transparent: true,
      opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
    });
    const lights = new THREE.Points(lgeo, lmat);
    lights.renderOrder = 10;
    lights.frustumCulled = false;
    g.add(lights);
    g.userData.fairyLights = lights;
    // presents tucked under the branches
    const giftKeys = ['red', 'green', 'gold', 'cream', 'blue', 'pink', 'purple'];
    const ribbonKeys = ['ribbonGold', 'ribbonCream', 'ribbonRed', 'ribbonGreen'];
    const spots = [
      [-3.4, 2.1, 1.15], [3.2, 2.3, 0.96], [1.7, 3.9, 1.28], [-1.9, 4.1, 1.0],
      [4.6, -1.2, 1.25], [-4.8, -0.8, 1.05], [2.6, -3.8, 1.3], [-2.2, -3.9, 1.0],
      [5.9, 0.6, 0.9], [-5.8, 2.4, 0.88], [0.2, 5.3, 0.92], [-0.9, -5.2, 1.12],
      [3.7, -4.8, 0.82], [-4.1, -3.2, 0.82], [1.2, 1.8, 0.78],
    ];
    spots.forEach(([x, z, sc], i) => {
      const gift = createGiftBox(M, {
        body: giftKeys[i % giftKeys.length],
        ribbon: ribbonKeys[i % ribbonKeys.length],
        w: 1.0 + (i % 3) * 0.1, h: 0.78 + (i % 2) * 0.12, d: 0.94,
        scale: sc,
      });
      gift.position.set(x, 0.14, z);
      gift.rotation.y = (i * 1.13) % U.TAU;
      g.add(gift);
    });
    g.userData.glows = glows;
    return g;
  }

  // -------------------------------------------------------------------------
  // A very dapper snowman (faces local +Z)
  // -------------------------------------------------------------------------
  function createSnowman(M, scale = 1) {
    const S = M.shared;
    const g = new THREE.Group();
    G.sphere(g, 2.15, S.snow, 0, 0.12, 0, { sy: 0.22, wseg: 18, hseg: 8, cast: false });
    G.sphere(g, 1.7, S.snowBright, 0, 1.35, 0, { sy: 0.88, sx: 1.03, wseg: 24, hseg: 16 });
    G.sphere(g, 1.18, S.snowBright, 0, 3.38, 0.04, { sy: 0.95, wseg: 22, hseg: 16 });
    G.sphere(g, 0.87, S.snowBright, 0, 4.98, 0.05, { wseg: 22, hseg: 16 });
    // coal buttons
    [2.55, 3.05, 3.55, 4.35].forEach((y, i) => {
      G.sphere(g, i === 3 ? 0.1 : 0.12, S.coal, 0, y, 1.16 + (i === 3 ? -0.16 : 0), { wseg: 8, hseg: 6 });
    });
    // eyes and a smile
    G.sphere(g, 0.115, S.coal, -0.3, 5.19, 0.82, { wseg: 8, hseg: 6 });
    G.sphere(g, 0.115, S.coal, 0.3, 5.19, 0.82, { wseg: 8, hseg: 6 });
    G.sphere(g, 0.042, S.snowBright, -0.34, 5.24, 0.91, { wseg: 6, hseg: 4, cast: false });
    G.sphere(g, 0.042, S.snowBright, 0.26, 5.24, 0.91, { wseg: 6, hseg: 4, cast: false });
    [-0.35, -0.19, 0, 0.19, 0.35].forEach((x) => {
      G.sphere(g, 0.06, S.coal, x, 4.7 + Math.abs(x) * 0.24, 0.86 - Math.abs(x) * 0.09, { wseg: 6, hseg: 4 });
    });
    // carrot nose
    G.cone(g, 0.15, 0.78, 10, S.carrot, 0, 4.98, 1.13, { rx: Math.PI / 2 });
    // rosy cheeks
    G.sphere(g, 0.17, S.pink, -0.55, 4.93, 0.64, { sy: 0.65, sz: 0.4, wseg: 10, hseg: 6, cast: false });
    G.sphere(g, 0.17, S.pink, 0.55, 4.93, 0.64, { sy: 0.65, sz: 0.4, wseg: 10, hseg: 6, cast: false });
    // scarf
    G.torus(g, 0.91, 0.21, S.red, 0, 4.13, 0.03, { rx: Math.PI / 2, rseg: 10, tseg: 28 });
    G.box(g, 0.42, 1.28, 0.16, S.red, 0.62, 3.48, 0.82, { rz: -0.16, rx: -0.08 });
    G.box(g, 0.38, 0.18, 0.17, S.cream, 0.54, 2.88, 0.9, { rz: -0.16, cast: false });
    for (let i = 0; i < 3; i++) G.box(g, 0.09, 0.26, 0.12, S.cream, 0.42 + i * 0.12, 2.77, 0.91, { rz: -0.16, cast: false });
    // twig arms
    G.cyl(g, 0.055, 0.085, 2.45, 6, S.wood, -2.14, 3.62, 0.05, { rz: -1.02, rx: 0.08 });
    G.cyl(g, 0.055, 0.085, 2.45, 6, S.wood, 2.12, 3.64, 0.05, { rz: 1.02, rx: 0.08 });
    G.cyl(g, 0.035, 0.06, 0.9, 5, S.wood, 2.98, 4.36, 0.1, { rz: 0.35, rx: 0.2 });
    G.cyl(g, 0.035, 0.06, 0.75, 5, S.wood, -3.0, 4.32, 0.08, { rz: -0.35, rx: 0.1 });
    // little cardinal friend on the left twig
    G.sphere(g, 0.23, S.red, -2.72, 4.36, 0.1, { sy: 0.9, sz: 1.1, wseg: 10, hseg: 8 });
    G.sphere(g, 0.16, S.red, -2.68, 4.61, 0.17, { wseg: 10, hseg: 8 });
    G.cone(g, 0.075, 0.22, 6, S.gold, -2.52, 4.59, 0.17, { rz: -Math.PI / 2 });
    G.box(g, 0.11, 0.42, 0.2, S.redDeep, -2.94, 4.33, 0.05, { rz: 0.62 });
    // top hat
    G.cyl(g, 0.62, 0.66, 0.14, 20, S.coal, 0, 5.64, 0.04);
    G.cyl(g, 0.46, 0.52, 0.82, 18, S.coal, 0, 6.04, 0.04);
    G.cyl(g, 0.525, 0.53, 0.16, 18, S.red, 0, 5.79, 0.04, { cast: false });
    G.sphere(g, 0.16, S.snowBright, 0.4, 6.46, 0.28, { sy: 0.55, wseg: 10, hseg: 6, cast: false });
    g.scale.setScalar(scale);
    return g;
  }

  // -------------------------------------------------------------------------
  // Welcome arch (face local +Z towards the arriving player)
  // -------------------------------------------------------------------------
  function createArch(T, M) {
    const S = M.shared;
    const g = new THREE.Group();
    g.name = 'welcome-arch';
    const postMat = S.woodLight;
    for (const side of [-1, 1]) {
      const x = side * 6.6;
      G.box(g, 1.05, 0.8, 1.05, S.stone, x, 0.4, 0);
      G.box(g, 0.58, 8.5, 0.58, postMat, x, 4.65, 0);
      G.box(g, 0.74, 0.22, 0.74, S.woodDark, x, 1.0, 0);
      G.box(g, 0.7, 0.24, 0.7, S.gold, x, 8.25, 0);
      G.box(g, 0.72, 0.3, 0.72, S.snow, x, 8.94, 0, { cast: false });
      G.sphere(g, 0.42, S.snow, x, 9.13, 0, { sy: 0.45, wseg: 10, hseg: 6, cast: false });
      // brace
      G.box(g, 0.24, 2.1, 0.24, S.woodDark, x - side * 0.85, 7.5, 0, { rz: side * 0.72 });
      G.sphere(g, 0.64, S.snow, x + side * 0.5, 0.22, 0.4, { sy: 0.36, wseg: 12, hseg: 6, cast: false });
      // hanging lantern on each post
      G.box(g, 0.44, 0.62, 0.44, S.darkMetal, x, 3.4, 0.38);
      G.box(g, 0.27, 0.39, 0.28, S.warmPane, x, 3.4, 0.55, { cast: false });
      G.cone(g, 0.36, 0.28, 4, S.darkMetal, x, 3.83, 0.38, { ry: Math.PI / 4 });
      G.glow(g, '#ffc778', x, 3.42, 0.75, 4.6, 0.62);
    }
    // beam + sign
    G.box(g, 14.3, 0.56, 0.72, postMat, 0, 8.6, 0);
    G.box(g, 14.4, 0.24, 0.84, S.snow, 0, 9.02, 0, { cast: false });
    G.box(g, 11.9, 2.95, 0.34, S.woodDark, 0, 7.25, 0.12);
    G.box(g, 12.15, 0.3, 0.42, S.gold, 0, 5.75, 0.12);
    G.box(g, 12.15, 0.3, 0.42, S.gold, 0, 8.78, 0.12);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.7), new THREE.MeshBasicMaterial({ map: T.archSign, toneMapped: false }));
    sign.position.set(0, 7.25, 0.31);
    sign.castShadow = false;
    sign.receiveShadow = false;
    g.add(sign);
    // garland + fairy bulbs below the sign
    const bulbGold = new THREE.MeshBasicMaterial({ color: '#ffd587', toneMapped: false });
    const bulbRed = new THREE.MeshBasicMaterial({ color: '#ff7b76', toneMapped: false });
    const bulbGreen = new THREE.MeshBasicMaterial({ color: '#9bf0c5', toneMapped: false });
    for (let i = 0; i < 19; i++) {
      const t = i / 18;
      const x = U.lerp(-5.8, 5.8, t);
      const sag = Math.sin(t * Math.PI) * 0.62;
      const y = 5.42 - sag;
      const mat = i % 3 === 0 ? bulbRed : i % 3 === 1 ? bulbGold : bulbGreen;
      G.sphere(g, i % 2 ? 0.105 : 0.13, mat, x, y, 0.45, { wseg: 8, hseg: 6, cast: false });
      if (i % 2 === 0) G.sphere(g, 0.28, S.leafDark, x - 0.18, y + 0.16 - sag * 0.15, 0.32, { sy: 0.7, wseg: 7, hseg: 5, cast: false });
    }
    G.glow(g, '#ffc778', -3.9, 4.9, 0.75, 7.5, 0.36);
    G.glow(g, '#ffc778', 3.9, 4.9, 0.75, 7.5, 0.36);
    // star topper above the sign
    const star = new THREE.Mesh(G.starGeometry(0.68, 0.3, 0.18), S.star);
    star.position.set(0, 9.65, 0.34);
    g.add(star);
    G.glow(g, '#ffd47d', 0, 9.65, 0.4, 8.5, 0.7);
    // snow lumps on the crossbeam
    for (let i = 0; i < 7; i++) {
      G.sphere(g, 0.34 + (i % 3) * 0.08, S.snow, -5.6 + i * 1.85, 9.06 + (i % 2) * 0.1, 0.04 + (i % 2) * 0.12,
        { sy: 0.5, wseg: 9, hseg: 5, cast: false });
    }
    // icicles under the beam
    for (let i = 0; i < 12; i++) {
      const h = 0.45 + ((i * 7) % 5) * 0.12;
      G.cone(g, 0.075, h, 6, S.ice, -6.25 + i * 1.12, 8.2 - h / 2, 0.38, { rz: Math.PI, cast: false });
    }
    return g;
  }

  // -------------------------------------------------------------------------
  // Warm street lantern
  // -------------------------------------------------------------------------
  function createLamp(M) {
    const S = M.shared;
    const g = new THREE.Group();
    G.cyl(g, 0.26, 0.34, 0.35, 8, S.darkMetal, 0, 0.17, 0);
    G.cyl(g, 0.095, 0.13, 4.2, 8, S.darkMetal, 0, 2.25, 0);
    G.cyl(g, 0.17, 0.12, 0.2, 8, S.gold, 0, 4.35, 0);
    G.box(g, 0.5, 0.12, 0.5, S.darkMetal, 0, 4.4, 0);
    G.box(g, 0.42, 0.6, 0.42, S.darkMetal, 0, 4.84, 0);
    G.box(g, 0.29, 0.43, 0.29, S.warmPane, 0, 4.84, 0.1, { cast: false });
    G.cone(g, 0.43, 0.34, 4, S.darkMetal, 0, 5.28, 0, { ry: Math.PI / 4 });
    G.cone(g, 0.32, 0.22, 4, S.snow, 0, 5.45, 0, { ry: Math.PI / 4, cast: false });
    G.sphere(g, 0.12, S.gold, 0, 5.58, 0);
    const glow = G.glow(g, '#ffc97b', 0, 4.86, 0, 5.4, 0.55);
    g.userData.glow = glow;
    return g;
  }

  // -------------------------------------------------------------------------
  // Little cocoa stand on the plaza
  // -------------------------------------------------------------------------
  function createCocoaStall(T, M) {
    const S = M.shared;
    const g = new THREE.Group();
    g.name = 'cocoa-stall';
    G.sphere(g, 2.9, S.snow, 0, 0.08, 0.1, { sy: 0.16, sz: 1.2, wseg: 18, hseg: 8, cast: false });
    // posts
    for (const x of [-1.72, 1.72]) {
      for (const z of [-0.85, 0.9]) {
        G.box(g, 0.18, 3.35, 0.18, S.wood, x, 1.72, z);
        G.box(g, 0.28, 0.14, 0.28, S.gold, x, 3.2, z);
      }
    }
    // counter + back wall
    G.box(g, 3.45, 1.12, 0.82, S.woodLight, 0, 0.74, 0.64);
    G.box(g, 3.7, 0.18, 1.04, S.woodWarm, 0, 1.37, 0.67);
    G.box(g, 3.48, 0.32, 0.24, S.woodDark, 0, 0.53, 1.02);
    G.box(g, 3.35, 2.25, 0.26, S.wood, 0, 2.1, -0.88);
    G.box(g, 3.5, 0.2, 0.34, S.woodDark, 0, 3.25, -0.88);
    // shelves with jars and mugs
    G.box(g, 2.9, 0.12, 0.4, S.woodLight, 0, 2.35, -0.68);
    G.box(g, 2.9, 0.12, 0.4, S.woodLight, 0, 1.78, -0.68);
    const jarColors = [S.red, S.mint, S.orange, S.cream, S.gold];
    for (let i = 0; i < 5; i++) {
      G.cyl(g, 0.16, 0.19, 0.38 + (i % 2) * 0.12, 10, jarColors[i], -1.1 + i * 0.55, 2.62 + (i % 2) * 0.05, -0.62);
      G.cyl(g, 0.18, 0.18, 0.09, 10, S.woodDark, -1.1 + i * 0.55, 2.86 + (i % 2) * 0.05, -0.62, { cast: false });
    }
    // mugs on the counter
    for (let i = 0; i < 5; i++) {
      const x = -1.3 + i * 0.62;
      const mat = i % 2 ? S.cream : S.red;
      G.cyl(g, 0.15, 0.13, 0.26, 12, mat, x, 1.61, 0.58 + (i % 2) * 0.15);
      G.cyl(g, 0.13, 0.13, 0.04, 12, S.woodDark, x, 1.745, 0.58 + (i % 2) * 0.15, { cast: false });
      G.torus(g, 0.1, 0.035, mat, x + 0.16, 1.6, 0.58 + (i % 2) * 0.15, { rz: 0, rseg: 6, tseg: 12, arc: Math.PI * 1.3, ry: Math.PI / 2 });
      G.cyl(g, 0.035, 0.035, 0.36, 5, S.woodLight, x, 1.68, 0.7, { rx: 0.4, cast: false });
    }
    // striped awning
    const awn = new THREE.Group();
    const stripeA = S.red;
    const stripeB = S.cream;
    for (let i = 0; i < 9; i++) {
      G.box(awn, 0.48, 0.1, 2.35, i % 2 ? stripeB : stripeA, -1.92 + i * 0.48, 0, 0, { cast: true });
    }
    for (let i = 0; i < 9; i++) {
      G.sphere(awn, 0.24, i % 2 ? stripeB : stripeA, -1.92 + i * 0.48, -0.13, 1.1, { sy: 0.52, sz: 0.7, wseg: 8, hseg: 5, cast: false });
    }
    G.box(awn, 4.4, 0.12, 0.14, S.woodDark, 0, 0.08, 0, { cast: false });
    awn.position.set(0, 3.82, 0.26);
    awn.rotation.x = 0.38;
    g.add(awn);
    // snow swags on awning
    for (let i = 0; i < 4; i++) {
      G.sphere(g, 0.42, S.snow, -1.45 + i * 0.96, 4.17 + i * 0.0, 0.0 + i * 0.18, { sx: 1.25, sy: 0.42, sz: 0.9, wseg: 10, hseg: 6, cast: false });
    }
    // painted sign
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.1), new THREE.MeshBasicMaterial({ map: T.cocoaSign, toneMapped: false }));
    sign.position.set(0, 3.13, 1.02);
    sign.rotation.x = -0.06;
    g.add(sign);
    G.box(g, 3.05, 1.24, 0.12, S.woodDark, 0, 3.13, 0.93);
    // little hanging lanterns
    for (const x of [-2.0, 2.0]) {
      G.box(g, 0.38, 0.54, 0.38, S.darkMetal, x, 3.0, 0.62);
      G.box(g, 0.24, 0.34, 0.24, S.warmPane, x, 3.0, 0.76, { cast: false });
      G.cone(g, 0.3, 0.24, 4, S.darkMetal, x, 3.38, 0.62, { ry: Math.PI / 4 });
      G.glow(g, '#ffc97b', x, 3.0, 0.9, 4.6, 0.65);
    }
    // crates by the side
    G.box(g, 0.9, 0.75, 0.9, S.woodLight, 2.45, 0.38, 0.45, { ry: 0.2 });
    G.box(g, 0.93, 0.1, 0.93, S.woodDark, 2.45, 0.75, 0.47, { ry: 0.2, cast: false });
    G.box(g, 0.62, 0.55, 0.62, S.woodWarm, 2.52, 1.06, 0.48, { ry: -0.3 });
    const mugGift = createGiftBox(M, { body: 'red', ribbon: 'ribbonCream', scale: 0.55 });
    mugGift.position.set(2.45, 0.77, 0.47);
    mugGift.rotation.y = 0.25;
    g.add(mugGift);
    G.sphere(g, 1.4, S.snow, 2.55, 0.12, 0.5, { sy: 0.28, wseg: 12, hseg: 6, cast: false });
    return g;
  }

  // -------------------------------------------------------------------------
  // Low-poly distant mountains
  // -------------------------------------------------------------------------
  function makeMountainGeometry(radius, height, seed) {
    const geo = new THREE.ConeGeometry(radius, height, 10, 5, false);
    const rng = U.mulberry32(seed);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (y + height / 2) / height;
      if (t < 0.98) {
        const bump = 0.86 + rng() * 0.32;
        const ridge = 1 + 0.13 * Math.sin(t * 8 + seed);
        pos.setX(i, pos.getX(i) * bump * ridge);
        pos.setZ(i, pos.getZ(i) * bump * ridge);
        pos.setY(i, y + (rng() - 0.5) * height * 0.09 * (1 - t));
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createMountain(radius, height, seed, rockMat, snowMat) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(makeMountainGeometry(radius, height, seed), rockMat);
    base.position.y = height / 2;
    base.receiveShadow = false;
    base.castShadow = false;
    g.add(base);
    const capR = radius * 0.47;
    const capH = height * 0.4;
    const cap = new THREE.Mesh(makeMountainGeometry(capR, capH, seed + 31), snowMat);
    cap.position.y = height - capH / 2 + 0.6;
    cap.receiveShadow = false;
    cap.castShadow = false;
    g.add(cap);
    return g;
  }

  // A small, cosy bench near the tree
  function createBench(M) {
    const S = M.shared;
    const g = new THREE.Group();
    for (const x of [-0.95, 0.95]) {
      G.box(g, 0.18, 0.72, 0.64, S.darkMetal, x, 0.36, 0);
      G.box(g, 0.16, 1.42, 0.14, S.darkMetal, x, 1.02, -0.28);
    }
    for (let i = 0; i < 3; i++) G.box(g, 2.4, 0.13, 0.19, S.woodLight, 0, 0.79, -0.18 + i * 0.23);
    for (let i = 0; i < 3; i++) G.box(g, 2.4, 0.16, 0.12, S.woodWarm, 0, 1.05 + i * 0.22, -0.31);
    G.sphere(g, 1.5, S.snow, 0, 0.06, 0.2, { sy: 0.16, wseg: 12, hseg: 6, cast: false });
    return g;
  }

  SB.Props = {
    createGiftBox, createGiantTree, createSnowman, createArch, createLamp, createCocoaStall,
    createMountain, makeMountainGeometry, createBench,
  };
})();
