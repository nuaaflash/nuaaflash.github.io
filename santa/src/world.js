/* Santa Bomber — Mistletoe Hollow: sky, snowfields, village, markers and target logic. */
(function () {
  'use strict';
  const SB = (window.SB = window.SB || {});
  const U = SB.U;
  const G = SB.G;
  const D = SB.DATA;
  const UP = new THREE.Vector3(0, 1, 0);

  function terrainHeight(x, z) {
    const r = Math.hypot(x, z);
    const edge = U.smoothstep(108, 225, r);
    let h = edge * (7 + 7.8 * Math.sin(x * 0.031 + 1.15) + 5.6 * Math.cos(z * 0.038 - 0.35) + 2.8 * Math.sin((x + z) * 0.058));
    h += U.smoothstep(188, 330, r) * 26;
    return Math.max(0, h);
  }

  function distToSegment(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const len2 = vx * vx + vz * vz || 1;
    const t = U.clamp((wx * vx + wz * vz) / len2, 0, 1);
    return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
  }

  function createWorld(scene, T, M, renderer) {
    const root = new THREE.Group();
    root.name = 'world';
    scene.add(root);
    const staticRoot = new THREE.Group();
    staticRoot.name = 'village-static';
    root.add(staticRoot);
    const markerRoot = new THREE.Group();
    markerRoot.name = 'target-markers';
    root.add(markerRoot);
    const rng = U.mulberry32(12252025);
    const S = M.shared;

    // -----------------------------------------------------------------------
    // Atmosphere & lighting
    // -----------------------------------------------------------------------
    scene.fog = new THREE.Fog('#1a2450', 155, 640);

    const hemi = new THREE.HemisphereLight('#9fb9ff', '#35355e', 1.5);
    scene.add(hemi);

    const moonDir = new THREE.Vector3(-0.42, 0.62, 0.66).normalize();
    const moonLight = new THREE.DirectionalLight('#d3e0ff', 2.65);
    moonLight.position.copy(moonDir).multiplyScalar(240);
    moonLight.target.position.set(0, 0, 0);
    moonLight.castShadow = true;
    const shadowSize = document.documentElement.classList.contains('touch') ? 1024 : 2048;
    moonLight.shadow.mapSize.set(shadowSize, shadowSize);
    moonLight.shadow.camera.left = -132;
    moonLight.shadow.camera.right = 132;
    moonLight.shadow.camera.top = 132;
    moonLight.shadow.camera.bottom = -132;
    moonLight.shadow.camera.near = 40;
    moonLight.shadow.camera.far = 520;
    moonLight.shadow.bias = -0.00045;
    moonLight.shadow.normalBias = 0.045;
    moonLight.shadow.radius = 3;
    scene.add(moonLight);
    scene.add(moonLight.target);
    const warmFill = new THREE.DirectionalLight('#ff9b78', 0.55);
    warmFill.position.set(160, 60, -140);
    scene.add(warmFill);
    const ambient = new THREE.AmbientLight('#405182', 0.36);
    scene.add(ambient);

    // -----------------------------------------------------------------------
    // Sky dome (gradient + aurora), stars, moon
    // -----------------------------------------------------------------------
    const skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: [
        'varying vec3 vDir;',
        'void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vDir; uniform float uTime;',
        'float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }',
        'void main(){',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, -0.15, 1.0);',
        '  float az = atan(d.x, d.z);',
        '  vec3 zenith = vec3(0.008, 0.013, 0.048);',
        '  vec3 middle = vec3(0.032, 0.050, 0.145);',
        '  vec3 horizon = vec3(0.20, 0.14, 0.285);',
        '  vec3 col = mix(horizon, middle, smoothstep(-0.02, 0.30, h));',
        '  col = mix(col, zenith, smoothstep(0.22, 0.82, h));',
        '  // warm rose haze close to the horizon',
        '  float haze = exp(-max(h, 0.0) * 9.0);',
        '  col += vec3(0.30, 0.10, 0.145) * haze * (0.55 + 0.45 * sin(az * 1.8 + 0.8));',
        '  // slow, feathery aurora curtains',
        '  float bandA = exp(-pow((h - (0.255 + 0.075 * sin(az * 3.1 + 0.7) + 0.035 * sin(az * 7.0 - 0.8 + uTime * 0.07))) / 0.065, 2.0));',
        '  float bandB = exp(-pow((h - (0.395 + 0.05 * sin(az * 2.2 + 2.0 + uTime * 0.04))) / 0.05, 2.0));',
        '  float wave = sin(az * 14.0 + sin(az * 5.0 + uTime * 0.18) * 1.7 + uTime * 0.11);',
        '  float curtain = smoothstep(0.05, 0.9, 0.5 + 0.5 * wave);',
        '  float fade = smoothstep(0.06, 0.18, h) * (1.0 - smoothstep(0.5, 0.74, h));',
        '  vec3 aur = mix(vec3(0.14, 0.82, 0.54), vec3(0.22, 0.56, 0.92), 0.5 + 0.5 * sin(az * 4.0 + uTime * 0.05));',
        '  aur += vec3(0.28, 0.08, 0.36) * smoothstep(0.3, 0.7, sin(az * 3.0 + 0.9));',
        '  col += aur * (bandA * 0.62 + bandB * 0.38) * curtain * fade * 0.82;',
        '  // faint high-altitude haze streaks',
        '  float wisp = sin(az * 9.0 + h * 24.0 + uTime * 0.02) * 0.5 + 0.5;',
        '  col += vec3(0.04, 0.055, 0.12) * smoothstep(0.68, 0.98, wisp) * smoothstep(0.1, 0.55, h) * 0.5;',
        '  gl_FragColor = vec4(max(col, 0.0), 1.0);',
        '}',
      ].join('\n'),
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(820, 48, 28), skyMaterial);
    skyDome.renderOrder = -10;
    skyDome.frustumCulled = false;
    scene.add(skyDome);

    // stars
    const starCount = 760;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const starSize = new Float32Array(starCount);
    const starPhase = new Float32Array(starCount);
    const starRng = U.mulberry32(8201);
    const starPalette = [new THREE.Color('#e8efff'), new THREE.Color('#fff4d8'), new THREE.Color('#bfd4ff'), new THREE.Color('#ffe3ad')];
    for (let i = 0; i < starCount; i++) {
      const y = 0.055 + Math.pow(starRng(), 0.72) * 0.92;
      const a = starRng() * U.TAU;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const R = 640;
      starPos[i * 3] = Math.cos(a) * rr * R;
      starPos[i * 3 + 1] = y * R;
      starPos[i * 3 + 2] = Math.sin(a) * rr * R;
      const c = starPalette[Math.floor(starRng() * starPalette.length)];
      const bright = 0.55 + starRng() * 0.45;
      starCol[i * 3] = c.r * bright;
      starCol[i * 3 + 1] = c.g * bright;
      starCol[i * 3 + 2] = c.b * bright;
      starSize[i] = starRng() > 0.925 ? 2.8 + starRng() * 2.6 : 0.9 + starRng() * 1.8;
      starPhase[i] = starRng() * 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    const starMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: 1 } },
      vertexShader: [
        'attribute vec3 aColor; attribute float aSize; attribute float aPhase;',
        'varying vec3 vColor; varying float vTw; uniform float uTime; uniform float uPixelRatio;',
        'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;',
        ' float tw = 0.7 + 0.3 * sin(uTime * (0.55 + aPhase * 0.16) + aPhase * 10.0);',
        ' gl_PointSize = aSize * uPixelRatio * (0.82 + 0.32 * tw); vColor = aColor; vTw = tw; }',
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vColor; varying float vTw;',
        'void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d = length(p); if(d > 1.0) discard;',
        ' float core = exp(-d * d * 5.2); gl_FragColor = vec4(vColor, core * vTw); }',
      ].join('\n'),
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.frustumCulled = false;
    stars.renderOrder = -9;
    scene.add(stars);

    // moon + halo
    const moonMat = new THREE.SpriteMaterial({
      map: T.moon, color: '#fff5db', transparent: true, depthWrite: false, depthTest: true,
      fog: false, toneMapped: false,
    });
    const moon = new THREE.Sprite(moonMat);
    moon.position.set(-80, 162, 500);
    moon.scale.set(74, 74, 1);
    moon.renderOrder = -8;
    scene.add(moon);
    const moonHalo = G.glow(scene, '#ffe7af', -80, 162, 498, 240, 0.34, { renderOrder: -8.6 });
    moonHalo.material.depthTest = true;

    // -----------------------------------------------------------------------
    // Distant mountain ring
    // -----------------------------------------------------------------------
    const mountainRock = new THREE.MeshStandardMaterial({ color: '#1b2a52', roughness: 1, flatShading: true });
    const mountainSnow = new THREE.MeshStandardMaterial({ color: '#a9c2e8', roughness: 0.96, flatShading: true, emissive: '#2c4066', emissiveIntensity: 0.34 });
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * U.TAU + (rng() - 0.5) * 0.22;
      const rr = 330 + rng() * 90;
      const h = 66 + rng() * 68;
      const rad = 58 + rng() * 42;
      const x = Math.sin(a) * rr;
      const z = Math.cos(a) * rr;
      const peak = SB.Props.createMountain(rad, h, 400 + i * 7, mountainRock, mountainSnow);
      peak.position.set(x, terrainHeight(x, z) - 10, z);
      peak.rotation.y = rng() * Math.PI;
      staticRoot.add(peak);
    }
    // a few closer shoulders for depth
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * U.TAU + 0.4 + rng() * 0.2;
      const rr = 270 + rng() * 55;
      const h = 34 + rng() * 28;
      const x = Math.sin(a) * rr;
      const z = Math.cos(a) * rr;
      const peak = SB.Props.createMountain(42 + rng() * 22, h, 910 + i * 11, mountainRock, mountainSnow);
      peak.position.set(x, terrainHeight(x, z) - 8, z);
      peak.rotation.y = rng() * Math.PI;
      staticRoot.add(peak);
    }

    // -----------------------------------------------------------------------
    // Snowfield terrain
    // -----------------------------------------------------------------------
    const terrainGeo = new THREE.PlaneGeometry(720, 720, 112, 112);
    terrainGeo.rotateX(-Math.PI / 2);
    const tp = terrainGeo.attributes.position;
    const terrainColors = new Float32Array(tp.count * 3);
    const cLow = new THREE.Color('#b7cdef');
    const cHigh = new THREE.Color('#eff5ff');
    const cFar = new THREE.Color('#dbe8fb');
    const tmpColor = new THREE.Color();
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      const h = terrainHeight(x, z);
      tp.setY(i, h);
      const t = U.clamp(h / 44, 0, 1);
      tmpColor.copy(cLow).lerp(cHigh, 0.45 + t * 0.55);
      const n = 0.5 + 0.5 * Math.sin(x * 0.22 + Math.cos(z * 0.17) * 2.0);
      tmpColor.lerp(cFar, 0.16 + n * 0.18);
      terrainColors[i * 3] = tmpColor.r;
      terrainColors[i * 3 + 1] = tmpColor.g;
      terrainColors[i * 3 + 2] = tmpColor.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(terrainColors, 3));
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: T.snowNoise, vertexColors: true, roughness: 0.92, metalness: 0.0,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    terrain.name = 'snowfield';
    staticRoot.add(terrain);

    // ground sparkle points
    const glintCount = 340;
    const glintPos = new Float32Array(glintCount * 3);
    const glintCol = new Float32Array(glintCount * 3);
    const grng = U.mulberry32(900);
    for (let i = 0; i < glintCount; i++) {
      const rr = 8 + Math.sqrt(grng()) * 155;
      const a = grng() * U.TAU;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      glintPos[i * 3] = x;
      glintPos[i * 3 + 1] = terrainHeight(x, z) + 0.16 + grng() * 0.25;
      glintPos[i * 3 + 2] = z;
      const warm = grng() > 0.62;
      glintCol[i * 3] = warm ? 1.0 : 0.78;
      glintCol[i * 3 + 1] = warm ? 0.85 : 0.89;
      glintCol[i * 3 + 2] = warm ? 0.6 : 1.0;
    }
    const glintGeo = new THREE.BufferGeometry();
    glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
    glintGeo.setAttribute('color', new THREE.BufferAttribute(glintCol, 3));
    const glintMat = new THREE.PointsMaterial({
      size: 0.22, map: U.makeSparkTexture(), vertexColors: true, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
    });
    const glints = new THREE.Points(glintGeo, glintMat);
    glints.frustumCulled = false;
    glints.renderOrder = 7;
    root.add(glints);

    // -----------------------------------------------------------------------
    // Roads, plaza, frozen pond
    // -----------------------------------------------------------------------
    const pathMat = new THREE.MeshStandardMaterial({ map: T.path, roughness: 0.87, metalness: 0.0 });
    const roadEntrancePts = SB.ROAD_ENTRANCE.map((p) => new THREE.Vector3(p.x, 0, p.z));
    const roadCurve = new THREE.CatmullRomCurve3(roadEntrancePts, false, 'catmullrom', 0.45);
    const entranceRoad = new THREE.Mesh(U.makeRibbonGeometry(SB.ROAD_ENTRANCE, 5.6, 0.045, 14), pathMat);
    entranceRoad.receiveShadow = true;
    staticRoot.add(entranceRoad);

    const ringPts = [];
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * U.TAU;
      const rr = SB.RING_R + 1.1 * Math.sin(a * 3 + 0.6) + 0.7 * Math.cos(a * 2 - 0.3);
      ringPts.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr });
    }
    const ringRoad = new THREE.Mesh(U.makeRibbonGeometry(ringPts, 5.6, 0.043, 4), pathMat);
    ringRoad.receiveShadow = true;
    staticRoot.add(ringRoad);

    const connectorAngles = [2.62, 1.26, -0.08, -1.63, -2.9];
    const connectorSamples = [];
    connectorAngles.forEach((a, i) => {
      const pts = [];
      for (let j = 0; j <= 4; j++) {
        const rr = U.lerp(SB.PLAZA_R + 0.4, SB.RING_R + 0.5, j / 4);
        const ang = a + Math.sin(j * 1.7 + i * 2) * 0.06;
        pts.push({ x: Math.cos(ang) * rr, z: Math.sin(ang) * rr });
      }
      connectorSamples.push(pts);
      const mesh = new THREE.Mesh(U.makeRibbonGeometry(pts, 3.1, 0.049, 9), pathMat);
      mesh.receiveShadow = true;
      staticRoot.add(mesh);
    });

    const plazaMat = new THREE.MeshStandardMaterial({ map: T.plaza, roughness: 0.82, metalness: 0.02 });
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(SB.PLAZA_R, 72), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.054;
    plaza.receiveShadow = true;
    staticRoot.add(plaza);
    // soft outer snow bank of plaza
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * U.TAU + 0.15;
      const rr = SB.PLAZA_R + 1.3;
      G.sphere(staticRoot, 1, S.snowSoft, Math.cos(a) * rr, 0.04, Math.sin(a) * rr,
        { sx: 2.6 + (i % 3) * 0.5, sy: 0.38, sz: 1.35, ry: -a, wseg: 10, hseg: 6, cast: false });
    }

    // frozen pond with a snowy rim
    const pond = SB.POND;
    const pondIce = new THREE.Mesh(
      new THREE.CircleGeometry(1, 64),
      new THREE.MeshStandardMaterial({ map: T.ice, roughness: 0.15, metalness: 0.34, emissive: '#17365e', emissiveIntensity: 0.3 })
    );
    pondIce.rotation.x = -Math.PI / 2;
    pondIce.scale.set(pond.rx, pond.rz, 1);
    pondIce.position.set(pond.x, 0.062, pond.z);
    pondIce.receiveShadow = true;
    staticRoot.add(pondIce);
    const pondRim = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.12, 64),
      new THREE.MeshStandardMaterial({ color: '#e5f0ff', roughness: 0.8 })
    );
    pondRim.rotation.x = -Math.PI / 2;
    pondRim.scale.set(pond.rx + 0.2, pond.rz + 0.2, 1);
    pondRim.position.set(pond.x, 0.053, pond.z);
    pondRim.receiveShadow = true;
    staticRoot.add(pondRim);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * U.TAU;
      G.sphere(staticRoot, 1, S.snow, pond.x + Math.cos(a) * (pond.rx + 0.5), 0.08, pond.z + Math.sin(a) * (pond.rz + 0.5),
        { sx: 2.3 + (i % 3) * 0.5, sy: 0.42, sz: 1.5, ry: -a + 1.2, wseg: 9, hseg: 6, cast: false });
    }
    G.glow(root, '#9bd7ff', pond.x, 1.2, pond.z, 34, 0.16, { renderOrder: 7 });
    G.glow(root, '#c9efff', pond.x - 5, 0.7, pond.z + 2, 14, 0.22, { renderOrder: 7 });

    // -----------------------------------------------------------------------
    // Wish-list houses
    // -----------------------------------------------------------------------
    const targets = [];
    const flickers = [];
    const ambientHouses = [];
    const targetDefs = SB.TARGET_DEFS;

    // spokes from the ring road to each front porch
    targetDefs.forEach((def) => {
      const yaw = Math.atan2(-def.x, -def.z);
      const home = new THREE.Vector3(def.x, 0, def.z);
      const dir = new THREE.Vector3(-def.x, 0, -def.z).normalize();
      const cfg = SB.STYLE_CFG[def.style];
      const frontOffset = cfg.d / 2 + 2.85;
      const door = home.clone().addScaledVector(dir, frontOffset);
      const ringP = dir.clone().multiplyScalar(SB.RING_R + 0.8);
      const mid = ringP.clone().lerp(door, 0.52).add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.8));
      const path = new THREE.Mesh(U.makeRibbonGeometry([ringP, mid, door], 2.75, 0.05, 9), pathMat);
      path.receiveShadow = true;
      staticRoot.add(path);
    });

    targetDefs.forEach((def, index) => {
      const yaw = Math.atan2(-def.x, -def.z);
      const house = SB.createHouse({ style: def.style, target: true, T, M, def, seed: 100 + index });
      const home = new THREE.Vector3(def.x, 0, def.z);
      house.group.position.copy(home);
      house.group.rotation.y = yaw;
      staticRoot.add(house.group);
      const chimney = house.chimneyLocal.clone().applyAxisAngle(UP, yaw).add(home);
      const door = new THREE.Vector3(0, 0, house.frontZ + 2.75).applyAxisAngle(UP, yaw).add(home);
      const markerGroup = new THREE.Group();
      markerGroup.name = `marker-${def.id}`;
      markerRoot.add(markerGroup);

      // -- pillars of light --
      const beamColor = new THREE.Color('#ffd184');
      const beamUniforms = { uTime: { value: 0 }, uAlpha: { value: 1 }, uColor: { value: beamColor } };
      const beamMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        fog: false, toneMapped: false, uniforms: beamUniforms,
        vertexShader: [
          'varying vec2 vUv;',
          'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        ].join('\n'),
        fragmentShader: [
          'varying vec2 vUv; uniform float uTime; uniform float uAlpha; uniform vec3 uColor;',
          'void main(){',
          '  float along = smoothstep(0.0, 0.58, vUv.y);',
          '  float fl = 0.56 + 0.26 * sin(vUv.y * 24.0 - uTime * 2.2 + vUv.x * 12.566);',
          '  float edge = 0.75 + 0.25 * sin(vUv.x * 18.85 + uTime * 0.8);',
          '  float a = along * fl * edge * 0.36 * uAlpha;',
          '  gl_FragColor = vec4(uColor * 1.22, a);',
          '}',
        ].join('\n'),
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.9, 35, 16, 1, true), beamMat);
      beam.position.set(chimney.x, D.CHIMNEY_Y + 17.6, chimney.z);
      beam.renderOrder = 8;
      markerGroup.add(beam);

      const haloUniforms = { uTime: { value: 0 }, uAlpha: { value: 1 }, uColor: { value: new THREE.Color('#ffcb73') } };
      const haloMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        fog: false, toneMapped: false, uniforms: haloUniforms,
        vertexShader: beamMat.vertexShader,
        fragmentShader: [
          'varying vec2 vUv; uniform float uTime; uniform float uAlpha; uniform vec3 uColor;',
          'void main(){',
          '  float along = smoothstep(0.0, 0.55, vUv.y);',
          '  float fl = 0.55 + 0.25 * sin(vUv.y * 15.0 - uTime * 1.4 + vUv.x * 6.283);',
          '  float a = along * fl * 0.12 * uAlpha;',
          '  gl_FragColor = vec4(uColor, a);',
          '}',
        ].join('\n'),
      });
      const halo = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.1, 31, 16, 1, true), haloMat);
      halo.position.set(chimney.x, D.CHIMNEY_Y + 15.8, chimney.z);
      halo.renderOrder = 7;
      markerGroup.add(halo);

      // -- hovering target ring around the chimney mouth --
      const ringGroup = new THREE.Group();
      ringGroup.position.set(chimney.x, D.CHIMNEY_Y + 0.25, chimney.z);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd47f', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
      const ringMat2 = new THREE.MeshBasicMaterial({ color: '#ffe9ba', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.085, 8, 56), ringMat);
      ring.rotation.x = Math.PI / 2;
      ringGroup.add(ring);
      const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.035, 6, 56), ringMat2);
      ringOuter.rotation.x = Math.PI / 2;
      ringGroup.add(ringOuter);
      // four little diamonds around the ring
      for (let q = 0; q < 4; q++) {
        const a = q * Math.PI / 2 + Math.PI / 4;
        const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), ringMat2);
        d.position.set(Math.cos(a) * 2.72, 0, Math.sin(a) * 2.72);
        ringGroup.add(d);
      }
      pivotSpin(ringGroup);
      markerGroup.add(ringGroup);

      // -- floating present badge --
      const markerSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: T.marker, color: '#ffffff', transparent: true, depthWrite: false, depthTest: true,
        toneMapped: false, fog: false,
      }));
      const markerBaseY = 18.1;
      markerSprite.position.set(chimney.x, markerBaseY, chimney.z);
      markerSprite.scale.set(4.8, 6.0, 1);
      markerSprite.renderOrder = 13;
      markerGroup.add(markerSprite);
      const markerGlow = G.glow(markerGroup, '#ffca73', chimney.x, markerBaseY, chimney.z, 9.5, 0.34, { renderOrder: 9 });

      targets.push({
        id: def.id, index, def, yaw, home, house, chimney, door,
        delivered: false, deliveredAt: 0, smokeTimer: rng() * 0.4,
        phase: rng() * U.TAU,
        markerGroup, beam, halo, beamMat, haloMat, ringGroup, ringMat, ringMat2,
        markerSprite, markerGlow, markerBaseY, markerPos: new THREE.Vector3(chimney.x, markerBaseY, chimney.z),
        tagPos: new THREE.Vector3(chimney.x, markerBaseY + 4.3, chimney.z),
        celebration: house.celebration, pointLight: house.pointLight,
        frontZ: house.frontZ, wallTop: house.wallTop, roofH: house.roofH, w: house.w,
      });
    });

    // ambient cottages
    SB.AMBIENT_HOUSES.forEach((h, i) => {
      const yaw = Math.atan2(-h.x, -h.z) + (rng() - 0.5) * 0.3;
      const house = SB.createHouse({ style: h.style, target: false, T, M, seed: h.seed, scale: h.scale });
      house.group.position.set(h.x, 0, h.z);
      house.group.rotation.y = yaw;
      staticRoot.add(house.group);
      const top = house.chimneyLocal.clone().applyAxisAngle(UP, yaw).add(house.group.position);
      ambientHouses.push({ x: h.x, z: h.z, yaw, top, smokeTimer: rng() * 0.6 });
    });

    // -----------------------------------------------------------------------
    // Plaza centrepiece, snowman, cocoa stall, benches
    // -----------------------------------------------------------------------
    const giantTree = SB.Props.createGiantTree(T, M);
    staticRoot.add(giantTree);
    const treeLight = new THREE.PointLight('#ffc27a', 110, 42, 2);
    treeLight.position.set(0, 7.5, 3.5);
    root.add(treeLight);

    const snowman = SB.Props.createSnowman(M, 1.0);
    snowman.position.set(-13.4, 0.05, 12.6);
    snowman.rotation.y = 3.08;
    staticRoot.add(snowman);
    G.glow(root, '#ffce87', -13.4, 3.5, 14.2, 9, 0.2, { renderOrder: 8 });

    const cocoa = SB.Props.createCocoaStall(T, M);
    cocoa.position.set(14.4, 0.05, 11.2);
    cocoa.rotation.y = Math.PI + 0.12;
    staticRoot.add(cocoa);
    const cocoaLight = new THREE.PointLight('#ffb35e', 48, 22, 2);
    cocoaLight.position.set(12.8, 3.1, 10.5);
    root.add(cocoaLight);

    const benchA = SB.Props.createBench(M);
    benchA.position.set(-8.9, 0.055, 4.5);
    benchA.rotation.y = 2.25;
    staticRoot.add(benchA);
    const benchB = SB.Props.createBench(M);
    benchB.position.set(8.4, 0.055, 6.7);
    benchB.rotation.y = -2.42;
    staticRoot.add(benchB);

    // -----------------------------------------------------------------------
    // Welcome arch, lanterns and fences along the approach road
    // -----------------------------------------------------------------------
    let archT = 0.5;
    let bestArchDist = 1e9;
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const p = roadCurve.getPointAt(t);
      const d = Math.abs(p.z - SB.ARCH.z);
      if (d < bestArchDist) { bestArchDist = d; archT = t; }
    }
    const archPoint = roadCurve.getPointAt(archT);
    const archTangent = roadCurve.getTangentAt(archT).normalize();
    const archBack = archTangent.clone().multiplyScalar(-1);
    const arch = SB.Props.createArch(T, M);
    arch.position.set(archPoint.x, 0.03, archPoint.z);
    arch.rotation.y = Math.atan2(archBack.x, archBack.z);
    staticRoot.add(arch);
    const archLight = new THREE.PointLight('#ffc179', 36, 21, 2);
    archLight.position.set(archPoint.x, 5.3, archPoint.z - 2.0);
    root.add(archLight);

    // warm lanterns along the entrance + around the ring
    const addLampAt = (x, z, ry = 0) => {
      const lamp = SB.Props.createLamp(M);
      lamp.position.set(x, 0.03, z);
      lamp.rotation.y = ry;
      staticRoot.add(lamp);
      if (lamp.userData.glow) flickers.push({ s: lamp.userData.glow, base: 0.55, sp: 2.1 + rng() * 1.6, ph: rng() * 6 });
    };
    const roadLampTs = [0.1, 0.22, 0.33, 0.57, 0.69, 0.81];
    roadLampTs.forEach((t, i) => {
      const p = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(tan.z, 0, -tan.x);
      const sign = i % 2 ? 1 : -1;
      const x = p.x + side.x * 4.35 * sign;
      const z = p.z + side.z * 4.35 * sign;
      addLampAt(x, z, rng() * U.TAU);
    });
    const ringLampAngles = [0.42, 1.18, 1.92, 2.68, 3.35, 4.08, 4.82, 5.56];
    ringLampAngles.forEach((a, i) => {
      const rr = SB.RING_R - 4.6;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;
      addLampAt(x, z, rng() * U.TAU);
    });
    // a lonely lantern down by the pond
    addLampAt(-67.2, 29.6, 0.8);

    // fences along the approach (skipping the arch)
    const fenceRng = U.mulberry32(512);
    const fenceSamples = [];
    for (let i = 0; i <= 42; i++) {
      const t = 0.04 + (i / 42) * 0.92;
      const p = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      fenceSamples.push({ p, tan });
    }
    for (const sideSign of [-1, 1]) {
      let prev = null;
      for (let i = 0; i < fenceSamples.length; i++) {
        const { p, tan } = fenceSamples[i];
        const side = new THREE.Vector3(tan.z, 0, -tan.x).multiplyScalar(sideSign * 4.45);
        const x = p.x + side.x;
        const z = p.z + side.z;
        const nearArch = Math.abs(p.z - archPoint.z) < 6.5 && Math.abs(p.x - archPoint.x) < 9.5;
        if (nearArch) { prev = null; continue; }
        // post
        G.box(staticRoot, 0.17, 1.36, 0.17, S.wood, x, 0.69, z, { ry: Math.atan2(tan.x, tan.z) });
        G.box(staticRoot, 0.25, 0.1, 0.25, S.woodDark, x, 1.39, z, { cast: false });
        G.sphere(staticRoot, 0.2, S.snow, x, 1.47, z, { sy: 0.55, sx: 1.15, wseg: 8, hseg: 5, cast: false });
        if (prev) {
          const dx = x - prev.x;
          const dz = z - prev.z;
          const len = Math.hypot(dx, dz);
          const ry = Math.atan2(dx, dz);
          const mx = (x + prev.x) / 2;
          const mz = (z + prev.z) / 2;
          G.box(staticRoot, 0.145, 0.12, len, S.woodLight, mx, 0.56, mz, { ry, cast: false });
          G.box(staticRoot, 0.145, 0.12, len, S.woodLight, mx, 0.98, mz, { ry, cast: false });
        }
        prev = { x, z };
      }
    }
    // little snow drift along the fence
    for (let i = 0; i < 14; i++) {
      const t = 0.05 + rng() * 0.88;
      const p = roadCurve.getPointAt(t);
      for (const sg of [-1, 1]) {
        G.sphere(staticRoot, 1, S.snow, p.x + sg * (4.8 + rng() * 0.8), 0.06, p.z + (rng() - 0.5) * 2,
          { sx: 1.7 + rng() * 0.8, sy: 0.32, sz: 1.2 + rng() * 0.6, wseg: 9, hseg: 5, cast: false });
      }
    }

    // -----------------------------------------------------------------------
    // Snowy pine forest (instanced)
    // -----------------------------------------------------------------------
    const houseObstacles = [];
    targetDefs.forEach((d) => houseObstacles.push({ x: d.x, z: d.z, r: 14.2 }));
    SB.AMBIENT_HOUSES.forEach((h) => houseObstacles.push({ x: h.x, z: h.z, r: 11.4 }));
    const roadSamplePts = [];
    for (let i = 0; i <= 34; i++) roadSamplePts.push(roadCurve.getPointAt(i / 34));
    const connectorLines = connectorSamples.map((pts) => ({ a: pts[0], b: pts[pts.length - 1] }));
    function nearRoad(x, z, dist) {
      for (let i = 0; i < roadSamplePts.length; i++) {
        const p = roadSamplePts[i];
        if (Math.hypot(x - p.x, z - p.z) < dist) return true;
      }
      return false;
    }
    function inPond(x, z, margin = 1) {
      const dx = (x - pond.x) / (pond.rx + margin);
      const dz = (z - pond.z) / (pond.rz + margin);
      return dx * dx + dz * dz < 1;
    }
    function treeAllowed(x, z, inner) {
      const r = Math.hypot(x, z);
      if (r < 22.5) return false;
      if (Math.abs(r - SB.RING_R) < 7.2) return false;
      if (nearRoad(x, z, 8.4)) return false;
      if (inPond(x, z, 4.2)) return false;
      if (inner) {
        for (const c of connectorLines) if (distToSegment(x, z, c.a.x, c.a.z, c.b.x, c.b.z) < 4.6) return false;
      }
      for (const h of houseObstacles) {
        const lim = inner ? h.r : h.r - 1.5;
        if (Math.hypot(x - h.x, z - h.z) < lim) return false;
      }
      if (inner && Math.hypot(x - archPoint.x, z - archPoint.z) < 11) return false;
      return true;
    }
    const treeData = [];
    const trng = U.mulberry32(7777);
    let guard = 0;
    while (treeData.length < 28 && guard++ < 1600) {
      const a = trng() * U.TAU;
      const r = trng() > 0.62 ? 24 + trng() * 14 : 54 + trng() * 44;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!treeAllowed(x, z, true)) continue;
      if (treeData.some((t) => Math.hypot(t.x - x, t.z - z) < 5.4)) continue;
      treeData.push({ x, z, s: 0.78 + trng() * 0.62, rot: trng() * U.TAU, inner: true });
    }
    guard = 0;
    while (treeData.length < 168 && guard++ < 3200) {
      const a = trng() * U.TAU;
      const r = 104 + Math.pow(trng(), 0.8) * 104;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!treeAllowed(x, z, false)) continue;
      if (treeData.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue;
      treeData.push({ x, z, s: 1.0 + trng() * 0.7, rot: trng() * U.TAU, inner: false });
    }
    const tierDefs = [
      { y: 2.15, h: 3.2, r: 2.35 },
      { y: 3.74, h: 3.0, r: 2.05 },
      { y: 5.22, h: 2.8, r: 1.68 },
      { y: 6.52, h: 2.48, r: 1.3 },
    ];
    const pineMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true });
    const pineSnowMat = new THREE.MeshStandardMaterial({ color: '#edf5ff', roughness: 0.9, flatShading: true });
    const pineGeo = new THREE.ConeGeometry(1, 1, 8);
    const pineColors = ['#1d4e3c', '#255a45', '#2d634a', '#1a4537', '#31694f'];
    const dummy = new THREE.Object3D();
    const pcolor = new THREE.Color();
    tierDefs.forEach((tier, ti) => {
      const inst = new THREE.InstancedMesh(pineGeo, pineMat, treeData.length);
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.frustumCulled = false;
      const snowInst = new THREE.InstancedMesh(pineGeo, pineSnowMat, treeData.length);
      snowInst.castShadow = true;
      snowInst.receiveShadow = true;
      snowInst.frustumCulled = false;
      const capH = tier.h * 0.53;
      const capR = tier.r * 0.54;
      treeData.forEach((tree, i) => {
        const baseY = terrainHeight(tree.x, tree.z) - 0.05;
        dummy.position.set(tree.x, baseY + tier.y * tree.s, tree.z);
        dummy.rotation.set(0, tree.rot + ti * 0.4, 0);
        dummy.scale.set(tier.r * tree.s, tier.h * tree.s, tier.r * tree.s);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        pcolor.set(pineColors[(i + ti) % pineColors.length]);
        inst.setColorAt(i, pcolor);
        const capApex = tier.y + tier.h / 2;
        dummy.position.set(tree.x, baseY + (capApex - capH / 2 + 0.025) * tree.s, tree.z);
        dummy.scale.set(capR * tree.s, capH * tree.s, capR * tree.s);
        dummy.updateMatrix();
        snowInst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.instanceColor.needsUpdate = true;
      snowInst.instanceMatrix.needsUpdate = true;
      staticRoot.add(inst);
      staticRoot.add(snowInst);
    });
    // trunks
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.28, 1, 7), S.trunk, treeData.length);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    trunkInst.frustumCulled = false;
    treeData.forEach((tree, i) => {
      const baseY = terrainHeight(tree.x, tree.z) - 0.05;
      dummy.position.set(tree.x, baseY + 1.02 * tree.s, tree.z);
      dummy.rotation.set(0, tree.rot, 0);
      dummy.scale.set(tree.s, 2.15 * tree.s, tree.s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    staticRoot.add(trunkInst);

    // ---------------------------------------------------------------
    // Snow drifts & twinkling lamps
    // ---------------------------------------------------------------
    for (let i = 0; i < 26; i++) {
      const a = trng() * U.TAU;
      const r = 20 + trng() * 80;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(r - SB.RING_R) < 4) continue;
      if (inPond(x, z, 2)) continue;
      if (houseObstacles.some((h) => Math.hypot(x - h.x, z - h.z) < h.r - 3)) continue;
      G.sphere(staticRoot, 1, S.snow, x, 0.06, z, {
        sx: 1.5 + trng() * 2.2, sy: 0.22 + trng() * 0.22, sz: 1.0 + trng() * 1.7, ry: trng() * 3,
        wseg: 9, hseg: 5, cast: false,
      });
    }

    // make the whole village static geometry cheap
    const merged = U.mergeStatic(staticRoot);
    root.updateMatrixWorld(true);

    // -----------------------------------------------------------------------
    // World API + animation
    // -----------------------------------------------------------------------
    let showcase = true;
    let lockedId = null;
    let ambientSmokeTimer = 0;
    const LIGHT_ON = 68;
    const treeGlows = giantTree.userData.glows || [];

    // start in festive showcase mode (title screen)
    targets.forEach((t) => {
      t.markerGroup.visible = false;
      if (t.celebration) t.celebration.visible = true;
      if (t.pointLight) t.pointLight.intensity = LIGHT_ON;
    });

    const api = {
      root, staticRoot, markerRoot, targets, ambientHouses,
      targetDefs, skyDome, stars, moon, moonHalo, terrain, giantTree, snowman, cocoa,
      arch, archPoint, moonLight, hemi, treeLight, cocoaLight, archLight,
      get showcase() { return showcase; },
      get lockedId() { return lockedId; },
      mergedBuckets: merged,

      resetTargets() {
        showcase = false;
        lockedId = null;
        ambientSmokeTimer = 0;
        targets.forEach((t) => {
          t.delivered = false;
          t.deliveredAt = 0;
          t.smokeTimer = Math.random() * 0.4;
          t.markerGroup.visible = true;
          t.markerGroup.scale.setScalar(1);
          t.beamMat.uniforms.uAlpha.value = 1;
          t.haloMat.uniforms.uAlpha.value = 1;
          t.ringGroup.visible = true;
          t.markerSprite.visible = true;
          t.markerGlow.visible = true;
          t.markerSprite.material.color.set('#ffffff');
          t.markerSprite.scale.set(4.8, 6.0, 1);
          t.celebration && (t.celebration.visible = false);
          t.pointLight && (t.pointLight.intensity = 0);
        });
      },

      setShowcase(on) {
        showcase = !!on;
        if (showcase) {
          lockedId = null;
          targets.forEach((t) => {
            t.delivered = false;
            t.markerGroup.visible = false;
            t.celebration && (t.celebration.visible = true);
            t.pointLight && (t.pointLight.intensity = LIGHT_ON);
          });
        }
      },

      setLocked(id) {
        if (lockedId === id) return;
        lockedId = id;
        targets.forEach((t) => {
          if (!t.delivered) t.markerSprite.material.color.set(t.id === id ? '#d3ffe7' : '#ffffff');
        });
      },

      deliver(target, time) {
        if (!target || target.delivered) return false;
        target.delivered = true;
        target.deliveredAt = time;
        target.smokeTimer = 0;
        target.ringGroup.visible = false;
        target.markerSprite.visible = false;
        target.markerGlow.visible = false;
        if (target.celebration) target.celebration.visible = true;
        return true;
      },

      pendingTargets() {
        return targets.filter((t) => !t.delivered);
      },

      nearestPending(pos) {
        let best = null;
        let bd = 1e9;
        for (const t of targets) {
          if (t.delivered) continue;
          const d = Math.hypot(t.chimney.x - pos.x, t.chimney.z - pos.z);
          if (d < bd) { bd = d; best = t; }
        }
        return best ? { target: best, distance: bd } : null;
      },

      setViewport(pixelHeight, pixelRatio) {
        starMat.uniforms.uPixelRatio.value = pixelRatio;
      },

      update(dt, time, fx) {
        skyMaterial.uniforms.uTime.value = time;
        starMat.uniforms.uTime.value = time;

        // flickering lantern halos
        for (const f of flickers) {
          if (!f.s) continue;
          f.s.material.opacity = f.base * (0.86 + 0.14 * Math.sin(time * f.sp + f.ph));
        }
        for (const g of treeGlows) {
          if (!g.s) continue;
          if (Array.isArray(g.base)) g.s.scale.set(g.base[0] * (0.96 + 0.06 * Math.sin(time * 1.3 + g.phase)), g.base[1] * (0.96 + 0.06 * Math.sin(time * 1.3 + g.phase)), 1);
          else g.s.scale.setScalar(g.base * (0.95 + 0.07 * Math.sin(time * 1.5 + g.phase)));
        }
        treeLight.intensity = 104 + Math.sin(time * 2.3) * 10;
        if (giantTree.userData.fairyLights) giantTree.userData.fairyLights.material.opacity = 0.85 + 0.13 * Math.sin(time * 2.4);

        for (const t of targets) {
          if (showcase) {
            t.markerGroup.visible = false;
            if (t.celebration) t.celebration.visible = true;
            if (t.pointLight) t.pointLight.intensity = U.damp(t.pointLight.intensity, LIGHT_ON, 2.4, dt);
            t.smokeTimer -= dt;
            if (t.smokeTimer <= 0) {
              t.smokeTimer = 0.32 + Math.random() * 0.22;
              if (fx) fx.smoke.emit(new THREE.Vector3(t.chimney.x, D.CHIMNEY_Y + 0.35, t.chimney.z), { size: 1.25, alpha: 0.22, life: 3.0, vy: 1.05 });
            }
            continue;
          }
          if (t.delivered) {
            const age = time - t.deliveredAt;
            const fade = 1 - U.clamp(age / 1.15, 0, 1);
            t.beamMat.uniforms.uTime.value = time;
            t.haloMat.uniforms.uTime.value = time;
            t.beamMat.uniforms.uAlpha.value = fade;
            t.haloMat.uniforms.uAlpha.value = fade * 0.9;
            if (age > 1.18) t.markerGroup.visible = false;
            if (t.celebration) t.celebration.visible = true;
            if (t.pointLight) t.pointLight.intensity = U.damp(t.pointLight.intensity, LIGHT_ON, 2.6, dt);
            t.smokeTimer -= dt;
            if (t.smokeTimer <= 0) {
              t.smokeTimer = 0.3 + Math.random() * 0.22;
              if (fx) fx.smoke.emit(new THREE.Vector3(t.chimney.x, D.CHIMNEY_Y + 0.35, t.chimney.z), { size: 1.15, alpha: 0.23, life: 3.0, vy: 1.0 });
            }
            // cosy pulse on the celebration glow sprites
            const dyn = t.celebration && t.celebration.userData.dynamic;
            if (dyn) {
              dyn.glows.forEach((g, gi) => {
                const pulse = 0.9 + 0.1 * Math.sin(time * 2.1 + gi * 1.7 + t.index);
                g.s.material.opacity = Math.min(1, g.baseOpacity * pulse);
              });
            }
          } else {
            t.markerGroup.visible = true;
            t.beamMat.uniforms.uTime.value = time;
            t.haloMat.uniforms.uTime.value = time;
            t.beamMat.uniforms.uAlpha.value = 1;
            t.haloMat.uniforms.uAlpha.value = 1;
            const bob = Math.sin(time * 1.75 + t.phase) * 0.48;
            const locked = lockedId === t.id;
            t.markerSprite.position.y = t.markerBaseY + bob;
            t.markerGlow.position.y = t.markerBaseY + bob;
            const sc = locked ? 1.14 + 0.04 * Math.sin(time * 7.0) : 1 + 0.03 * Math.sin(time * 2.2 + t.phase);
            t.markerSprite.scale.set(4.8 * sc, 6.0 * sc, 1);
            t.markerGlow.material.opacity = (locked ? 0.56 : 0.34) + 0.06 * Math.sin(time * 2.6 + t.phase);
            t.markerGlow.scale.setScalar((locked ? 12.2 : 9.5) * (0.96 + 0.05 * Math.sin(time * 2.2 + t.phase)));
            t.ringGroup.rotation.y = time * 0.55 + t.phase;
            const ringPulse = 1 + 0.055 * Math.sin(time * 3.1 + t.phase);
            t.ringGroup.scale.setScalar(ringPulse);
            t.ringMat.opacity = 0.82 + 0.14 * Math.sin(time * 3.6 + t.phase);
            t.ringMat2.opacity = 0.38 + 0.12 * Math.sin(time * 2.1 + t.phase);
            t.markerSprite.material.color.set(locked ? '#d5ffe8' : '#ffffff');
            t.celebration && (t.celebration.visible = false);
            if (t.pointLight) t.pointLight.intensity = U.damp(t.pointLight.intensity, 0, 4.5, dt);
          }
        }

        // smoke from the background cottages
        if (fx && ambientHouses.length) {
          ambientSmokeTimer -= dt;
          if (ambientSmokeTimer <= 0) {
            ambientSmokeTimer = 0.32 + Math.random() * 0.35;
            const h = ambientHouses[Math.floor(Math.random() * ambientHouses.length)];
            fx.smoke.emit(new THREE.Vector3(h.top.x, h.top.y, h.top.z), { size: 1.0, alpha: 0.15, life: 3.6, vy: 0.85 });
          }
        }
      },
    };

    // stash base opacities for celebration glows (used for gentle pulsing)
    targets.forEach((t) => {
      if (t.celebration && t.celebration.userData.dynamic) {
        t.celebration.userData.dynamic.glows.forEach((g) => { g.baseOpacity = g.s.material.opacity; });
      }
    });

    return api;
  }

  // tiny marker helper to avoid extra lookups
  function pivotSpin(group) { group.userData.spin = true; }

  SB.terrainHeight = terrainHeight;
  SB.createWorld = createWorld;
})();
