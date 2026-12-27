/* Santa Bomber — the eight wish-list houses and the little cottages around them. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;
  const G = SB.G;
  const DATA = SB.DATA;

  function createHouse(opts) {
    const { style, target = false, T, M, seed = 1 } = opts;
    const cfg = SB.STYLE_CFG[style];
    const mats = M.styles[style];
    const S = M.shared;
    const rng = U.mulberry32(seed * 977 + 13);
    const k = target ? 1 : opts.scale || 0.78;
    const w = cfg.w * k;
    const d = cfg.d * k;
    const baseH = 0.82 * k;
    const wallH = 5.35 * k;
    const roofH = 3.35 * k;
    const ox = 0.82 * k;
    const oz = 0.82 * k;
    const wallTop = baseH + wallH;
    const ridgeY = wallTop + roofH;
    const eaveY = wallTop - 0.28 * k;
    const run = d / 2 + oz;
    const drop = ridgeY - eaveY;
    const rAng = Math.atan2(drop, run);
    const slopeLen = Math.hypot(run, drop);
    const midY = (ridgeY + eaveY) / 2;
    const frontZ = d / 2;
    const frontX = w * 0.29;
    const yWin = baseH + wallH * 0.6;
    const doorH = 2.85 * k;
    const doorW = 1.62 * k;
    const doorBase = baseH + 0.12 * k;
    const doorY = doorBase + doorH / 2;
    const g = new THREE.Group();
    g.name = `house-${style}-${target ? 'target' : 'ambient'}`;

    const bx = (ww, hh, dd, mat, x, y, z, o = {}) => G.box(g, ww, hh, dd, mat, x, y, z, o);
    const cy = (rt, rb, hh, seg, mat, x, y, z, o = {}) => G.cyl(g, rt, rb, hh, seg, mat, x, y, z, o);
    const sp = (r, mat, x, y, z, o = {}) => G.sphere(g, r, mat, x, y, z, o);

    function snowBlob(x, z, sx, sy, sz, y = 0.06 * k, mat = S.snow) {
      G.sphere(g, 1, mat, x, y, z, { sx, sy, sz, wseg: 10, hseg: 6, cast: false });
    }

    // --- foundation + timber body ------------------------------------------------
    bx(w + 0.62 * k, baseH, d + 0.62 * k, S.stone, 0, baseH / 2, 0);
    bx(w, wallH, d, mats.siding, 0, baseH + wallH / 2, 0);
    // corner posts & beams
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        bx(0.28 * k, wallH, 0.28 * k, mats.trim, sx * (w / 2 - 0.02), baseH + wallH / 2, sz * (d / 2 - 0.02));
      }
    }
    for (const sz of [-1, 1]) {
      bx(w + 0.16 * k, 0.24 * k, 0.22 * k, mats.trim, 0, baseH + 0.12 * k, sz * (d / 2 + 0.01));
      bx(w + 0.16 * k, 0.2 * k, 0.2 * k, mats.trim, 0, wallTop - 0.12 * k, sz * (d / 2 + 0.01));
    }
    for (const sx of [-1, 1]) {
      bx(0.2 * k, 0.2 * k, d + 0.12 * k, mats.trim, sx * (w / 2 + 0.01), baseH + 0.12 * k, 0);
      bx(0.2 * k, 0.18 * k, d + 0.12 * k, mats.trim, sx * (w / 2 + 0.01), wallTop - 0.12 * k, 0);
    }

    // --- windows -----------------------------------------------------------------
    function windowFront(x, shutters) {
      const ww = 1.62 * k;
      const hh = 1.92 * k;
      const z = frontZ;
      bx(ww + 0.38 * k, hh + 0.38 * k, 0.18 * k, mats.trim, x, yWin, z + 0.07 * k);
      bx(ww, hh, 0.1 * k, S.window, x, yWin, z + 0.16 * k, { cast: false });
      bx(0.075 * k, hh, 0.07 * k, mats.trim, x, yWin, z + 0.23 * k, { cast: false });
      bx(ww, 0.075 * k, 0.07 * k, mats.trim, x, yWin, z + 0.23 * k, { cast: false });
      bx(ww + 0.52 * k, 0.16 * k, 0.38 * k, mats.trim, x, yWin - hh / 2 - 0.18 * k, z + 0.15 * k);
      snowBlob(x, z + 0.25 * k, ww * 0.48, 0.1 * k, 0.24 * k, yWin - hh / 2 - 0.06 * k, S.snow);
      if (shutters) {
        for (const sd of [-1, 1]) {
          const sx = x + sd * (ww / 2 + 0.37 * k);
          bx(0.36 * k, hh + 0.18 * k, 0.13 * k, mats.accent, sx, yWin, z + 0.14 * k);
          for (let j = 0; j < 3; j++) {
            bx(0.25 * k, 0.05 * k, 0.05 * k, mats.door, sx, yWin + (j - 1) * 0.46 * k, z + 0.22 * k, { cast: false });
          }
          G.sphere(g, 0.09 * k, S.gold, sx, yWin + hh / 2 - 0.1 * k, z + 0.25 * k, { wseg: 8, hseg: 6, cast: false });
        }
      }
      G.glow(g, '#ffc16d', x, yWin, z + 0.75 * k, 4.2 * k, target ? 0.27 : 0.15);
    }

    function windowSide(side, zPos) {
      const ww = 1.42 * k;
      const hh = 1.82 * k;
      const xFace = side * (w / 2);
      bx(0.17 * k, hh + 0.36 * k, ww + 0.36 * k, mats.trim, xFace + side * 0.06 * k, yWin, zPos);
      bx(0.1 * k, hh, ww, S.window, xFace + side * 0.15 * k, yWin, zPos, { cast: false });
      bx(0.07 * k, hh, 0.07 * k, mats.trim, xFace + side * 0.22 * k, yWin, zPos, { cast: false });
      bx(0.07 * k, 0.07 * k, ww, mats.trim, xFace + side * 0.22 * k, yWin, zPos, { cast: false });
      bx(0.36 * k, 0.16 * k, ww + 0.5 * k, mats.trim, xFace + side * 0.16 * k, yWin - hh / 2 - 0.18 * k, zPos);
      snowBlob(xFace + side * 0.2 * k, zPos, 0.22 * k, 0.1 * k, ww * 0.46, yWin - hh / 2 - 0.06 * k, S.snow);
      G.glow(g, '#ffc16d', xFace + side * 0.5 * k, yWin, zPos, 3.6 * k, target ? 0.2 : 0.13);
    }

    for (const sd of [-1, 1]) {
      windowFront(sd * frontX, cfg.shutters && (target || rng() > 0.55));
      const zPositions = target ? [-d * 0.19, d * 0.19] : [rng() > 0.5 ? 0 : -d * 0.13];
      for (const zp of zPositions) windowSide(sd, zp);
    }

    // --- front door, wreath and lanterns -----------------------------------------
    bx(doorW + 0.52 * k, doorH + 0.32 * k, 0.18 * k, mats.trim, 0, doorY + 0.04 * k, frontZ + 0.07 * k);
    bx(doorW, doorH, 0.14 * k, mats.door, 0, doorY, frontZ + 0.17 * k);
    // recessed door panels + little brass knocker
    for (const py of [0.32, -0.36]) {
      bx(doorW * 0.62, doorH * 0.28, 0.055 * k, mats.doorPanel, 0, doorY + py * doorH, frontZ + 0.255 * k, { cast: false });
      bx(doorW * 0.5, 0.045 * k, 0.065 * k, S.woodDark, 0, doorY + py * doorH, frontZ + 0.285 * k, { cast: false });
    }
    G.sphere(g, 0.09 * k, S.gold, doorW * 0.34, doorY - 0.05 * k, frontZ + 0.28 * k, { wseg: 10, hseg: 8 });
    bx(0.26 * k, 0.2 * k, 0.12 * k, S.stone, 0, 0.03 * k, frontZ + 0.47 * k, { cast: false });

    // wreath
    const wY = doorY + doorH * 0.3;
    G.torus(g, 0.43 * k, 0.115 * k, S.leafMid, 0, wY, frontZ + 0.31 * k, { rseg: 8, tseg: 26 });
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      G.sphere(g, 0.095 * k, i % 2 ? S.red : S.gold, Math.cos(a) * 0.43 * k, wY + Math.sin(a) * 0.43 * k, frontZ + 0.4 * k, { wseg: 8, hseg: 6, cast: false });
      G.sphere(g, 0.13 * k, S.leafDark, Math.cos(a + 0.5) * 0.47 * k, wY + Math.sin(a + 0.5) * 0.47 * k, frontZ + 0.34 * k, { sy: 0.55, sz: 0.55, wseg: 6, hseg: 4, cast: false });
    }
    // bow
    G.sphere(g, 0.17 * k, S.accent, -0.17 * k, wY + 0.4 * k, frontZ + 0.45 * k, { sx: 1.3, sy: 0.8, sz: 0.65, wseg: 8, hseg: 6, cast: false });
    G.sphere(g, 0.17 * k, S.accent, 0.17 * k, wY + 0.4 * k, frontZ + 0.45 * k, { sx: 1.3, sy: 0.8, sz: 0.65, wseg: 8, hseg: 6, cast: false });
    bx(0.13 * k, 0.36 * k, 0.05 * k, S.accent, -0.12 * k, wY + 0.17 * k, frontZ + 0.46 * k, { rz: 0.3, cast: false });
    bx(0.13 * k, 0.36 * k, 0.05 * k, S.accent, 0.12 * k, wY + 0.17 * k, frontZ + 0.46 * k, { rz: -0.3, cast: false });

    // two warm lanterns either side of the door
    for (const sd of [-1, 1]) {
      const lx = sd * (doorW / 2 + 0.92 * k);
      const ly = baseH + 2.68 * k;
      bx(0.12 * k, 0.18 * k, 0.12 * k, S.darkMetal, lx, ly + 0.32 * k, frontZ + 0.17 * k, { cast: false });
      bx(0.25 * k, 0.4 * k, 0.24 * k, S.darkMetal, lx, ly, frontZ + 0.3 * k);
      bx(0.16 * k, 0.27 * k, 0.15 * k, S.warmPane, lx, ly, frontZ + 0.43 * k, { cast: false });
      G.cone(g, 0.22 * k, 0.16 * k, 4, S.darkMetal, lx, ly + 0.27 * k, frontZ + 0.3 * k, { ry: Math.PI / 4 });
      G.glow(g, '#ffc576', lx, ly, frontZ + 0.7 * k, 3.4 * k, 0.54);
    }

    // --- porch for the wish-list houses ------------------------------------------
    if (target) {
      // wide stone porch deck and two snowy steps
      bx(4.0 * k, 0.3 * k, 2.25 * k, S.stone, 0, baseH - 0.15 * k, frontZ + 0.92 * k);
      bx(3.3 * k, 0.25 * k, 0.8 * k, S.stone, 0, baseH - 0.42 * k, frontZ + 2.32 * k);
      bx(4.12 * k, 0.1 * k, 0.26 * k, S.snow, 0, baseH + 0.02 * k, frontZ + 2.02 * k, { cast: false });
      G.sphere(g, 1.5, S.snow, 0, 0.05 * k, frontZ + 2.45 * k, { sx: 1.45, sy: 0.18, sz: 0.7, wseg: 16, hseg: 6, cast: false });
      for (const sd of [-1, 1]) {
        const px = sd * 1.76 * k;
        bx(0.2 * k, 3.75 * k, 0.2 * k, mats.trim, px, 2.14 * k, frontZ + 1.28 * k);
        bx(0.3 * k, 0.16 * k, 0.3 * k, mats.trim, px, 0.75 * k, frontZ + 1.28 * k);
        bx(0.26 * k, 0.16 * k, 0.7 * k, mats.trim, px, 3.85 * k, frontZ + 1.03 * k, { cast: false });
        // tiny hanging lantern under the porch eave
        bx(0.37 * k, 0.5 * k, 0.36 * k, S.darkMetal, sd * 1.28 * k, 3.42 * k, frontZ + 1.15 * k);
        bx(0.23 * k, 0.31 * k, 0.22 * k, S.warmPane, sd * 1.28 * k, 3.4 * k, frontZ + 1.3 * k, { cast: false });
        G.cone(g, 0.32 * k, 0.2 * k, 4, S.darkMetal, sd * 1.28 * k, 3.79 * k, frontZ + 1.15 * k, { ry: Math.PI / 4 });
        G.glow(g, '#ffc576', sd * 1.28 * k, 3.4 * k, frontZ + 1.5 * k, 3.3 * k, 0.58);
      }
      // porch roof with thick snow
      bx(4.55 * k, 0.2 * k, 2.35 * k, mats.roof, 0, 4.2 * k, frontZ + 0.62 * k, { rx: 0.17 });
      bx(4.34 * k, 0.16 * k, 2.14 * k, S.snow, 0, 4.35 * k, frontZ + 0.66 * k, { rx: 0.17 });
      bx(4.65 * k, 0.17 * k, 0.18 * k, mats.trim, 0, 4.08 * k, frontZ + 1.77 * k);
      for (let i = 0; i < 6; i++) {
        const h = 0.28 + ((i * 5) % 4) * 0.1;
        G.cone(g, 0.07 * k, h, 6, S.ice, -1.85 * k + i * 0.74 * k, 3.93 * k - h / 2, frontZ + 1.8 * k, { rz: Math.PI, cast: false });
      }
    } else {
      bx(2.35 * k, 0.26 * k, 1.0 * k, S.stone, 0, baseH - 0.34 * k, frontZ + 0.54 * k);
      bx(2.9 * k, 0.13 * k, 0.32 * k, S.snow, 0, baseH - 0.19 * k, frontZ + 0.75 * k, { cast: false });
    }

    // --- gabled roof -------------------------------------------------------------
    for (const sd of [-1, 1]) {
      bx(w + 2 * ox, 0.28 * k, slopeLen, mats.roof, 0, midY, sd * run / 2, { rx: sd * rAng });
      const nOff = 0.25 * k;
      bx(w + 2 * ox - 0.2 * k, 0.17 * k, slopeLen * 0.94, S.snow, 0, midY + Math.cos(rAng) * nOff, sd * (run / 2 + Math.sin(rAng) * nOff), { rx: sd * rAng });
      // fascia under the eave
      bx(w + 2 * ox + 0.08 * k, 0.17 * k, 0.2 * k, mats.trim, 0, eaveY + 0.13 * k, sd * (run - 0.04 * k));
      // snow lip
      bx(w + 2 * ox - 0.12 * k, 0.13 * k, 0.25 * k, S.snowBright, 0, eaveY + 0.32 * k, sd * (run + 0.02 * k), { cast: false });
    }
    // ridge roll
    cy(0.32 * k, 0.32 * k, w + 2 * ox + 0.12 * k, 10, S.snow, 0, ridgeY + 0.27 * k, 0, { rz: Math.PI / 2 });
    G.sphere(g, 0.39 * k, S.snow, -(w / 2 + ox + 0.05 * k), ridgeY + 0.26 * k, 0, { sy: 0.8, wseg: 10, hseg: 6, cast: false });
    G.sphere(g, 0.39 * k, S.snow, w / 2 + ox + 0.05 * k, ridgeY + 0.26 * k, 0, { sy: 0.8, wseg: 10, hseg: 6, cast: false });
    // icicles along the front eave
    for (let i = 0; i < 10; i++) {
      const h = (0.36 + ((i * 7) % 5) * 0.13) * k;
      G.cone(g, 0.085 * k, h, 6, S.ice, -w * 0.43 + i * (w * 0.86 / 9), eaveY - 0.14 * k - h / 2, run + 0.09 * k, { rz: Math.PI, cast: false });
    }
    // gable ends
    for (const sd of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(-d / 2, 0);
      shape.lineTo(d / 2, 0);
      shape.lineTo(0, roofH);
      shape.closePath();
      const gm = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.gable);
      gm.rotation.y = sd * Math.PI / 2;
      gm.position.set(sd * (w / 2 + 0.025 * k), wallTop, 0);
      gm.castShadow = true;
      gm.receiveShadow = true;
      g.add(gm);
      // round attic vent
      G.cyl(g, 0.3 * k, 0.3 * k, 0.12 * k, 16, S.woodDark, sd * (w / 2 + 0.08 * k), wallTop + roofH * 0.4, 0, { rz: Math.PI / 2, cast: false });
      G.torus(g, 0.35 * k, 0.07 * k, mats.trim, sd * (w / 2 + 0.12 * k), wallTop + roofH * 0.4, 0, { ry: Math.PI / 2, rseg: 7, tseg: 22 });
    }

    // --- roof dormer (most wish-list houses) -------------------------------------
    if (cfg.dormer) {
      const dx = -2.34 * k;
      const dw = 2.12 * k;
      const dd = 1.7 * k;
      const dh = 1.72 * k;
      const dz = d * 0.2;
      const dy = wallTop + roofH * 0.24;
      bx(dw, dh, dd, mats.siding, dx, dy + dh / 2, dz);
      for (const sx of [-1, 1]) {
        bx(0.15 * k, dh, 0.16 * k, mats.trim, dx + sx * (dw / 2 - 0.03), dy + dh / 2, dz + dd / 2 - 0.08);
      }
      bx(dw + 0.3 * k, 0.16 * k, 0.2 * k, mats.trim, dx, dy + 0.1 * k, dz + dd / 2);
      // little window
      bx(dw * 0.7 + 0.24 * k, dh * 0.62 + 0.24 * k, 0.15 * k, mats.trim, dx, dy + dh * 0.56, dz + dd / 2 + 0.07 * k);
      bx(dw * 0.7, dh * 0.62, 0.09 * k, S.window, dx, dy + dh * 0.56, dz + dd / 2 + 0.15 * k, { cast: false });
      bx(0.065 * k, dh * 0.62, 0.055 * k, mats.trim, dx, dy + dh * 0.56, dz + dd / 2 + 0.21 * k, { cast: false });
      bx(dw * 0.7, 0.065 * k, 0.055 * k, mats.trim, dx, dy + dh * 0.56, dz + dd / 2 + 0.21 * k, { cast: false });
      G.glow(g, '#ffc16d', dx, dy + dh * 0.56, dz + dd / 2 + 0.6 * k, 3.6 * k, target ? 0.28 : 0.15);
      const gsh = new THREE.Shape();
      gsh.moveTo(-dw / 2, 0); gsh.lineTo(dw / 2, 0); gsh.lineTo(0, 0.68 * k); gsh.closePath();
      const gfront = new THREE.Mesh(new THREE.ShapeGeometry(gsh), mats.gable);
      gfront.position.set(dx, dy + dh, dz + dd / 2 + 0.01);
      gfront.castShadow = true;
      gfront.receiveShadow = true;
      g.add(gfront);
      const mrun = dd / 2 + 0.34 * k;
      const mrise = 0.68 * k;
      const mang = Math.atan2(mrise, mrun);
      const mlen = Math.hypot(mrun, mrise);
      for (const sd of [-1, 1]) {
        bx(dw + 0.44 * k, 0.17 * k, mlen, mats.roof, dx, dy + dh + mrise / 2, dz + sd * mrun / 2, { rx: sd * mang });
        bx(dw + 0.34 * k, 0.12 * k, mlen * 0.9, S.snow, dx, dy + dh + mrise / 2 + 0.13 * k, dz + sd * (mrun / 2 + 0.03 * k), { rx: sd * mang, cast: false });
      }
      cy(0.18 * k, 0.18 * k, dw + 0.52 * k, 8, S.snow, dx, dy + dh + mrise + 0.26 * k, dz, { rz: Math.PI / 2, cast: false });
    }

    // --- clocktower post office --------------------------------------------------
    if (cfg.tower) {
      const tx = -2.45 * k;
      const tz = 0.55 * k;
      const tw = 2.5 * k;
      const td = 2.3 * k;
      const th = 3.8 * k;
      const ty0 = wallTop + roofH * 0.18;
      bx(tw, th, td, mats.siding, tx, ty0 + th / 2, tz);
      for (const sx of [-1, 1]) bx(0.19 * k, th, 0.19 * k, mats.trim, tx + sx * (tw / 2 - 0.02), ty0 + th / 2, tz + td / 2 - 0.02);
      bx(tw + 0.2 * k, 0.22 * k, td + 0.2 * k, mats.trim, tx, ty0 + th - 0.16 * k, tz);
      bx(tw + 0.5 * k, 0.18 * k, td + 0.5 * k, mats.trim, tx, ty0 + th + 0.02 * k, tz);
      // clock face
      const clockY = ty0 + th * 0.63;
      const clockMat = new THREE.MeshBasicMaterial({ map: T.clock, toneMapped: false });
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.92 * k, 40), clockMat);
      face.position.set(tx, clockY, tz + td / 2 + 0.14 * k);
      g.add(face);
      G.torus(g, 0.98 * k, 0.115 * k, S.gold, tx, clockY, tz + td / 2 + 0.18 * k, { rseg: 10, tseg: 36 });
      G.glow(g, '#ffd48a', tx, clockY, tz + td / 2 + 0.7 * k, 6.4 * k, 0.36);
      // narrow side windows
      for (const sx of [-1, 1]) {
        bx(0.09 * k, 0.8 * k, 0.46 * k, S.windowSoft, tx + sx * (tw / 2 + 0.05 * k), ty0 + 1.45 * k, tz, { cast: false });
        bx(0.14 * k, 0.96 * k, 0.62 * k, mats.trim, tx + sx * (tw / 2 + 0.01 * k), ty0 + 1.45 * k, tz, { cast: false });
      }
      // pyramid roof + snow + star finial
      G.cone(g, 2.06 * k, 1.58 * k, 4, mats.roofSolid, tx, ty0 + th + 0.93 * k, tz, { ry: Math.PI / 4 });
      G.cone(g, 1.3 * k, 0.86 * k, 4, S.snow, tx, ty0 + th + 1.34 * k, tz, { ry: Math.PI / 4, cast: false });
      cy(0.055 * k, 0.075 * k, 0.62 * k, 6, S.gold, tx, ty0 + th + 1.98 * k, tz);
      const finial = new THREE.Mesh(G.starGeometry(0.35 * k, 0.15 * k, 0.1 * k), S.goldGlow);
      finial.position.set(tx, ty0 + th + 2.38 * k, tz);
      g.add(finial);
      G.glow(g, '#ffd27a', tx, ty0 + th + 2.38 * k, tz, 5.8 * k, 0.6);
      // post office plaque over the door
      bx(2.6 * k, 0.52 * k, 0.12 * k, S.greenDeep, 0, baseH + 3.11 * k, frontZ + 0.26 * k);
      bx(2.72 * k, 0.62 * k, 0.09 * k, S.gold, 0, baseH + 3.11 * k, frontZ + 0.2 * k, { cast: false });
      const plaque = U.makeTextSprite('POST OFFICE', { font: '800 90px Manrope, Arial, sans-serif', color: '#ffe9bd', scale: 1.0, depthTest: true });
      plaque.position.set(0, baseH + 3.12 * k, frontZ + 0.36 * k);
      plaque.scale.set(2.35 * k, 0.48 * k, 1);
      g.add(plaque);
    }

    // --- aurora manor star finial ------------------------------------------------
    if (cfg.star) {
      const st = new THREE.Mesh(G.starGeometry(0.9 * k, 0.4 * k, 0.24 * k), S.star);
      st.position.set(0, ridgeY + 1.28 * k, 0.15 * k);
      st.castShadow = true;
      g.add(st);
      G.torus(g, 0.55 * k, 0.075 * k, S.gold, 0, ridgeY + 1.28 * k, 0.0, { rseg: 8, tseg: 26 });
      G.glow(g, '#ffd27a', 0, ridgeY + 1.28 * k, 0.4 * k, 11 * k, 0.72);
      // golden stars on the gables
      for (const sd of [-1, 1]) {
        const s2 = new THREE.Mesh(G.starGeometry(0.32 * k, 0.14 * k, 0.08 * k), S.goldGlow);
        s2.rotation.y = sd * Math.PI / 2;
        s2.position.set(sd * (w / 2 + 0.17 * k), wallTop + roofH * 0.68, 0.95 * k);
        g.add(s2);
      }
    }

    // --- chimney(s) ---------------------------------------------------------------
    let chimneyLocal = null;
    let chimneyBaseLocal = null;
    let chimneyTopLocal = null;
    if (target) {
      const cx = 3.55;
      const cz = 0.95;
      chimneyLocal = new THREE.Vector3(cx, DATA.CHIMNEY_Y, cz);
      chimneyBaseLocal = new THREE.Vector3(cx, 7.7, cz);
      chimneyTopLocal = chimneyLocal.clone();
      // tall round brick stack
      G.cyl(g, 1.06, 1.26, 4.68, 14, S.brick, cx, 10.02, cz);
      G.torus(g, 1.11, 0.09, S.gold, cx, 11.35, cz, { rx: Math.PI / 2, rseg: 8, tseg: 28 });
      G.cyl(g, 1.17, 1.17, 0.26, 16, S.chimneyRim, cx, 12.33, cz);
      G.torus(g, 1.04, 0.2, S.chimneyRim, cx, 12.47, cz, { rx: Math.PI / 2, rseg: 10, tseg: 28 });
      // dark opening with a faint ember glow
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(0.86, 28),
        S.holeMat
      );
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(cx, 12.57, cz);
      g.add(hole);
      const ember = new THREE.Mesh(
        new THREE.CircleGeometry(0.7, 26),
        S.emberMat
      );
      ember.rotation.x = -Math.PI / 2;
      ember.position.set(cx, 12.585, cz);
      g.add(ember);
      G.glow(g, '#ffc370', cx, 12.85, cz, 4.4, 0.42);
      // little snow drifts on the rim and roof
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + 0.4;
        G.sphere(g, 0.4 + (i % 2) * 0.12, S.snow, cx + Math.cos(a) * 1.08, 12.56, cz + Math.sin(a) * 1.08, { sy: 0.5, sz: 0.9, wseg: 10, hseg: 6, cast: false });
      }
      G.sphere(g, 1.15, S.snow, cx - 1.25, 9.45, cz + 0.1, { sy: 0.28, sz: 0.9, wseg: 14, hseg: 7, cast: false });
      G.sphere(g, 1.4, S.snow, w / 2 - 0.7, ridgeY + 0.46, 1.1, { sy: 0.24, sx: 1.2, wseg: 12, hseg: 6, cast: false });
    } else {
      // modest brick chimney for the background cottages
      const cx = w * 0.24;
      const cz = -d * 0.16;
      G.cyl(g, 0.5 * k, 0.62 * k, 2.6 * k, 10, S.brick, cx, ridgeY + 0.4 * k, cz);
      G.box(g, 1.42 * k, 0.22 * k, 1.42 * k, S.chimneyRim, cx, ridgeY + 1.72 * k, cz);
      G.sphere(g, 0.8 * k, S.snow, cx, ridgeY + 1.9 * k, cz, { sy: 0.3, wseg: 12, hseg: 6, cast: false });
    }

    // --- style-specific decorations & yard details -------------------------------
    const addCandyCane = (x, z, sc = 1) => {
      G.cyl(g, 0.08 * sc, 0.095 * sc, 1.95 * sc, 8, S.candyStripe, x, 0.98 * sc, z);
      G.torus(g, 0.25 * sc, 0.08 * sc, S.candyStripe, x + 0.06 * sc, 1.96 * sc, z, { rseg: 7, tseg: 18, arc: Math.PI * 1.35, rz: 0.1 });
      snowBlob(x, z, 0.32 * sc, 0.16 * sc, 0.32 * sc, 0.03 * sc);
    };
    const addLollipop = (x, z, ry, sc = 1) => {
      G.cyl(g, 0.055 * sc, 0.07 * sc, 2.45 * sc, 7, S.cream, x, 1.22 * sc, z);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.74 * sc, 36),
        new THREE.MeshBasicMaterial({ map: T.lollipop, transparent: true, alphaTest: 0.22, side: THREE.DoubleSide, toneMapped: false })
      );
      disc.position.set(x, 2.52 * sc, z + 0.03 * sc);
      disc.rotation.y = ry;
      g.add(disc);
      G.torus(g, 0.75 * sc, 0.045 * sc, S.cream, x, 2.52 * sc, z + 0.04 * sc, { ry, rseg: 5, tseg: 30 });
      snowBlob(x, z, 0.32 * sc, 0.14 * sc, 0.32 * sc, 0.03 * sc);
    };
    const addGumdrop = (x, z, mat, sc = 1) => {
      G.sphere(g, 0.23 * sc, mat, x, 0.17 * sc, z, { sy: 0.78, wseg: 10, hseg: 7 });
      snowBlob(x, z, 0.25 * sc, 0.08 * sc, 0.2 * sc, 0.03 * sc, S.snowBright);
    };
    const addParcel = (x, z, body, ribbon, sc = 1, ry = 0.2) => {
      const gift = SB.Props.createGiftBox(M, { body, ribbon, scale: sc });
      gift.position.set(x, 0.08 * k, z);
      gift.rotation.y = ry;
      g.add(gift);
    };
    const addMiniSnowman = (x, z, sc = 1) => {
      G.sphere(g, 1.02 * sc, S.snowBright, x, 1.0 * sc, z, { sy: 0.85, wseg: 16, hseg: 12 });
      G.sphere(g, 0.7 * sc, S.snowBright, x, 2.23 * sc, z + 0.04 * sc, { sy: 0.93, wseg: 14, hseg: 10 });
      G.sphere(g, 0.5 * sc, S.snowBright, x, 3.12 * sc, z + 0.05 * sc, { wseg: 14, hseg: 10 });
      G.sphere(g, 0.065 * sc, S.coal, x - 0.17 * sc, 3.25 * sc, z + 0.48 * sc, { wseg: 6, hseg: 4 });
      G.sphere(g, 0.065 * sc, S.coal, x + 0.17 * sc, 3.25 * sc, z + 0.48 * sc, { wseg: 6, hseg: 4 });
      G.cone(g, 0.085 * sc, 0.42 * sc, 8, S.carrot, x, 3.13 * sc, z + 0.62 * sc, { rx: Math.PI / 2 });
      G.torus(g, 0.52 * sc, 0.13 * sc, S.accent, x, 2.65 * sc, z + 0.03 * sc, { rx: Math.PI / 2, rseg: 7, tseg: 22 });
      G.box(g, 0.26 * sc, 0.76 * sc, 0.12 * sc, S.accent, x + 0.38 * sc, 2.25 * sc, z + 0.48 * sc, { rz: -0.15 });
      G.cyl(g, 0.3 * sc, 0.34 * sc, 0.54 * sc, 12, S.coal, x, 3.72 * sc, z + 0.03 * sc);
      G.cyl(g, 0.45 * sc, 0.45 * sc, 0.08 * sc, 12, S.coal, x, 3.5 * sc, z + 0.03 * sc);
      G.cyl(g, 0.345 * sc, 0.35 * sc, 0.12 * sc, 12, S.red, x, 3.62 * sc, z + 0.03 * sc, { cast: false });
      G.cyl(g, 0.04 * sc, 0.06 * sc, 1.25 * sc, 5, S.wood, x - 1.1 * sc, 2.25 * sc, z, { rz: -1.1 });
      G.cyl(g, 0.04 * sc, 0.06 * sc, 1.25 * sc, 5, S.wood, x + 1.1 * sc, 2.25 * sc, z, { rz: 1.1 });
      snowBlob(x, z, 1.5 * sc, 0.18 * sc, 1.2 * sc, 0.04 * sc, S.snowBright);
    };
    const addMailbox = (x, z, ry = 0) => {
      const mb = new THREE.Group();
      G.box(mb, 0.16, 1.22, 0.16, S.wood, 0, 0.61, 0);
      G.box(mb, 0.68, 0.46, 0.98, S.redDeep, 0, 1.38, 0);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.68, 14, 1, false, 0, Math.PI), S.redDeep);
      top.rotation.z = Math.PI / 2;
      top.rotation.y = Math.PI / 2;
      top.position.set(0, 1.6, 0);
      top.castShadow = true;
      mb.add(top);
      G.box(mb, 0.05, 0.44, 0.26, S.gold, 0.38, 1.64, 0.12);
      G.box(mb, 0.24, 0.24, 0.05, S.gold, 0.38, 1.82, 0.28);
      mb.position.set(x, 0.06 * k, z);
      mb.rotation.y = ry;
      g.add(mb);
      snowBlob(x, z, 0.5, 0.16, 0.5, 0.02 * k, S.snow);
    };
    const addFirewood = (x, z) => {
      for (let row = 0; row < 3; row++) {
        const n = 3 - row;
        for (let i = 0; i < n; i++) {
          G.cyl(g, 0.17 * k, 0.17 * k, 1.75 * k, 8, row % 2 ? S.woodWarm : S.woodLight, x + (i - (n - 1) / 2) * 0.35 * k, 0.2 * k + row * 0.31 * k, z, { rx: Math.PI / 2 });
          G.cyl(g, 0.115 * k, 0.115 * k, 0.05 * k, 8, S.woodDark, x + (i - (n - 1) / 2) * 0.35 * k, 0.2 * k + row * 0.31 * k, z + 0.9 * k, { rx: Math.PI / 2, cast: false });
        }
      }
      snowBlob(x, z, 0.9 * k, 0.23 * k, 1.1 * k, 1.52 * k, S.snow);
    };
    const addSled = (x, z, ry) => {
      const sg = new THREE.Group();
      for (const sx of [-0.42, 0.42]) {
        G.box(sg, 0.1, 0.12, 2.1, S.woodDark, sx, 0.28, 0);
        G.cyl(sg, 0.08, 0.08, 0.12, 6, S.woodDark, sx, 0.28, -1.12, { rz: Math.PI / 2 });
        G.box(sg, 0.09, 0.52, 0.1, S.woodDark, sx, 0.58, -0.84);
        G.box(sg, 0.09, 0.4, 0.1, S.woodDark, sx, 0.53, 0.78);
      }
      for (let i = 0; i < 4; i++) G.box(sg, 1.02, 0.1, 0.28, S.red, 0, 0.68, -0.72 + i * 0.48);
      for (let i = 0; i < 4; i++) G.box(sg, 1.05, 0.06, 0.12, S.gold, 0, 0.74, -0.72 + i * 0.48, { cast: false });
      sg.position.set(x, 0.02 * k, z);
      sg.rotation.y = ry;
      sg.rotation.z = 0.13;
      g.add(sg);
      snowBlob(x, z, 1.0, 0.16, 1.3, 0.03 * k, S.snow);
    };

    if (target || rng() > 0.45) {
      if (style === 'gingerbread' || style === 'candy') {
        for (const sd of [-1, 1]) addCandyCane(sd * 2.15 * k, frontZ + 2.05 * k, 0.9);
      }
    }

    if (style === 'gingerbread') {
      // icing drips along the roof edge
      for (let i = 0; i < 13; i++) {
        const xx = -w * 0.45 + i * (w * 0.9 / 12);
        G.sphere(g, 0.3, S.trimCream, xx, eaveY + 0.33 * k, run + 0.08 * k, { sy: 0.66, sx: 1.2, sz: 0.5, wseg: 8, hseg: 5, cast: false });
        if (i % 3 === 0) G.sphere(g, 0.15, S.trimCream, xx, eaveY + 0.16 * k, run + 0.17 * k, { sy: 1.25, wseg: 8, hseg: 5, cast: false });
      }
      for (let i = 0; i < 5; i++) addGumdrop(-4.5 * k + i * 0.62 * k, frontZ + 2.62 * k + (i % 2) * 0.25 * k, [S.red, S.green, S.gold, S.pink][i % 4], 0.72);
      for (let i = 0; i < 4; i++) addGumdrop(3.9 * k + (i % 2) * 0.4 * k, frontZ + 2.4 * k + i * 0.48 * k, [S.gold, S.red, S.mint, S.pink][i % 4], 0.8);
      addParcel(-4.1 * k, frontZ + 1.2 * k, 'cream', 'ribbonRed', 0.74, 0.3);
      addParcel(-3.35 * k, frontZ + 1.45 * k, 'red', 'ribbonCream', 0.58, -0.2);
      addParcel(4.3 * k, frontZ + 1.5 * k, 'green', 'ribbonGold', 0.68, 0.5);
    }

    if (style === 'candy') {
      addLollipop(-4.9 * k, frontZ + 2.8 * k, 0.16, 0.92);
      addLollipop(4.85 * k, frontZ + 2.6 * k, -0.2, 1.04);
      addLollipop(4.3 * k, frontZ + 3.45 * k, -0.05, 0.72);
      for (let i = 0; i < 6; i++) addGumdrop(2.85 * k + i * 0.38 * k, frontZ + 2.25 * k + Math.sin(i) * 0.22 * k, [S.pink, S.mint, S.gold, S.red, S.cream][i % 5], 0.65);
      // gumdrops on the gable
      for (let i = 0; i < 4; i++) G.sphere(g, 0.18, [S.pink, S.mint, S.gold, S.red][i], -3.2 * k + i * 0.72 * k, eaveY + 0.58 * k, run + 0.1 * k, { sy: 0.8, wseg: 8, hseg: 6, cast: false });
    }

    if (style === 'crimson') {
      addSled(-4.35 * k, frontZ + 2.85 * k, 0.48);
      addParcel(4.15 * k, frontZ + 1.7 * k, 'green', 'ribbonCream', 0.72, 0.3);
      // a pair of crossed icicle lights / candy canes
      addCandyCane(4.75 * k, frontZ + 2.7 * k, 0.72);
    }

    if (style === 'workshop') {
      addParcel(-4.2 * k, frontZ + 1.55 * k, 'red', 'ribbonGold', 0.78, 0.15);
      addParcel(-3.35 * k, frontZ + 1.65 * k, 'blue', 'ribbonCream', 0.56, -0.35);
      addParcel(4.35 * k, frontZ + 1.45 * k, 'green', 'ribbonRed', 0.66, 0.4);
      // a little wooden toy train engine by the steps
      const tg = new THREE.Group();
      G.box(tg, 0.62, 0.42, 0.9, S.red, 0, 0.42, 0);
      G.box(tg, 0.44, 0.54, 0.44, S.green, 0, 0.82, 0.14);
      G.cyl(tg, 0.2, 0.26, 0.52, 10, S.gold, 0, 1.14, 0.14);
      G.cyl(tg, 0.2, 0.2, 0.12, 10, S.woodDark, 0, 1.44, 0.14);
      for (const zz of [-0.3, 0.27]) for (const xx of [-0.3, 0.3]) G.cyl(tg, 0.19, 0.19, 0.12, 10, S.coal, xx, 0.22, zz, { rz: Math.PI / 2 });
      tg.position.set(3.9 * k, 0.03 * k, frontZ + 2.8 * k);
      tg.rotation.y = 0.5;
      g.add(tg);
      snowBlob(3.9 * k, frontZ + 2.8 * k, 0.8 * k, 0.12 * k, 0.85 * k, 0.04 * k);
    }

    if (style === 'pine') {
      addFirewood(w / 2 + 1.25 * k, -0.9 * k);
      // pinecones on the front step
      for (let i = 0; i < 4; i++) {
        G.sphere(g, 0.19, S.woodDark, -3.9 * k + i * 0.42 * k, 0.22 * k, frontZ + 2.28 * k, { sx: 0.8, sy: 1.2, wseg: 7, hseg: 5 });
      }
      addParcel(4.2 * k, frontZ + 1.7 * k, 'cream', 'ribbonGreen', 0.72, 0.24);
    }

    if (style === 'snowman') {
      addMiniSnowman(-4.35 * k, frontZ + 3.0 * k, 0.88);
      for (let i = 0; i < 5; i++) addGumdrop(4.1 * k + (i % 2) * 0.38 * k, frontZ + 2.2 * k + i * 0.4 * k, [S.mint, S.cream, S.blue][i % 3], 0.68);
      // snow shovel leaning by the steps
      G.cyl(g, 0.045 * k, 0.055 * k, 2.25 * k, 6, S.woodLight, 2.55 * k, 1.16 * k, frontZ + 2.3 * k, { rz: 0.28 });
      G.box(g, 0.62 * k, 0.85 * k, 0.08 * k, S.darkMetal, 2.2 * k, 0.48 * k, frontZ + 2.36 * k, { rz: 0.28 });
    }

    if (style === 'post') {
      addMailbox(4.65 * k, frontZ + 2.45 * k, 0.12);
      addParcel(-4.0 * k, frontZ + 1.55 * k, 'cream', 'ribbonRed', 0.84, 0.18);
      addParcel(-4.12 * k, frontZ + 2.15 * k, 'red', 'ribbonGold', 0.68, -0.32);
      addParcel(-3.25 * k, frontZ + 1.68 * k, 'green', 'ribbonCream', 0.52, 0.5);
      addParcel(4.22 * k, frontZ + 1.5 * k, 'blue', 'ribbonGold', 0.62, 0.25);
    }

    if (style === 'aurora') {
      for (const sd of [-1, 1]) {
        addParcel(sd * 4.1 * k, frontZ + 2.15 * k, sd < 0 ? 'purple' : 'blue', 'ribbonGold', 0.66, sd * 0.35);
      }
      for (let i = 0; i < 3; i++) addGumdrop(-2.9 * k + i * 0.55 * k, frontZ + 2.75 * k, [S.gold, S.purple, S.gold][i], 0.68);
      addCandyCane(2.3 * k, frontZ + 2.12 * k, 0.76);
      addCandyCane(-2.3 * k, frontZ + 2.12 * k, 0.76);
    }

    // snow skirts and little drifts around every house
    snowBlob(-(w / 2 + 0.45 * k), 0.35 * k, 2.0 * k, 0.58 * k, 2.7 * k, 0.08 * k);
    snowBlob(w / 2 + 0.4 * k, 0.4 * k, 2.0 * k, 0.54 * k, 2.5 * k, 0.08 * k);
    snowBlob(-(w / 2 + 0.15 * k), -(d / 2 + 0.35 * k), 2.4 * k, 0.46 * k, 1.7 * k, 0.06 * k);
    snowBlob(w / 2 + 0.25 * k, -(d / 2 + 0.3 * k), 2.2 * k, 0.42 * k, 1.6 * k, 0.06 * k);
    snowBlob(-w * 0.38, frontZ + 0.52 * k, 2.2 * k, 0.38 * k, 0.8 * k, 0.05 * k);
    snowBlob(w * 0.39, frontZ + 0.5 * k, 2.0 * k, 0.34 * k, 0.8 * k, 0.05 * k);

    // --- celebration lights (turned on when a gift lands in this chimney) ---------
    let celebration = null;
    let pointLight = null;
    if (target) {
      pointLight = new THREE.PointLight('#ffb45c', 0, 25, 2);
      pointLight.position.set(0, 3.7, frontZ + 2.4);
      g.add(pointLight);
      celebration = new THREE.Group();
      celebration.visible = false;
      celebration.userData.noMerge = true;
      const bulbPositions = [];
      const bulbColors = ['#ffd88e', '#ff8580', '#a4f4cc', '#fff4db', '#ffbb63'];
      const eaveFrontY = eaveY + 0.4 * k;
      const eaveFrontZ = run + 0.15 * k;
      const eN = 17;
      for (let i = 0; i < eN; i++) bulbPositions.push([U.lerp(-(w / 2 + ox - 0.3 * k), w / 2 + ox - 0.3 * k, i / (eN - 1)), eaveFrontY + 0.07 * Math.sin(i * 1.3), eaveFrontZ]);
      for (let i = 0; i < 7; i++) bulbPositions.push([U.lerp(-1.95 * k, 1.95 * k, i / 6), 4.32 * k + 0.02, frontZ + 1.82 * k]);
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 5; i++) bulbPositions.push([sd * (doorW / 2 + 0.64 * k), U.lerp(1.35 * k, 3.62 * k, i / 4), frontZ + 0.36 * k]);
      }
      for (let i = 0; i < 6; i++) bulbPositions.push([U.lerp(-5.3 * k, 5.3 * k, i / 5), 7.08 * k, 0.35 * k, 1]);
      const bulbGeo = new THREE.IcosahedronGeometry(0.135 * k, 1);
      const bulbMat = S.bulbMat;
      const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPositions.length);
      const dummy = new THREE.Object3D();
      const bc = new THREE.Color();
      bulbPositions.forEach((p, i) => {
        dummy.position.set(p[0], p[1], p[2]);
        dummy.scale.setScalar(0.85 + ((i * 7) % 5) * 0.09);
        dummy.rotation.set(i, i * 0.7, 0);
        dummy.updateMatrix();
        bulbs.setMatrixAt(i, dummy.matrix);
        bulbs.setColorAt(i, bc.set(bulbColors[i % bulbColors.length]));
      });
      bulbs.instanceMatrix.needsUpdate = true;
      bulbs.instanceColor.needsUpdate = true;
      bulbs.castShadow = false;
      bulbs.frustumCulled = false;
      celebration.add(bulbs);
      const glows = [];
      glows.push({ s: G.glow(celebration, '#ffc879', 0, 2.8 * k, frontZ + 1.9 * k, [10 * k, 8 * k], 0.33), base: [10 * k, 8 * k], phase: 0 });
      glows.push({ s: G.glow(celebration, '#ffc879', -frontX, yWin, frontZ + 0.9 * k, 5.2 * k, 0.28), base: [5.2 * k, 5.2 * k], phase: 1.4 });
      glows.push({ s: G.glow(celebration, '#ffc879', frontX, yWin, frontZ + 0.9 * k, 5.2 * k, 0.28), base: [5.2 * k, 5.2 * k], phase: 2.1 });
      glows.push({ s: G.glow(celebration, '#ffd595', 0, streetLightY(wallTop, roofH), frontZ + 1.2 * k, 15 * k, 0.16), base: [15 * k, 15 * k], phase: 3.1 });
      celebration.userData.dynamic = { glows, light: pointLight, bulbs };
      g.add(celebration);
    }

    return {
      group: g, style, target, w, d, k, baseH, wallH, roofH, frontZ, wallTop, ridgeY, eaveY,
      chimneyLocal: chimneyLocal ? chimneyLocal.clone() : new THREE.Vector3(w * 0.24, ridgeY + 2.2 * k, -d * 0.16),
      chimneyBaseLocal: chimneyBaseLocal ? chimneyBaseLocal.clone() : new THREE.Vector3(w * 0.24, ridgeY, -d * 0.16),
      celebration, pointLight,
    };
  }

  function streetLightY(wallTop, roofH) {
    return wallTop + roofH * 0.55;
  }

  SB.createHouse = createHouse;
})();
