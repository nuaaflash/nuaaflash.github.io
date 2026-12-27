/* Santa Bomber — the star of the show: a hand-built festive B-25-ish sleigh bomber
   with a very visible Santa at the controls (red hat, white hair, pom-pom and scarf). */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;
  const G = SB.G;

  function makeTaperedTube(points, radii, tubular = 24, radial = 14) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
    const frames = curve.computeFrenetFrames(tubular, false);
    const pos = [];
    const uvs = [];
    const idx = [];
    const radiusAt = (t) => {
      const f = t * (radii.length - 1);
      const i = Math.min(radii.length - 2, Math.floor(f));
      return U.lerp(radii[i], radii[i + 1], f - i);
    };
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular;
      const p = curve.getPointAt(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const rr = radiusAt(t);
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * U.TAU;
        const s = Math.sin(a);
        const c = Math.cos(a);
        pos.push(p.x + rr * (c * N.x + s * B.x), p.y + rr * (c * N.y + s * B.y), p.z + rr * (c * N.z + s * B.z));
        uvs.push(j / radial, t);
      }
    }
    for (let i = 0; i < tubular; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function wingGeometry(points, thickness = 0.24, bevel = 0.06) {
    const shape = new THREE.Shape();
    points.forEach(([x, z], i) => {
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 2,
    });
    geo.translate(0, 0, -thickness / 2);
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function planeDecalTexture(draw, w = 512, h = 128) {
    return U.canvasTexture(w, h, draw);
  }

  class Plane {
    constructor(scene, T, M) {
      this.scene = scene;
      this.T = T;
      this.M = M;
      this.speedRatio = 0;
      this.boost = 0;
      this.bayOpen = 0;
      this.bayTarget = 0;
      this.bayHold = 0;
      const group = (this.group = new THREE.Group());
      group.name = 'santa-bomber';
      group.rotation.order = 'YXZ';
      scene.add(group);

      // ---------- materials ----------
      const fus = new THREE.MeshPhysicalMaterial({ color: '#b62a35', roughness: 0.34, metalness: 0.12, clearcoat: 0.72, clearcoatRoughness: 0.24 });
      const fusDark = new THREE.MeshStandardMaterial({ color: '#7f1c28', roughness: 0.44, metalness: 0.14 });
      const wing = new THREE.MeshPhysicalMaterial({ color: '#1d5947', roughness: 0.4, metalness: 0.1, clearcoat: 0.55, clearcoatRoughness: 0.3 });
      const wingDark = new THREE.MeshStandardMaterial({ color: '#153f34', roughness: 0.5, metalness: 0.1 });
      const cream = new THREE.MeshStandardMaterial({ color: '#f2e3c6', roughness: 0.48, metalness: 0.02 });
      const creamSoft = new THREE.MeshStandardMaterial({ color: '#fff1d2', roughness: 0.7 });
      const gold = new THREE.MeshStandardMaterial({ color: '#edbd66', roughness: 0.27, metalness: 0.56, emissive: '#5a3b10', emissiveIntensity: 0.22 });
      const brass = new THREE.MeshStandardMaterial({ color: '#c89648', roughness: 0.36, metalness: 0.5, emissive: '#3b270b', emissiveIntensity: 0.18 });
      const dark = new THREE.MeshStandardMaterial({ color: '#232734', roughness: 0.5, metalness: 0.38 });
      const leather = new THREE.MeshStandardMaterial({ color: '#4c2a22', roughness: 0.68, metalness: 0.05 });
      const bladeMat = new THREE.MeshStandardMaterial({ color: '#4e3527', roughness: 0.48, metalness: 0.2 });
      const skin = new THREE.MeshStandardMaterial({ color: '#f5c29c', roughness: 0.6 });
      const skinDark = new THREE.MeshStandardMaterial({ color: '#e0a17b', roughness: 0.66 });
      const whiteHair = new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.93 });
      const coat = new THREE.MeshStandardMaterial({ color: '#b92b36', roughness: 0.72 });
      const coatDark = new THREE.MeshStandardMaterial({ color: '#94212d', roughness: 0.75 });
      const hatMat = new THREE.MeshStandardMaterial({ color: '#c62f39', roughness: 0.68 });
      const glove = new THREE.MeshStandardMaterial({ color: '#4c3028', roughness: 0.72 });
      const black = new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.58 });
      this.mats = { fus, wing, gold, cream };

      const add = (parent, mesh, cast = true, receive = false) => {
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        parent.add(mesh);
        return mesh;
      };
      const box = (parent, w, h, d, mat, x, y, z, o = {}) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        if (o.rx) m.rotation.x = o.rx;
        if (o.ry) m.rotation.y = o.ry;
        if (o.rz) m.rotation.z = o.rz;
        return add(parent, m, o.cast !== false, !!o.receive);
      };
      const sphere = (parent, r, mat, x, y, z, o = {}) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.wseg || 16, o.hseg || 12), mat);
        m.position.set(x, y, z);
        if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
        return add(parent, m, o.cast !== false, !!o.receive);
      };
      const cyl = (parent, rt, rb, h, seg, mat, x, y, z, o = {}) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open), mat);
        m.position.set(x, y, z);
        if (o.rx) m.rotation.x = o.rx;
        if (o.ry) m.rotation.y = o.ry;
        if (o.rz) m.rotation.z = o.rz;
        return add(parent, m, o.cast !== false, !!o.receive);
      };
      const torus = (parent, r, tube, mat, x, y, z, o = {}) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, o.rseg || 10, o.tseg || 28, o.arc || Math.PI * 2), mat);
        m.position.set(x, y, z);
        if (o.rx) m.rotation.x = o.rx;
        if (o.ry) m.rotation.y = o.ry;
        if (o.rz) m.rotation.z = o.rz;
        return add(parent, m, o.cast !== false, false);
      };

      // ---------- fuselage ----------
      const profile = [
        [0.03, -6.65], [0.3, -6.45], [0.62, -5.75], [0.92, -4.65], [1.12, -3.3], [1.25, -1.65],
        [1.28, 0.2], [1.25, 1.9], [1.13, 3.4], [0.94, 4.5], [0.7, 5.35], [0.42, 5.95], [0.14, 6.26],
      ];
      const lathePts = profile.map(([r, z]) => new THREE.Vector2(r, z));
      const fusGeo = new THREE.LatheGeometry(lathePts, 36);
      fusGeo.rotateX(Math.PI / 2);
      fusGeo.computeVertexNormals();
      add(group, new THREE.Mesh(fusGeo, fus));
      // nose tip cap
      const noseTip = sphere(group, 0.17, gold, 0, 0, 6.26, { wseg: 12, hseg: 8, sz: 0.8 });
      // painted bands
      torus(group, 1.19, 0.115, cream, 0, 0, 3.62, { rseg: 8, tseg: 36, cast: false });
      torus(group, 1.225, 0.07, gold, 0, 0, 3.86, { rseg: 8, tseg: 36, cast: false });
      torus(group, 1.265, 0.08, gold, 0, 0, 0.5, { rseg: 8, tseg: 36, cast: false });
      torus(group, 1.1, 0.09, cream, 0, 0, -3.9, { rseg: 8, tseg: 30, cast: false });
      torus(group, 0.86, 0.065, gold, 0, 0, -4.9, { rseg: 8, tseg: 28, cast: false });
      // panel seams
      for (const zz of [-2.9, -0.9, 2.2, 4.6]) {
        const rr = zz > 3 ? 0.95 : zz > 0 ? 1.25 : 1.12;
        torus(group, rr, 0.022, fusDark, 0, 0, zz, { rseg: 4, tseg: 30, cast: false });
      }
      // cream belly keel + skid
      box(group, 0.72, 0.26, 4.2, cream, 0, -1.22, 0.7, { cast: false });
      box(group, 0.42, 0.2, 1.3, dark, 0, -1.33, -3.4, { cast: false });

      // ---------- main wing ----------
      const wingPts = [
        [0, 1.95], [2.2, 1.9], [4.8, 1.5], [7.3, 1.0], [7.95, 0.55], [7.9, 0.1],
        [7.65, -1.0], [7.2, -1.42], [5.0, -1.78], [2.3, -1.95], [0, -1.95],
        [-2.3, -1.95], [-5.0, -1.78], [-7.2, -1.42], [-7.65, -1.0], [-7.9, 0.1],
        [-7.95, 0.55], [-7.3, 1.0], [-4.8, 1.5], [-2.2, 1.9],
      ];
      const wingMesh = new THREE.Mesh(wingGeometry(wingPts, 0.24, 0.065), wing);
      wingMesh.position.set(0, 0.44, 0.05);
      add(group, wingMesh);
      // wingtop stripe + red tips
      for (const sd of [-1, 1]) {
        box(group, 1.35, 0.025, 2.15, fus, sd * 7.22, 0.63, -0.25, { ry: sd * -0.1, cast: false });
        box(group, 1.1, 0.035, 0.13, gold, sd * 6.45, 0.628, 0.55, { ry: sd * -0.14, cast: false });
        box(group, 1.1, 0.035, 0.13, gold, sd * 6.45, 0.628, 0.35, { ry: sd * -0.14, cast: false });
      }
      box(group, 13.2, 0.035, 0.12, gold, 0, 0.625, -1.45, { cast: false });
      box(group, 9.0, 0.035, 0.08, cream, 0, 0.63, 1.52, { cast: false });

      // wing decals: roundel + name
      const roundelTex = planeDecalTexture((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#f7e8c8';
        ctx.beginPath(); ctx.arc(128, 128, 116, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#e8b55a';
        ctx.beginPath(); ctx.arc(128, 128, 107, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#9f222d';
        ctx.beginPath(); ctx.arc(128, 128, 97, 0, U.TAU); ctx.fill();
        ctx.fillStyle = '#f9e8c5';
        U.drawStar(ctx, 128, 132, 58, 25, 5, -Math.PI / 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,239,201,0.75)';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(128, 128, 100, 0, U.TAU); ctx.stroke();
      }, 256, 256);
      const roundelMat = new THREE.MeshBasicMaterial({ map: roundelTex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      const nameTex = planeDecalTexture((ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 62px Manrope, Arial, sans-serif';
        ctx.fillStyle = '#ffe6b3';
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 5;
        ctx.fillText('SLEIGH BOMBER', w / 2, h / 2 + 2);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#efc16b';
        U.drawStar(ctx, 34, h / 2, 12, 5, 4, 0); ctx.fill();
        U.drawStar(ctx, w - 34, h / 2, 12, 5, 4, 0); ctx.fill();
      }, 640, 128);
      const nameMat = new THREE.MeshBasicMaterial({ map: nameTex, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
      for (const sd of [-1, 1]) {
        const rg = new THREE.PlaneGeometry(2.35, 2.35);
        rg.rotateX(-Math.PI / 2);
        rg.rotateY(Math.PI);
        const rd = new THREE.Mesh(rg, roundelMat);
        rd.position.set(sd * 5.3, 0.64, 0.2);
        rd.renderOrder = 2;
        group.add(rd);
        const ng = new THREE.PlaneGeometry(2.6, 0.52);
        ng.rotateX(-Math.PI / 2);
        ng.rotateY(Math.PI);
        const nm = new THREE.Mesh(ng, nameMat);
        nm.position.set(sd * 2.25, 0.642, -1.05);
        nm.renderOrder = 2;
        group.add(nm);
      }

      // ---------- twin engines & props ----------
      this.props = [];
      for (const sd of [-1, 1]) {
        const ex = sd * 4.15;
        const ey = 0.96;
        const ez = 0.4;
        // nacelle
        const nac = cyl(group, 0.57, 0.66, 2.9, 18, fus, ex, ey, ez, { rx: Math.PI / 2 });
        // cream cowling front
        cyl(group, 0.59, 0.64, 0.68, 18, cream, ex, ey, ez + 1.46, { rx: Math.PI / 2 });
        torus(group, 0.59, 0.1, gold, ex, ey, ez + 1.79, { rseg: 8, tseg: 28 });
        torus(group, 0.62, 0.07, gold, ex, ey, ez + 0.55, { rseg: 6, tseg: 26, cast: false });
        torus(group, 0.55, 0.07, fusDark, ex, ey, ez - 0.94, { rseg: 6, tseg: 24, cast: false });
        // face plate
        cyl(group, 0.5, 0.5, 0.12, 18, dark, ex, ey, ez + 1.83, { rx: Math.PI / 2 });
        // exhaust stubs
        for (let e = 0; e < 3; e++) {
          cyl(group, 0.075, 0.09, 0.46, 8, dark, ex + sd * 0.55, ey + 0.12 + e * 0.14, ez + 0.1 - e * 0.35, { rx: Math.PI / 2, cast: false });
          cyl(group, 0.09, 0.09, 0.07, 8, black, ex + sd * 0.55, ey + 0.12 + e * 0.14, ez - 0.14 - e * 0.35, { rx: Math.PI / 2, cast: false });
        }
        // propeller group
        const prop = new THREE.Group();
        prop.position.set(ex, ey, ez + 2.04);
        group.add(prop);
        // gold spinner
        const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 14), gold);
        spinner.rotation.x = Math.PI / 2;
        spinner.position.z = 0.15;
        spinner.castShadow = true;
        prop.add(spinner);
        const blades = new THREE.Group();
        prop.add(blades);
        for (let b = 0; b < 3; b++) {
          const bg = new THREE.Group();
          bg.rotation.z = (b / 3) * U.TAU;
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.15, 0.07), bladeMat);
          blade.position.y = 0.92;
          blade.rotation.y = 0.18;
          blade.castShadow = true;
          bg.add(blade);
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.36, 0.075), gold);
          tip.position.y = 1.86;
          tip.rotation.y = 0.18;
          tip.castShadow = false;
          bg.add(tip);
          blades.add(bg);
        }
        // motion-blur disc
        const blurTex = U.makeGlowTexture('rgba(255,244,220,0.85)', 'rgba(255,231,187,0.22)');
        const blurMat = new THREE.MeshBasicMaterial({
          map: blurTex, color: '#fff1d1', transparent: true, opacity: 0.16, side: THREE.DoubleSide,
          depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
        });
        const blur = new THREE.Mesh(new THREE.CircleGeometry(1.22, 32), blurMat);
        blur.position.z = 0.09;
        prop.add(blur);
        this.props.push({ prop, blades, blur, dir: sd });
      }

      // ---------- tail ----------
      // vertical fin (shape in world Z/Y, extruded along X)
      const finShape = new THREE.Shape();
      const finPts = [
        [-4.55, 0.62], [-5.2, 0.58], [-5.74, 2.15], [-5.98, 3.5], [-6.28, 4.38],
        [-6.68, 4.78], [-7.06, 4.5], [-7.12, 2.8], [-7.02, 1.2], [-6.74, 0.52], [-6.3, 0.26],
      ];
      finPts.forEach(([z, y], i) => (i === 0 ? finShape.moveTo(z, y) : finShape.lineTo(z, y)));
      finShape.closePath();
      const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 2 });
      finGeo.translate(0, 0, -0.1);
      finGeo.rotateY(-Math.PI / 2);
      const fin = new THREE.Mesh(finGeo, wing);
      fin.castShadow = true;
      group.add(fin);
      // cream stripe on fin + gold star
      box(group, 0.228, 0.28, 1.95, cream, 0, 1.58, -6.36, { rx: -0.1, cast: false });
      box(group, 0.233, 0.11, 2.2, gold, 0, 4.16, -6.44, { rx: -0.1, cast: false });
      const starGeo = G.starGeometry(0.5, 0.21, 0.08);
      for (const sd of [-1, 1]) {
        const st = new THREE.Mesh(starGeo, gold);
        st.rotation.y = sd * Math.PI / 2;
        st.position.set(sd * 0.16, 2.92, -6.38);
        st.castShadow = false;
        group.add(st);
      }
      // horizontal stabilisers
      const hPts = [
        [0, -4.55], [1.4, -4.72], [2.7, -5.25], [3.35, -5.6], [3.35, -6.22], [2.75, -6.48],
        [1.25, -6.78], [0, -6.86], [-1.25, -6.78], [-2.75, -6.48], [-3.35, -6.22], [-3.35, -5.6],
        [-2.7, -5.25], [-1.4, -4.72],
      ];
      const hStab = new THREE.Mesh(wingGeometry(hPts, 0.15, 0.045), wing);
      hStab.position.set(0, 0.68, 0.0);
      add(group, hStab);
      for (const sd of [-1, 1]) {
        box(group, 0.95, 0.025, 1.15, fus, sd * 2.94, 0.775, -6.08, { ry: sd * -0.03, cast: false });
      }
      // little red beacon on tail
      const beacon = sphere(group, 0.085, new THREE.MeshBasicMaterial({ color: '#ff665a', toneMapped: false }), 0, 4.1, -6.38, { wseg: 8, hseg: 6, cast: false });
      this.beaconGlow = G.glow(group, '#ff6d5f', 0, 4.1, -6.38, 2.2, 0.65, { renderOrder: 12 });

      // ---------- nav lights ----------
      this.navLights = [];
      for (const [sd, col] of [[-1, '#ff665c'], [1, '#7fffc3']]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }));
        n.position.set(sd * 7.6, 0.62, -0.5);
        group.add(n);
        const gl = G.glow(group, col, sd * 7.6, 0.62, -0.5, 2.9, 0.7, { renderOrder: 12 });
        this.navLights.push({ gl, n });
      }

      // ---------- bomb bay ----------
      const bay = (this.bay = new THREE.Group());
      group.add(bay);
      box(bay, 1.65, 0.42, 2.35, dark, 0, -1.02, 1.05, { cast: false });
      box(bay, 1.4, 0.05, 2.0, new THREE.MeshBasicMaterial({ color: '#ffbd6e', toneMapped: false }), 0, -1.22, 1.05, { cast: false });
      // mini gifts peeking out of the open bay
      for (const [gx, gz, body] of [[-0.36, 0.48, '#e2b452'], [0.32, 0.72, '#cf3c43'], [0.02, 1.3, '#f1e4c8']]) {
        box(bay, 0.42, 0.34, 0.42, new THREE.MeshStandardMaterial({ color: body, roughness: 0.55 }), gx, -1.02, gz, { cast: false });
        box(bay, 0.43, 0.08, 0.1, gold, gx, -0.99, gz, { cast: false });
      }
      const doorMat = new THREE.MeshStandardMaterial({ color: '#a3242f', roughness: 0.46, metalness: 0.14 });
      this.doorL = new THREE.Group();
      this.doorR = new THREE.Group();
      this.doorL.position.set(-0.82, -1.29, 1.05);
      this.doorR.position.set(0.82, -1.29, 1.05);
      bay.add(this.doorL, this.doorR);
      for (const [door, sd] of [[this.doorL, -1], [this.doorR, 1]]) {
        box(door, 0.82, 0.09, 2.2, doorMat, -sd * 0.41, 0, 0);
        box(door, 0.82, 0.035, 0.12, gold, -sd * 0.41, 0.055, 0.98, { cast: false });
        box(door, 0.74, 0.025, 1.85, cream, -sd * 0.41, -0.055, 0, { cast: false });
        box(door, 0.25, 0.07, 0.25, gold, -sd * 0.41, 0.07, 0, { cast: false });
      }
      this.bayLightMat = new THREE.MeshBasicMaterial({ color: '#ffcf82', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const bayGlowPlain = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), this.bayLightMat);
      bayGlowPlain.rotation.x = Math.PI / 2;
      bayGlowPlain.position.set(0, -1.25, 1.05);
      bay.add(bayGlowPlain);
      this.bayGlow = G.glow(bay, '#ffc778', 0, -1.55, 1.05, 8.0, 0.0, { renderOrder: 12 });
      // main bay doors sit slightly outside; bob them last

      // ---------- cockpit & Santa ----------
      const cock = new THREE.Group();
      cock.position.z = 1.12;
      group.add(cock);
      // padded coaming ring around the open cockpit
      const coaming = torus(cock, 0.9, 0.17, leather, 0, 1.56, -2.35, { rx: Math.PI / 2, rseg: 10, tseg: 32 });
      coaming.scale.set(1.02, 1.32, 1);
      const coamingGold = torus(cock, 1.03, 0.045, gold, 0, 1.6, -2.35, { rx: Math.PI / 2, rseg: 6, tseg: 36, cast: false });
      coamingGold.scale.set(1.02, 1.32, 1);
      // dark interior bowl
      const bowl = new THREE.Mesh(new THREE.CircleGeometry(0.92, 32), new THREE.MeshBasicMaterial({ color: '#1a1113', side: THREE.DoubleSide }));
      bowl.rotation.x = -Math.PI / 2;
      bowl.scale.set(1.0, 1.3, 1);
      bowl.position.set(0, 1.58, -2.35);
      cock.add(bowl);
      // tiny dashboard in front of Santa
      box(cock, 1.15, 0.34, 0.35, leather, 0, 2.0, -1.58, { rx: -0.25 });
      for (const gx of [-0.35, 0, 0.35]) {
        const dial = new THREE.Mesh(new THREE.CircleGeometry(0.095, 14), new THREE.MeshBasicMaterial({ color: '#ffe8b6', toneMapped: false }));
        dial.position.set(gx, 2.065, -1.4);
        dial.rotation.x = -0.4;
        cock.add(dial);
      }
      // yoke
      cyl(cock, 0.05, 0.055, 0.62, 8, dark, 0, 2.18, -1.55, {});
      box(cock, 0.72, 0.08, 0.1, dark, 0, 2.44, -1.47, {});
      for (const hx of [-0.36, 0.36]) sphere(cock, 0.09, dark, hx, 2.44, -1.47, { wseg: 10, hseg: 8 });

      // Santa's coat / body (origin around the cockpit)
      const santa = (this.santa = new THREE.Group());
      cock.add(santa);
      const sz = -2.42;
      // torso
      sphere(santa, 0.82, coat, 0, 2.52, sz, { sx: 1.02, sy: 1.34, sz: 0.94, wseg: 24, hseg: 18 });
      // collar / fluffy hem
      torus(santa, 0.64, 0.13, creamSoft, 0, 1.88, sz - 0.03, { rx: Math.PI / 2, rseg: 10, tseg: 28, cast: false });
      sphere(santa, 0.58, coat, 0, 1.72, sz + 0.03, { sy: 0.6, wseg: 18, hseg: 10 });
      // belt and buckle
      const belt = torus(santa, 0.78, 0.105, leather, 0, 2.2, sz, { rx: Math.PI / 2, rseg: 8, tseg: 32, cast: false });
      belt.scale.set(0.98, 0.9, 1);
      box(santa, 0.36, 0.3, 0.1, gold, 0, 2.2, sz - 0.79, { cast: false });
      box(santa, 0.24, 0.18, 0.11, leather, 0, 2.2, sz - 0.82, { cast: false });
      // gold star embroidered on the back of his coat
      const backStar = new THREE.Mesh(G.starGeometry(0.2, 0.09, 0.045), gold);
      backStar.position.set(0, 2.68, sz - 0.8);
      backStar.rotation.y = Math.PI;
      backStar.castShadow = false;
      santa.add(backStar);
      // white fur trim at the back vent
      box(santa, 0.36, 0.44, 0.08, creamSoft, 0, 2.02, sz - 0.74, { rx: 0.05, cast: false });

      // arms & gloves, reaching forward to the yoke
      for (const sd of [-1, 1]) {
        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.52, 6, 12), coat);
        upper.position.set(sd * 0.83, 2.65, sz - 0.08);
        upper.rotation.set(-0.82, 0, sd * -0.28);
        upper.castShadow = true;
        santa.add(upper);
        const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.44, 6, 12), coatDark);
        fore.position.set(sd * 0.64, 2.35, -1.72);
        fore.rotation.set(-1.06, 0, sd * -0.18);
        fore.castShadow = true;
        santa.add(fore);
        // fluffy cuff
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.085, 8, 18), creamSoft);
        cuff.position.set(sd * 0.58, 2.27, -1.48);
        cuff.rotation.x = Math.PI / 2 + 0.25;
        cuff.castShadow = false;
        santa.add(cuff);
        // glove on the yoke
        sphere(santa, 0.17, glove, sd * 0.38, 2.4, -1.5, { sy: 0.82, sz: 1.15, wseg: 14, hseg: 10 });
        sphere(santa, 0.085, glove, sd * 0.31, 2.33, -1.39, { wseg: 8, hseg: 6, cast: false });
      }
      // head (seen from behind!)
      const headY = 3.78;
      const headZ = sz - 0.03;
      sphere(santa, 0.56, skin, 0, headY, headZ, { sx: 1.0, sy: 1.04, sz: 0.96, wseg: 26, hseg: 20 });
      // neck
      sphere(santa, 0.37, skinDark, 0, 3.27, headZ + 0.03, { sy: 0.55, wseg: 14, hseg: 8, cast: false });
      // ears
      for (const sd of [-1, 1]) {
        sphere(santa, 0.17, skin, sd * 0.56, 3.72, headZ - 0.01, { sx: 0.58, sy: 1.0, sz: 0.78, wseg: 12, hseg: 9 });
        sphere(santa, 0.09, skinDark, sd * 0.61, 3.72, headZ - 0.02, { sx: 0.45, wseg: 8, hseg: 6, cast: false });
      }
      // fluffy white hair puffs around the back/sides under the hat
      const hairAngles = [1.5, 1.86, 2.22, 2.56, 4.05, 4.4, 4.76, 5.08];
      hairAngles.forEach((a, i) => {
        const rr = 0.52 + (i % 2) * 0.025;
        const x = Math.sin(a) * rr;
        const z = headZ + Math.cos(a) * rr * 0.9;
        sphere(santa, 0.12 + (i % 3) * 0.016, whiteHair, x, 3.86 + (i % 2) * 0.035, z, { sx: 1.04, sy: 0.92, sz: 0.8, wseg: 12, hseg: 8, cast: false });
      });
      // sideburns / beard curls framing the jaw
      for (const sd of [-1, 1]) {
        sphere(santa, 0.2, whiteHair, sd * 0.51, 3.47, headZ - 0.14, { sx: 0.9, sy: 1.16, sz: 0.9, wseg: 13, hseg: 9, cast: false });
        sphere(santa, 0.155, whiteHair, sd * 0.44, 3.25, headZ - 0.14, { sx: 0.82, sy: 1.16, sz: 0.82, wseg: 11, hseg: 8, cast: false });
        sphere(santa, 0.115, whiteHair, sd * 0.35, 3.12, headZ - 0.11, { wseg: 10, hseg: 7, cast: false });
        // sideburn in front of ear
        sphere(santa, 0.12, whiteHair, sd * 0.52, 3.7, headZ + 0.24, { sx: 0.8, sy: 1.2, sz: 0.8, wseg: 10, hseg: 7, cast: false });
      }
      // red scarf wrapped around the neck
      const scarfRing = torus(santa, 0.51, 0.14, hatMat, 0, 3.2, headZ - 0.04, { rx: Math.PI / 2, rseg: 9, tseg: 30, cast: false });
      scarfRing.scale.set(1.0, 0.92, 1);
      torus(santa, 0.52, 0.055, creamSoft, 0, 3.3, headZ - 0.04, { rx: Math.PI / 2, rseg: 6, tseg: 30, cast: false });

      // --- the big red hat, flopping backwards with a fat pom-pom ---
      const hatPts = [
        new THREE.Vector3(0, 4.13, headZ - 0.01),
        new THREE.Vector3(0.02, 4.58, headZ - 0.03),
        new THREE.Vector3(0.08, 5.02, headZ - 0.13),
        new THREE.Vector3(0.22, 5.4, headZ - 0.34),
        new THREE.Vector3(0.43, 5.67, headZ - 0.67),
        new THREE.Vector3(0.64, 5.77, headZ - 1.03),
        new THREE.Vector3(0.8, 5.68, headZ - 1.35),
      ];
      const hatGeo = makeTaperedTube(hatPts, [0.57, 0.53, 0.46, 0.37, 0.27, 0.18, 0.1], 26, 18);
      const hat = new THREE.Mesh(hatGeo, hatMat);
      hat.castShadow = true;
      santa.add(hat);
      // white fluffy brim
      const brim = torus(santa, 0.56, 0.165, creamSoft, 0, 4.15, headZ - 0.01, { rx: Math.PI / 2, rseg: 11, tseg: 34 });
      brim.scale.set(1.0, 0.98, 1);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * U.TAU;
        sphere(santa, 0.115 + (i % 2) * 0.025, whiteHair, Math.cos(a) * 0.58, 4.15 + (i % 2) * 0.025, headZ - 0.01 + Math.sin(a) * 0.58, { wseg: 10, hseg: 7, cast: false });
      }
      // pom-pom at the tip, with fluff
      const pomPos = hatPts[hatPts.length - 1];
      sphere(santa, 0.285, whiteHair, pomPos.x + 0.03, pomPos.y - 0.05, pomPos.z - 0.13, { wseg: 18, hseg: 14 });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57;
        sphere(santa, 0.135, whiteHair, pomPos.x + 0.03 + Math.cos(a) * 0.2, pomPos.y - 0.05 + Math.sin(a) * 0.17, pomPos.z - 0.13 + (i % 2) * 0.08, { wseg: 10, hseg: 7, cast: false });
      }

      // --- huge striped scarf streaming behind and to the left ---
      const scarfTex = U.canvasTexture(64, 512, (ctx, w, h) => {
        ctx.fillStyle = '#bb2c37';
        ctx.fillRect(0, 0, w, h);
        const grd = ctx.createLinearGradient(0, 0, w, 0);
        grd.addColorStop(0, 'rgba(0,0,0,0.18)');
        grd.addColorStop(0.35, 'rgba(255,255,255,0.13)');
        grd.addColorStop(0.7, 'rgba(0,0,0,0.02)');
        grd.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#f8e8ca';
        [0.17, 0.37, 0.56, 0.74].forEach((t) => {
          ctx.fillRect(0, h * t, w, 22);
          ctx.fillStyle = '#e7c478';
          ctx.fillRect(0, h * t + 22, w, 5);
          ctx.fillStyle = '#f8e8ca';
        });
        // tassels at the tail end
        ctx.fillStyle = '#f8e8ca';
        for (let i = 0; i < 5; i++) ctx.fillRect(i * 13 + 2, h - 32, 7, 32);
        ctx.fillStyle = 'rgba(139,24,34,0.5)';
        for (let i = 0; i < 5; i++) ctx.fillRect(i * 13 + 5, h - 32, 2, 32);
      });
      const scarfMat = new THREE.MeshStandardMaterial({
        map: scarfTex, side: THREE.DoubleSide, roughness: 0.8, metalness: 0,
        emissive: '#3d0d13', emissiveIntensity: 0.45,
      });
      this.scarfBase = [
        [0.28, 3.25, headZ - 0.38],
        [0.52, 3.2, headZ - 0.82],
        [0.82, 3.28, headZ - 1.26],
        [1.1, 3.48, headZ - 1.72],
        [1.32, 3.66, headZ - 2.24],
        [1.6, 3.74, headZ - 2.78],
        [1.92, 3.62, headZ - 3.28],
        [2.26, 3.4, headZ - 3.72],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      this.scarfSegs = 15;
      this.scarfWidth = 0.23;
      const scarfGeo = new THREE.BufferGeometry();
      const count = (this.scarfSegs + 1) * 2;
      scarfGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      scarfGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      scarfGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      const sIdx = [];
      for (let i = 0; i < this.scarfSegs; i++) {
        const a = i * 2;
        sIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      scarfGeo.setIndex(sIdx);
      this.scarfMesh = new THREE.Mesh(scarfGeo, scarfMat);
      this.scarfMesh.frustumCulled = false;
      this.scarfMesh.castShadow = true;
      santa.add(this.scarfMesh);
      this.updateScarf(0);

      // maybe the tiniest holly sprig on his hat band
      for (const sd of [-1, 1]) {
        sphere(santa, 0.075, new THREE.MeshStandardMaterial({ color: '#3f7c5c', roughness: 0.8 }), 0.33 + sd * 0.1, 4.49, headZ - 0.4, { sy: 0.55, sz: 1.4, wseg: 8, hseg: 6, cast: false, ry: 0.4 });
      }
      sphere(santa, 0.075, new THREE.MeshStandardMaterial({ color: '#d74349', roughness: 0.5 }), 0.36, 4.42, headZ - 0.46, { wseg: 8, hseg: 6, cast: false });

      // ---------- soft ground shadow ----------
      const shadowMat = new THREE.MeshBasicMaterial({
        map: T.softDisc, color: '#050814', transparent: true, opacity: 0.5, depthWrite: false,
        toneMapped: false, fog: false,
      });
      this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
      this.shadow.rotation.x = -Math.PI / 2;
      this.shadow.renderOrder = 6;
      this.shadow.frustumCulled = false;
      scene.add(this.shadow);

      this.group.updateMatrixWorld(true);
    }

    updateScarf(time) {
      const geo = this.scarfMesh.geometry;
      const pos = geo.attributes.position.array;
      const uv = geo.attributes.uv.array;
      const nor = geo.attributes.normal.array;
      const N = this.scarfSegs;
      const p = new THREE.Vector3();
      const pPrev = new THREE.Vector3();
      const pNext = new THREE.Vector3();
      const tang = new THREE.Vector3();
      const side = new THREE.Vector3();
      const up = new THREE.Vector3(0, 1, 0);
      const curve = new THREE.CatmullRomCurve3(this.scarfBase, false, 'catmullrom', 0.5);
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        curve.getPointAt(t, p);
        curve.getPointAt(Math.max(0, t - 0.02), pPrev);
        curve.getPointAt(Math.min(1, t + 0.02), pNext);
        tang.subVectors(pNext, pPrev).normalize();
        const wav = t * t;
        p.y += Math.sin(time * 6.8 - t * 7.4) * 0.12 * wav + Math.sin(time * 3.1 - t * 3.2) * 0.06;
        p.x += Math.sin(time * 4.7 - t * 5.2) * 0.15 * wav;
        p.z += Math.cos(time * 5.1 - t * 4.2) * 0.1 * wav;
        side.crossVectors(tang, up);
        if (side.lengthSq() < 0.001) side.set(1, 0, 0);
        side.normalize().multiplyScalar(this.scarfWidth * (1 - t * 0.28));
        const a = i * 2;
        pos[a * 3] = p.x - side.x;
        pos[a * 3 + 1] = p.y - side.y;
        pos[a * 3 + 2] = p.z - side.z;
        pos[(a + 1) * 3] = p.x + side.x;
        pos[(a + 1) * 3 + 1] = p.y + side.y;
        pos[(a + 1) * 3 + 2] = p.z + side.z;
        uv[a * 2] = 0; uv[a * 2 + 1] = 1 - t;
        uv[(a + 1) * 2] = 1; uv[(a + 1) * 2 + 1] = 1 - t;
        for (let k = 0; k < 2; k++) {
          nor[(a + k) * 3] = 0;
          nor[(a + k) * 3 + 1] = 0.92;
          nor[(a + k) * 3 + 2] = 0.38;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.uv.needsUpdate = true;
      geo.attributes.normal.needsUpdate = true;
    }

    setBayOpen(on) {
      this.bayTarget = on ? 1 : 0;
      if (on) this.bayHold = 0.46;
    }

    update(dt, time) {
      // props spin faster with throttle
      const spin = 22 + this.speedRatio * 17 + this.boost * 24;
      for (const p of this.props) {
        p.blades.rotation.z += dt * spin * p.dir;
        p.blur.material.opacity = 0.14 + this.speedRatio * 0.12 + this.boost * 0.12;
        p.blur.rotation.z -= dt * 3.4 * p.dir;
      }
      // bay
      if (this.bayHold > 0) {
        this.bayHold -= dt;
        if (this.bayHold <= 0) this.bayTarget = 0;
      }
      this.bayOpen = U.damp(this.bayOpen, this.bayTarget, this.bayTarget ? 15 : 7, dt);
      const open = U.clamp(this.bayOpen, 0, 1);
      this.doorL.rotation.z = -open * 1.28;
      this.doorR.rotation.z = open * 1.28;
      this.bayLightMat.opacity = open * 0.62;
      this.bayGlow.material.opacity = open * 0.7;
      // nav & beacon blink
      const blink = 0.52 + 0.48 * Math.pow(Math.max(0, Math.sin(time * 2.6)), 3);
      const beaconBlink = Math.pow(Math.max(0, Math.sin(time * 3.2 + 0.9)), 6);
      this.navLights.forEach((n, i) => {
        const v = i === 0 ? blink : 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(time * 2.6 + 1.7)), 3);
        n.gl.material.opacity = 0.3 + 0.65 * v;
        n.n.material.color.set(i === 0 ? '#ff665c' : '#7fffc3');
      });
      this.beaconGlow.material.opacity = 0.18 + 0.75 * beaconBlink;
      this.updateScarf(time);
    }

    getBayWorld() {
      this.group.updateMatrixWorld(true);
      return new THREE.Vector3(0, -1.38, 1.05).applyMatrix4(this.group.matrixWorld);
    }

    getWingtipWorld(side) {
      this.group.updateMatrixWorld(true);
      return new THREE.Vector3(side * 7.7, 0.62, -0.5).applyMatrix4(this.group.matrixWorld);
    }

    updateShadow(terrainHeight) {
      const x = this.group.position.x;
      const z = this.group.position.z;
      const ground = terrainHeight ? terrainHeight(x, z) : 0;
      this.shadow.position.set(x, ground + 0.2, z);
      const alt = Math.max(1, this.group.position.y - ground);
      const size = 8.5 + alt * 0.13;
      this.shadow.scale.set(size, size * 1.1, 1);
      this.shadow.material.opacity = U.clamp(0.56 - alt * 0.006, 0.17, 0.52);
    }
  }

  SB.Plane = Plane;
})();
