/* Santa Bomber — flight, bombing, clock, HUD, cameras, radar and the whole evening. */
(function () {
  'use strict';
  const SB = window.SB;
  const U = SB.U;
  const D = SB.DATA;
  const G = SB.G;
  const audio = SB.audio;
  const TAU = U.TAU;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const UP = new THREE.Vector3(0, 1, 0);
  const BEST_KEY = 'santa-bomber-best-v1';

  const els = {
    scene: $('#scene'), title: $('#title-screen'), loading: $('#loading'), hud: $('#hud'),
    start: $('#btn-start'), howtoBtn: $('#btn-howto'), howto: $('#howto-modal'), howtoStart: $('#howto-start'),
    pause: $('#pause-modal'), pauseDelivered: $('#pause-delivered'), pauseScore: $('#pause-score'), pauseTime: $('#pause-time'),
    resume: $('#btn-resume'), restart: $('#btn-restart'), quit: $('#btn-quit'), pauseBtn: $('#btn-pause'),
    countdown: $('#countdown'), countNum: $('#countdown-number'), countSub: $('#countdown-sub'),
    countKicker: $('.countdown-kicker'),
    result: $('#result-modal'), resultKicker: $('#result-kicker'), resultDate: $('#result-date'),
    resultTitle: $('#result-title'), resultSub: $('#result-sub'), resultGrade: $('#result-grade'),
    resultGradeLabel: $('#result-grade-label'), resultStars: $('#result-stars'), resultScore: $('#result-score'),
    resultBestText: $('#result-best-text'), newBest: $('#new-best'), resultDelivered: $('#result-delivered'),
    resultCombo: $('#result-combo'), resultAcc: $('#result-acc'), resultTime: $('#result-time'),
    receiptBase: $('#receipt-base'), receiptTimeNote: $('#receipt-time-note'), receiptTime: $('#receipt-time'),
    receiptComplete: $('#receipt-complete'), receiptTotal: $('#receipt-total'), resultTip: $('#result-tip'),
    again: $('#btn-again'), againText: $('#btn-again-text'), hangar: $('#btn-hangar'),
    pips: $('#hud-pips'), delivered: $('#hud-delivered'), nextDot: $('#hud-next-dot'), nextName: $('#hud-next-name'),
    nextDist: $('#hud-next-dist'), timer: $('#hud-timer'), timerFill: $('#hud-timer-fill'), timerNote: $('#hud-timer-note'),
    timerCard: $('.timer-card'), combo: $('#hud-combo'), comboX: $('#hud-combo-x'), comboNext: $('#hud-combo-next'),
    score: $('#hud-score'), best: $('#hud-best'), acc: $('#hud-acc'), speed: $('#hud-speed'), alt: $('#hud-alt'),
    tags: $('#target-tags'), aimHint: $('#aim-hint'), aimText: $('#aim-text'), aimSub: $('#aim-sub'), aimKey: $('.aim-key em'),
    warning: $('#warning'), callout: $('#callout'), popups: $('#popups'),
    radar: $('#radar'), confetti: $('#confetti'), bestTitle: $('#best-score-title'),
    touch: $('#touch-controls'), stick: $('#touch-stick'), knob: $('#touch-knob'), touchAim: $('#touch-aim'),
    touchAimText: $('#touch-aim-text'), drop: $('#touch-drop'), dropSub: $('#touch-drop-sub'),
    boost: $('#touch-boost'), camTouch: $('#btn-cam-touch'), rotate: $('#rotate-hint'), rotateOk: $('#rotate-ok'),
  };

  let renderer, scene, camera, world, plane, fx, textures, mats;
  let bestScore = 0;
  try { bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch {}

  const S = {
    phase: 'loading',
    time: 0,
    countdown: 3,
    countNum: 3,
    countdownPlayed: false,
    goOverlay: 0,
    overtime: 0,
    ending: { to: 'won', timer: 0 },
    round: null,
    keys: { up: false, down: false, left: false, right: false, boost: false },
    touch: { active: false, x: 0, y: 0, boost: false, pointerId: null },
    dropRequested: false,
    cooldown: 0,
    shake: 0,
    camMode: 0,
    autoIdx: 1,
    aim: { pred: null, locked: false, target: null, error: Infinity, lockedId: null },
    warningTimer: 0,
    warningSoft: false,
    warningText: '',
    howtoOpen: false,
    result: null,
    confetti: [],
    fireworksLeft: 0,
    fireworkTimer: 0,
    camReady: false,
    lastTimerSec: -1,
    lastAccText: '',
    lastNextName: '',
    lastTimeBonusKey: -1,
    failsafe: 0,
  };

  const flight = {
    pos: new THREE.Vector3(D.START_X, D.START_ALT, D.START_Z),
    yaw: 0, pitch: 0, bank: 0, speed: 8, boost: 0,
    forward: new THREE.Vector3(0, 0, 1),
  };
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const camQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();
  const tmpV2 = new THREE.Vector3();
  const tmpV3 = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  const CAM = {
    game0: { off: new THREE.Vector3(-7.5, 7.6, -14.5), look: new THREE.Vector3(-2.8, 2.7, 8.8), fov: 60, lerp: 7.2 },
    game1: { off: new THREE.Vector3(-3.0, 9.6, -22.5), look: new THREE.Vector3(-0.8, 2.5, 8.5), fov: 54, lerp: 5.6 },
    title: { off: new THREE.Vector3(11.5, 8.8, -20.5), look: new THREE.Vector3(2.2, 2.9, 8.2), fov: 56, lerp: 4.2 },
    result: { off: new THREE.Vector3(7.5, 8.6, -19.0), look: new THREE.Vector3(1.4, 2.8, 8.0), fov: 57, lerp: 2.7 },
  };
  const AUTO_POINTS = [
    { x: -5, z: -168, alt: 33 }, { x: 12, z: -108, alt: 35 }, { x: 44, z: -62, alt: 36 },
    { x: 84, z: -36, alt: 35 }, { x: 107, z: 10, alt: 34 }, { x: 92, z: 58, alt: 34 },
    { x: 48, z: 90, alt: 35 }, { x: -8, z: 98, alt: 36 }, { x: -62, z: 79, alt: 36 },
    { x: -97, z: 38, alt: 35 }, { x: -100, z: -12, alt: 35 }, { x: -76, z: -58, alt: 34 },
    { x: -42, z: -88, alt: 35 }, { x: -16, z: -126, alt: 34 },
  ];
  const GOLD = new THREE.Color('#ffd47f');
  const MINT = new THREE.Color('#a4f5cf');
  const LOCK_CAPTURE = 6.0;
  const LOCK_RELEASE = 9.5;
  const isTouchUI = () => document.documentElement.classList.contains('touch');
  const isCompactUI = () => document.documentElement.classList.contains('compact');
  function pixelRatioForDevice() { return Math.min(window.devicePixelRatio || 1, isTouchUI() ? 1.4 : 1.75); }
  let portraitOK = false;
  let rotatePaused = false;

  function ratingFor(error) {
    return error <= 1.0 ? 'perfect' : error <= 2.6 ? 'great' : 'good';
  }

  let aim = null;
  let round = null;
  let giftPool = [];
  let activeGifts = [];
  let targetTags = new Map();
  let calloutTimer = null;
  let lastFrame = performance.now();
  let confettiDrawn = false;

  // -------------------------------------------------------------------------
  // small helpers
  // -------------------------------------------------------------------------
  function fmtTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function setBodyState(s) { document.body.dataset.state = s; }
  function isPlayingPhase() { return S.phase === 'playing' || S.phase === 'overtime'; }
  function clearKeys() {
    S.keys.up = S.keys.down = S.keys.left = S.keys.right = S.keys.boost = false;
    S.dropRequested = false;
    S.touch.x = 0; S.touch.y = 0; S.touch.active = false; S.touch.boost = false; S.touch.pointerId = null;
    if (els.knob) els.knob.style.transform = '';
    if (els.stick) els.stick.classList.remove('is-active');
    if (els.boost) els.boost.classList.remove('is-held');
    if (els.drop) els.drop.classList.remove('is-pressed');
  }
  function newRound() {
    return {
      timeLeft: D.ROUND_TIME, score: 0, shownScore: 0, combo: 0, maxCombo: 0, delivered: 0, drops: 0, hits: 0,
      misses: 0, timeBonus: 0, completeBonus: 0, finalScore: 0, remainingAtFinish: 0, elapsed: 0,
      startTime: 0, bestBefore: bestScore, newBest: false, deliveredIds: new Set(), lastTickSec: null,
    };
  }
  function setBestUI() {
    if (els.bestTitle) els.bestTitle.textContent = bestScore > 0 ? `${U.fmt(bestScore)} 分` : '等第一位飞行员';
    if (els.best) els.best.textContent = U.fmt(bestScore);
  }
  function saveBest(score) {
    if (score <= bestScore) return false;
    bestScore = score;
    try { localStorage.setItem(BEST_KEY, String(score)); } catch {}
    setBestUI();
    return true;
  }
  function refreshMuteUI() {
    document.body.classList.toggle('is-muted', audio.muted);
    $$('.js-sound').forEach((b) => b.setAttribute('aria-pressed', String(audio.muted)));
  }
  function syncAudioMode() {
    if (!audio.ready) return;
    const p = S.phase;
    const mode = p === 'title' ? 'title' : p === 'countdown' ? 'countdown' : p === 'playing' || p === 'overtime' ? 'playing' : p === 'paused' ? 'paused' : 'result';
    audio.setMode(mode);
  }
  async function unlockAudio() {
    try {
      await audio.unlock();
      refreshMuteUI();
      syncAudioMode();
    } catch {}
  }
  function toggleSound() {
    unlockAudio().then(() => {
      audio.toggleMute();
      refreshMuteUI();
      if (!audio.muted) audio.click();
    });
  }

  // -------------------------------------------------------------------------
  // renderer, scene, build
  // -------------------------------------------------------------------------
  function setupRenderer() {
    renderer = new THREE.WebGLRenderer({ canvas: els.scene, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
    renderer.setPixelRatio(pixelRatioForDevice());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.07;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1229');
    camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.2, 1800);
    camera.position.set(0, 40, -190);
    camera.lookAt(0, 15, -100);
  }

  function buildAim() {
    const group = new THREE.Group();
    group.name = 'aim-reticle';
    group.visible = false;
    group.renderOrder = 16;
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd47f', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    const outerMat = new THREE.MeshBasicMaterial({ color: '#ffe3a6', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.085, 8, 72), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const outer = new THREE.Mesh(new THREE.TorusGeometry(2.95, 0.03, 6, 72), outerMat);
    outer.rotation.x = Math.PI / 2;
    group.add(outer);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const d = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), outerMat);
      d.position.set(Math.cos(a) * 2.95, 0, Math.sin(a) * 2.95);
      group.add(d);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.36), ringMat);
      tick.position.set(Math.cos(a) * 2.08, 0, Math.sin(a) * 2.08);
      tick.rotation.y = -a + Math.PI / 2;
      group.add(tick);
    }
    const center = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), ringMat);
    center.rotation.x = -Math.PI / 2;
    group.add(center);
    const glow = G.glow(group, '#ffd27a', 0, 0.05, 0, 10.5, 0.28, { renderOrder: 9 });
    scene.add(group);

    const N = 24;
    const trajGeo = new THREE.BufferGeometry();
    trajGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const trajMat = new THREE.PointsMaterial({
      map: U.makeSparkTexture(), color: '#ffe2a4', size: 0.32, transparent: true, opacity: 0.78,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
    });
    const traj = new THREE.Points(trajGeo, trajMat);
    traj.frustumCulled = false;
    traj.renderOrder = 14;
    traj.visible = false;
    scene.add(traj);
    aim = { group, ring, outer, ringMat, outerMat, glow, traj, trajMat, N };
  }

  function buildGifts() {
    const keys = ['red', 'green', 'gold', 'cream', 'blue', 'pink'];
    const ribbons = ['ribbonGold', 'ribbonCream', 'ribbonRed', 'ribbonGreen'];
    for (let i = 0; i < 12; i++) {
      const mesh = SB.Props.createGiftBox(mats, {
        body: keys[i % keys.length], ribbon: ribbons[i % ribbons.length], w: 0.95, h: 0.8, d: 0.92,
      });
      mesh.scale.setScalar(1.42);
      mesh.visible = false;
      mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
      const glow = G.glow(mesh, '#ffd17f', 0, 0.55, 0, 3.6, 0.6, { renderOrder: 11 });
      glow.userData.noMerge = true;
      scene.add(mesh);
      giftPool.push({ mesh, glow, active: false, state: 'fall', pos: new THREE.Vector3(), prev: new THREE.Vector3(), vel: new THREE.Vector3(), homing: null, aimError: Infinity, rating: 'good', trailColor: '#ffd77a', trailTimer: 0, spin: 0, enterStart: new THREE.Vector3(), target: null, enterT: 0, accent: '#ffd77a' });
    }
  }

  function createTargetUI() {
    targetTags = new Map();
    els.pips.innerHTML = '';
    world.targets.forEach((t) => {
      const pip = document.createElement('span');
      pip.className = 'pip';
      pip.title = t.def.name;
      els.pips.appendChild(pip);
      t.ui = { pip };
      const el = document.createElement('div');
      el.className = 'target-tag';
      el.style.setProperty('--tag-accent', t.def.accent || '#ffd47f');
      el.innerHTML = '<span class="tag-pin"></span><span class="tag-name"></span><span class="tag-dist"></span>';
      el.querySelector('.tag-name').textContent = t.def.name;
      els.tags.appendChild(el);
      targetTags.set(t.id, { el, dist: el.querySelector('.tag-dist'), visible: false });
    });
  }

  // -------------------------------------------------------------------------
  // flight & cameras
  // -------------------------------------------------------------------------
  function applyPlaneTransform(time, bob = true) {
    plane.group.position.copy(flight.pos);
    if (bob) plane.group.position.y += Math.sin(time * 2.15) * 0.065;
    plane.group.rotation.set(-flight.pitch, flight.yaw, -flight.bank);
    plane.group.updateMatrixWorld(true);
  }

  function computeForward() {
    const cp = Math.cos(flight.pitch);
    flight.forward.set(Math.sin(flight.yaw) * cp, Math.sin(flight.pitch), Math.cos(flight.yaw) * cp);
  }

  function showWarning(text, time = 0.7, soft = false) {
    if (!text) return;
    if (S.warningText !== text || S.warningTimer <= 0.1) {
      S.warningText = text;
      els.warning.textContent = '✦  ' + text;
    }
    S.warningTimer = Math.max(S.warningTimer, time);
    S.warningSoft = soft;
    els.warning.classList.toggle('soft', soft);
    els.warning.classList.add('is-visible');
  }

  function stepFlight(dt, input = {}) {
    const turn = input.turn || 0;
    const boostOn = !!input.boost;
    const targetSpeed = input.speed != null ? input.speed : boostOn ? D.BOOST_SPEED : D.CRUISE_SPEED;
    flight.boost = U.damp(flight.boost, boostOn ? 1 : 0, 4.0, dt);
    flight.speed = U.damp(flight.speed, targetSpeed, boostOn ? 2.6 : 1.9, dt);
    if (input.pitchIn == null) flight.pitch = U.damp(flight.pitch, 0, 2.2, dt);
    else flight.pitch = U.damp(flight.pitch, input.pitchIn * 0.47, 3.0, dt);
    flight.yaw += turn * 1.07 * dt * (boostOn ? 0.86 : 1.0);
    flight.bank = U.damp(flight.bank, turn * 0.58, 4.9, dt);
    computeForward();
    flight.pos.addScaledVector(flight.forward, flight.speed * dt);

    // soft ceiling & floor
    if (flight.pos.y < D.MIN_ALT) {
      flight.pos.y = D.MIN_ALT;
      if (flight.pitch < 0.04) flight.pitch = U.damp(flight.pitch, 0.1, 7, dt);
      if (input.warnings !== false) showWarning('高度过低 · 自动拉起，别让圣诞老人擦到屋顶', 0.65, false);
    } else if (flight.pos.y > D.MAX_ALT) {
      flight.pos.y = D.MAX_ALT;
      if (flight.pitch > 0) flight.pitch = U.damp(flight.pitch, 0, 7, dt);
      if (input.warnings !== false) showWarning('已到达升限 · 慢慢飞，烟囱不会跑', 0.65, true);
    }

    // soft village boundary
    const rr = Math.hypot(flight.pos.x, flight.pos.z);
    if (rr > D.BOUNDARY_R - 25) {
      if (input.warnings !== false) showWarning('已接近空域边界 · 跟着金色灯塔飞回村庄', 0.45, true);
    }
    if (rr > D.BOUNDARY_R - 11) {
      const desired = Math.atan2(-flight.pos.x, -flight.pos.z);
      const strength = U.smoothstep(D.BOUNDARY_R - 11, D.BOUNDARY_R, rr);
      flight.yaw = U.dampAngle(flight.yaw, desired, 1.75 * strength, dt);
      if (rr > D.BOUNDARY_R) {
        const sc = D.BOUNDARY_R / rr;
        flight.pos.x *= sc;
        flight.pos.z *= sc;
        flight.bank = U.damp(flight.bank, 0.35, 2.2, dt);
        if (input.warnings !== false) showWarning('已到达空域边界 · 自动引导返航', 0.6, false);
      }
    }
  }

  function nearestAutoIndex() {
    let best = 0, bd = 1e9;
    AUTO_POINTS.forEach((p, i) => {
      const d = Math.hypot(flight.pos.x - p.x, flight.pos.z - p.z);
      if (d < bd) { bd = d; best = i; }
    });
    return (best + 1) % AUTO_POINTS.length;
  }

  function autoPilot(dt, opts = {}) {
    const speed = opts.speed || 23;
    let p = AUTO_POINTS[S.autoIdx % AUTO_POINTS.length];
    let dx = p.x - flight.pos.x;
    let dz = p.z - flight.pos.z;
    if (Math.hypot(dx, dz) < 25) {
      S.autoIdx = (S.autoIdx + 1) % AUTO_POINTS.length;
      p = AUTO_POINTS[S.autoIdx];
      dx = p.x - flight.pos.x;
      dz = p.z - flight.pos.z;
    }
    const desired = Math.atan2(dx, dz);
    const delta = U.angleDelta(flight.yaw, desired);
    flight.yaw = U.dampAngle(flight.yaw, desired, 1.35, dt);
    flight.bank = U.damp(flight.bank, clamp(delta * 1.25, -0.56, 0.56), 3.2, dt);
    flight.pitch = U.damp(flight.pitch, clamp(((p.alt || 35) - flight.pos.y) * 0.022, -0.16, 0.16), 1.9, dt);
    flight.speed = U.damp(flight.speed, speed, 1.5, dt);
    flight.boost = U.damp(flight.boost, 0, 4, dt);
    computeForward();
    flight.pos.addScaledVector(flight.forward, flight.speed * dt);
    // keep autopilot safely inside the village bowl
    const rr = Math.hypot(flight.pos.x, flight.pos.z);
    if (rr > 132) {
      const k = 132 / rr;
      flight.pos.x *= k;
      flight.pos.z *= k;
    }
    flight.pos.y = clamp(flight.pos.y, 28, 42);
  }

  function resetFlightToStart() {
    flight.pos.set(D.START_X, D.START_ALT, D.START_Z);
    flight.yaw = 0; flight.pitch = 0; flight.bank = 0; flight.speed = 8; flight.boost = 0;
    computeForward();
    S.camMode = 0;
    S.shake = 0;
    S.autoIdx = 1;
    plane.group.scale.setScalar(0.86);
    plane.setBayOpen(false);
    plane.bayOpen = 0; plane.bayTarget = 0; plane.bayHold = 0;
    applyPlaneTransform(S.time, false);
    updateCamera(0, 'game0', true);
    plane.updateShadow(SB.terrainHeight);
  }

  function initTitleFlight() {
    flight.pos.set(-5, 34, -168);
    flight.yaw = Math.atan2(12 - (-5), -108 - (-168));
    flight.pitch = 0.02; flight.bank = 0.14; flight.speed = 22; flight.boost = 0;
    computeForward();
    S.autoIdx = 1;
    S.shake = 0;
    plane.group.scale.setScalar(0.86);
    applyPlaneTransform(S.time, false);
    updateCamera(0, 'title', true);
    plane.updateShadow(SB.terrainHeight);
  }

  function updateCamera(dt, mode, snap = false) {
    const cfg = CAM[mode] || CAM.game0;
    camQ.setFromAxisAngle(UP, flight.yaw);
    const ideal = tmpV.copy(cfg.off).applyQuaternion(camQ).add(flight.pos);
    ideal.y += Math.sin(flight.pitch) * 1.4;
    ideal.y = Math.max(ideal.y, 4.5);
    const lookLocal = tmpV2.copy(cfg.look);
    lookLocal.y += Math.sin(flight.pitch) * 4.2;
    lookLocal.applyQuaternion(camQ).add(flight.pos);
    if (snap || !S.camReady) {
      camPos.copy(ideal);
      camLook.copy(lookLocal);
      S.camReady = true;
      camera.fov = cfg.fov + (isPlayingPhase() ? flight.boost * 4.5 : 0);
    } else {
      camPos.lerp(ideal, 1 - Math.exp(-dt * cfg.lerp));
      camLook.lerp(lookLocal, 1 - Math.exp(-dt * cfg.lerp * 1.35));
      camera.fov = U.damp(camera.fov, cfg.fov + (isPlayingPhase() ? flight.boost * 4.5 : 0), 3.2, dt);
    }
    camera.position.copy(camPos);
    camera.up.set(0, 1, 0);
    camera.lookAt(camLook);
    camera.rotateZ(-flight.bank * 0.105);
    if (S.shake > 0.001) {
      const sh = S.shake;
      camera.position.x += Math.sin(S.time * 87.3) * 0.14 * sh;
      camera.position.y += Math.cos(S.time * 71.1) * 0.11 * sh;
      camera.rotateZ(Math.sin(S.time * 63.0) * 0.006 * sh);
      S.shake = Math.max(0, S.shake - dt * 2.6);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  // -------------------------------------------------------------------------
  // bombing, gift physics, scoring
  // -------------------------------------------------------------------------
  function predictImpact(origin, vx, vy, vz, targetY) {
    const dy = origin.y - targetY;
    if (dy <= 0.25) return null;
    const disc = vy * vy + 2 * D.GRAVITY * dy;
    if (disc < 0) return null;
    const t = (vy + Math.sqrt(disc)) / D.GRAVITY;
    if (!isFinite(t) || t < 0.06) return null;
    return { t, x: origin.x + vx * t, z: origin.z + vz * t };
  }

  function resetAimState() {
    if (aim) {
      aim.group.visible = false;
      aim.traj.visible = false;
      aim.trajMat.opacity = 0.78;
    }
    S.aim = { pred: null, locked: false, target: null, error: Infinity, lockedId: null };
    world.setLocked(null);
    setAimHint(null);
  }

  function setAimHint(lockedTarget) {
    const locked = !!lockedTarget;
    if (lockedTarget) {
      els.aimHint.classList.add('is-locked');
      els.aimHint.classList.remove('is-aiming');
      els.aimText.textContent = `已锁定 · ${lockedTarget.def.name}`;
      els.aimSub.textContent = isTouchUI() ? '稳住机身，点右下角「投弹」送进烟囱' : '稳住机身，按空格把礼物送进烟囱';
      els.aimKey.textContent = '立即投放';
    } else {
      els.aimHint.classList.remove('is-locked');
      els.aimHint.classList.add('is-aiming');
      els.aimText.textContent = '把空投准星套在烟囱口';
      els.aimSub.textContent = '靠近烟囱口，光环会变绿并自动锁定';
      els.aimKey.textContent = '投放礼物';
    }
    if (els.touchAim) els.touchAim.classList.toggle('is-locked', locked);
    if (els.touchAimText) els.touchAimText.textContent = locked ? `已锁定 · ${lockedTarget.def.name}` : '对准烟囱口 · 光环变绿即锁定';
    if (els.drop) els.drop.classList.toggle('is-locked', locked);
    if (els.dropSub) els.dropSub.textContent = locked ? '稳住机身 · 投弹' : '对准光环再松手';
  }

  function updateAim(time, dt) {
    if (!isPlayingPhase()) return;
    plane.group.updateMatrixWorld(true);
    const origin = plane.getBayWorld();
    const vx = flight.forward.x * flight.speed;
    const vy = flight.forward.y * flight.speed - 1.6;
    const vz = flight.forward.z * flight.speed;
    const pred = predictImpact(origin, vx, vy, vz, D.CHIMNEY_Y);
    let target = null;
    let error = Infinity;
    if (pred) {
      for (const t of world.targets) {
        if (t.delivered) continue;
        const d = Math.hypot(t.chimney.x - pred.x, t.chimney.z - pred.z);
        if (d < error) { error = d; target = t; }
      }
    }
    let locked = false;
    // Magnetic capture with a little hysteresis: once the sight has settled on a
    // chimney, it stays locked while you line up the shot. The dropped gift then
    // glides the last few metres into the chimney.
    if (pred && S.aim.lockedId) {
      const prev = world.targets.find((t) => t.id === S.aim.lockedId && !t.delivered);
      if (prev) {
        const d = Math.hypot(prev.chimney.x - pred.x, prev.chimney.z - pred.z);
        if (d <= LOCK_RELEASE) { target = prev; error = d; locked = true; }
      }
    }
    if (!locked && target && error <= LOCK_CAPTURE) locked = true;
    const newId = locked ? target.id : null;
    if (newId !== S.aim.lockedId) {
      if (newId) audio.lock();
      world.setLocked(newId);
      setAimHint(newId ? target : null);
    }
    S.aim = { pred, locked, target: locked ? target : null, error, lockedId: newId };

    if (!pred) {
      aim.group.visible = false;
      aim.traj.visible = false;
      return;
    }
    const col = tmpColor.copy(GOLD);
    if (locked) col.lerp(MINT, 1);
    aim.ringMat.color.copy(col);
    aim.outerMat.color.copy(col);
    aim.trajMat.color.copy(col);
    aim.glow.material.color.copy(col);
    const aimX = locked ? target.chimney.x : pred.x;
    const aimZ = locked ? target.chimney.z : pred.z;
    aim.group.visible = true;
    aim.group.position.set(aimX, D.CHIMNEY_Y + 0.45, aimZ);
    aim.group.rotation.y = time * 0.58;
    const scale = (locked ? 1.065 : 1) + 0.032 * Math.sin(time * (locked ? 5.2 : 3.2));
    aim.group.scale.setScalar(scale);
    aim.ringMat.opacity = locked ? 0.98 : 0.84 + 0.12 * Math.sin(time * 3.3);
    aim.outerMat.opacity = locked ? 0.62 : 0.38 + 0.12 * Math.sin(time * 2.2);
    aim.glow.material.opacity = locked ? 0.52 : 0.27 + 0.05 * Math.sin(time * 2.7);
    // predicted trajectory
    const pos = aim.traj.geometry.attributes.position.array;
    const tEnd = pred.t;
    for (let i = 0; i < aim.N; i++) {
      const f = i / (aim.N - 1);
      const tt = tEnd * f;
      if (locked) {
        const e = U.easeInOut(f);
        pos[i * 3] = U.lerp(origin.x, target.chimney.x, e);
        pos[i * 3 + 1] = U.lerp(origin.y + vy * tt - 0.5 * D.GRAVITY * tt * tt, D.CHIMNEY_Y + 0.45, f * f * (3 - 2 * f));
        pos[i * 3 + 2] = U.lerp(origin.z, target.chimney.z, e);
      } else {
        pos[i * 3] = origin.x + vx * tt;
        pos[i * 3 + 1] = origin.y + vy * tt - 0.5 * D.GRAVITY * tt * tt;
        pos[i * 3 + 2] = origin.z + vz * tt;
      }
    }
    aim.traj.geometry.attributes.position.needsUpdate = true;
    aim.traj.visible = true;
    aim.trajMat.opacity = locked ? 0.95 : 0.66;
  }

  function acquireGift() {
    let g = giftPool.find((x) => !x.active);
    if (!g) return null;
    g.active = true;
    g.state = 'fall';
    g.mesh.visible = true;
    g.mesh.scale.setScalar(1.42);
    g.mesh.rotation.set(0, Math.random() * TAU, 0);
    g.homing = null;
    g.target = null;
    g.aimError = Infinity;
    g.rating = 'good';
    g.trailTimer = 0;
    g.spin = (Math.random() - 0.5) * 2.6;
    g.trailColor = ['#ffd77a', '#ffb16d', '#fff1c9', '#ff8e82'][Math.floor(Math.random() * 4)];
    g.glow.material.opacity = 0.55;
    return g;
  }

  function deactivateGift(g) {
    g.active = false;
    g.mesh.visible = false;
    const i = activeGifts.indexOf(g);
    if (i >= 0) activeGifts.splice(i, 1);
  }

  function clearGifts() {
    for (const g of activeGifts.slice()) deactivateGift(g);
    activeGifts = [];
  }

  function attemptDrop() {
    if (S.cooldown > 0 || !isPlayingPhase() || S.phase !== 'playing') return;
    const g = acquireGift();
    if (!g) return;
    plane.group.updateMatrixWorld(true);
    const origin = plane.getBayWorld();
    const vx = flight.forward.x * flight.speed;
    const vy = flight.forward.y * flight.speed - 1.6;
    const vz = flight.forward.z * flight.speed;
    g.pos.copy(origin);
    g.prev.copy(origin);
    g.vel.set(vx, vy, vz);
    g.mesh.position.copy(origin);
    g.mesh.visible = true;
    g.mesh.scale.setScalar(1.42);
    g.glow.material.opacity = 0.55;
    activeGifts.push(g);
    S.cooldown = D.DROP_COOLDOWN;
    round.drops += 1;
    plane.setBayOpen(true);
    audio.drop();
    S.shake = Math.max(S.shake, 0.22);
    fx.sparkles.burst(origin.clone().add(new THREE.Vector3(0, -0.2, 0)), {
      count: 9, colors: ['#ffd77a', '#fff5dc'], speedMin: 0.4, speedMax: 2.1, up: 0.3,
      radius: 0.7, gravity: -0.3, drag: 1.6, lifeMin: 0.25, lifeMax: 0.65, sizeMin: 0.16, sizeMax: 0.34,
    });
    if (S.aim.locked && S.aim.target && !S.aim.target.delivered) {
      g.homing = S.aim.target;
      g.aimError = S.aim.error;
      g.accent = S.aim.target.def.accent || '#ffd77a';
      g.rating = ratingFor(g.aimError);
    }
    updateHud(true);
  }

  function registerMiss(g, pos, kind) {
    if (!g.active) return;
    const hadCombo = round.combo;
    round.combo = 0;
    round.misses += 1;
    fx.missPuff(pos, g.accent || '#ffd77a');
    audio.miss(kind);
    S.shake = Math.max(S.shake, 0.34);
    if (kind === 'full') {
      showCallout({ tone: 'miss', kicker: 'ALREADY FILLED', title: '这座烟囱已经装满啦', sub: hadCombo > 1 ? '连击中断 · 下一座还空着' : '换一座还空着的烟囱试试', duration: 1600 });
    } else {
      showCallout({ tone: 'miss', kicker: 'MISSED THE CHIMNEY', title: '哎呀，落空了', sub: hadCombo > 1 ? '连击中断 · 下一发重新来过' : '别急，把准星移到烟囱口再松手', duration: 1500 });
    }
    deactivateGift(g);
    updateComboUI();
    updateHud(true);
  }

  function registerHit(g, target, crossingPos) {
    if (!g.active || target.delivered) {
      if (g.active) registerMiss(g, crossingPos, 'full');
      return;
    }
    const error = g.homing === target ? g.aimError : Math.hypot(crossingPos.x - target.chimney.x, crossingPos.z - target.chimney.z);
    const rating = g.homing === target ? g.rating : ratingFor(error);
    deactivateGift(g);
    for (const o of activeGifts) if (o.homing === target) o.homing = null;
    world.deliver(target, S.time);
    round.combo += 1;
    round.maxCombo = Math.max(round.maxCombo, round.combo);
    round.hits += 1;
    round.delivered += 1;
    round.deliveredIds.add(target.id);
    const mult = Math.min(5, round.combo);
    const bonus = rating === 'perfect' ? 100 : rating === 'great' ? 60 : 20;
    const pts = (100 + bonus) * mult;
    round.score += pts;
    round.timeLeft += D.TIME_BONUS_PER_HIT;
    target.ui.pip.classList.add('is-done');
    fx.hitBurst(target.chimney, target.def.accent);
    audio.hit(rating, round.combo);
    S.shake = Math.max(S.shake, 0.82);
    const kicker = rating === 'perfect' ? 'PERFECT DROP' : rating === 'great' ? 'GREAT DROP' : 'NICE DROP';
    const title = rating === 'perfect' ? '正中烟囱！' : rating === 'great' ? '漂亮入囱！' : '稳稳送达！';
    const label = rating === 'perfect' ? '完美入囱' : rating === 'great' ? '漂亮入囱' : '稳稳送达';
    showCallout({
      tone: rating === 'perfect' ? 'perfect' : rating === 'great' ? 'great' : 'good',
      kicker, title, points: `+${U.fmt(pts)}`,
      extra: round.combo >= 2 ? `连击 ×${mult}` : null,
      sub: `${target.def.name} 的灯亮起来了 · +2 秒`,
      duration: 1900,
    });
    addFloatScore(target.chimney, pts, label + (round.combo >= 2 ? ` · ×${mult}` : ''));
    addFloatTime('+2s', '时间奖励');
    audio.timeBonus();
    bumpScore();
    updateComboUI(true);
    updateHud(true);
    if (round.delivered >= world.targets.length) triggerWin();
  }

  function triggerWin() {
    if (S.phase !== 'playing' && S.phase !== 'overtime') return;
    round.remainingAtFinish = Math.max(0, round.timeLeft);
    round.timeBonus = Math.floor(round.remainingAtFinish) * D.TIME_SCORE;
    round.completeBonus = D.COMPLETE_BONUS;
    round.finalScore = round.score + round.timeBonus + round.completeBonus;
    round.elapsed = S.time - round.startTime;
    clearAimAndInputs();
    clearGifts();
    S.phase = 'ending';
    S.ending = { to: 'won', timer: 1.35 };
    setBodyState('ending');
    S.goOverlay = 0;
    els.countdown.classList.add('is-hidden');
    els.countdown.classList.remove('is-go');
    showCallout({
      tone: 'complete', kicker: 'ALL EIGHT CHIMNEYS LIT', title: '全部送达！',
      points: `+${U.fmt(round.timeBonus + round.completeBonus)}`,
      extra: '时间奖励 + 全数送达',
      sub: 'Mistletoe Hollow 的平安夜，被稳稳接住了。',
      duration: 2400,
    });
    audio.setMode('result');
    updateHud(true);
  }

  function triggerOvertime() {
    if (S.phase !== 'playing') return;
    round.timeLeft = 0;
    S.phase = 'overtime';
    S.overtime = 1.05;
    setBodyState('overtime');
    resetAimState();
    S.dropRequested = false;
    showCallout({ tone: 'miss', kicker: "TIME'S UP", title: '时间到！', sub: '让还在空中的礼物，再飞一会儿…', duration: 1700 });
    audio.tick(true);
    updateHud(true);
  }

  function triggerLose() {
    if (S.phase !== 'overtime' && S.phase !== 'playing') return;
    round.timeBonus = 0;
    round.completeBonus = 0;
    round.finalScore = round.score;
    round.remainingAtFinish = 0;
    round.elapsed = S.time - round.startTime;
    clearAimAndInputs();
    clearGifts();
    S.phase = 'ending';
    S.ending = { to: 'lost', timer: 0.8 };
    setBodyState('ending');
    audio.setMode('result');
  }

  function clearAimAndInputs() {
    clearKeys();
    S.dropRequested = false;
    resetAimState();
    S.warningTimer = 0;
    els.warning.classList.remove('is-visible');
    hideTargetTags();
  }

  function updateGifts(dt) {
    const scoring = isPlayingPhase();
    for (let i = activeGifts.length - 1; i >= 0; i--) {
      const g = activeGifts[i];
      if (!g.active) continue;
      if (g.state === 'entering') {
        g.enterT += dt;
        const k = clamp(g.enterT / 0.34, 0, 1);
        const e = 1 - Math.pow(1 - k, 3);
        g.mesh.position.set(
          U.lerp(g.enterStart.x, g.target.chimney.x, e),
          U.lerp(g.enterStart.y, g.target.chimney.y - 0.9, e),
          U.lerp(g.enterStart.z, g.target.chimney.z, e)
        );
        g.mesh.scale.setScalar(U.lerp(1.42, 0.2, e));
        g.mesh.rotation.y += dt * 8;
        g.glow.material.opacity = (1 - k) * 0.5;
        if (k >= 1) deactivateGift(g);
        continue;
      }
      g.prev.copy(g.pos);
      g.vel.y -= D.GRAVITY * dt;
      if (g.homing && !g.homing.delivered) {
        const dy = g.pos.y - D.CHIMNEY_Y;
        if (dy > 0.3) {
          const disc = Math.max(0, g.vel.y * g.vel.y + 2 * D.GRAVITY * dy);
          const tRem = (g.vel.y + Math.sqrt(disc)) / D.GRAVITY;
          if (tRem > 0.12) {
            const wantX = (g.homing.chimney.x - g.pos.x) / tRem;
            const wantZ = (g.homing.chimney.z - g.pos.z) / tRem;
            const k = 1 - Math.exp(-dt * 5.6);
            g.vel.x += (wantX - g.vel.x) * k;
            g.vel.z += (wantZ - g.vel.z) * k;
          }
        } else if (g.homing.delivered) {
          g.homing = null;
        }
      }
      g.pos.addScaledVector(g.vel, dt);
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.y += dt * 1.6;
      g.mesh.rotation.z += g.spin * dt;
      g.trailTimer += dt;
      if (g.trailTimer > 0.035) {
        g.trailTimer = 0;
        fx.giftTrail(tmpV.copy(g.pos).add(tmpV2.set(0, 0.45, 0)), g.trailColor);
      }
      // crossing the chimney-top plane
      if (g.prev.y > D.CHIMNEY_Y && g.pos.y <= D.CHIMNEY_Y) {
        let hitTarget = null;
        let cross = tmpV3;
        if (g.homing && !g.homing.delivered) {
          hitTarget = g.homing;
          cross.copy(hitTarget.chimney);
        } else {
          const alpha = clamp((g.prev.y - D.CHIMNEY_Y) / Math.max(0.0001, g.prev.y - g.pos.y), 0, 1);
          const cx = U.lerp(g.prev.x, g.pos.x, alpha);
          const cz = U.lerp(g.prev.z, g.pos.z, alpha);
          let best = null, bd = 1e9;
          for (const t of world.targets) {
            const d = Math.hypot(t.chimney.x - cx, t.chimney.z - cz);
            if (d < bd) { bd = d; best = t; }
          }
          if (best && bd <= D.HIT_RADIUS) {
            if (best.delivered) {
              if (scoring) {
                cross.set(best.chimney.x, D.CHIMNEY_Y, best.chimney.z);
                registerMiss(g, cross, 'full');
                continue;
              }
            } else {
              hitTarget = best;
              cross.set(cx, D.CHIMNEY_Y, cz);
            }
          }
        }
        if (hitTarget) {
          if (scoring) {
            registerHit(g, hitTarget, cross);
          } else {
            deactivateGift(g);
          }
          continue;
        }
      }
      // roof / ground contact makes a soft snow puff
      let missAt = null;
      if (g.pos.y < D.CHIMNEY_Y) {
        for (const t of world.targets) {
          if (Math.hypot(g.pos.x - t.home.x, g.pos.z - t.home.z) < 8.0 && g.pos.y <= 10.0) {
            missAt = new THREE.Vector3(g.pos.x, Math.max(g.pos.y, 8.8), g.pos.z);
            break;
          }
        }
      }
      const ground = SB.terrainHeight(g.pos.x, g.pos.z) + 0.28;
      if (!missAt && g.pos.y <= ground) missAt = new THREE.Vector3(g.pos.x, ground + 0.15, g.pos.z);
      if (missAt || g.pos.y < -8) {
        if (scoring) registerMiss(g, missAt || g.pos, 'ground');
        else deactivateGift(g);
      }
    }
  }

  // -------------------------------------------------------------------------
  // callouts, popups, HUD, combat text
  // -------------------------------------------------------------------------
  function showCallout(opts) {
    const el = els.callout;
    el.className = 'callout';
    void el.offsetWidth;
    let html = `<div class="callout-kicker">${opts.kicker || ''}</div><div class="callout-title">${opts.title || ''}</div>`;
    if (opts.points || opts.extra) {
      html += `<div class="callout-points">${opts.points || ''}${opts.extra ? `<small>${opts.extra}</small>` : ''}</div>`;
    }
    if (opts.sub) html += `<div class="callout-sub">${opts.sub}</div>`;
    el.innerHTML = html;
    el.classList.add('tone-' + (opts.tone || 'good'), 'is-show');
    els.tags.classList.add('is-suppressed');
    if (calloutTimer) clearTimeout(calloutTimer);
    calloutTimer = setTimeout(() => {
      el.classList.remove('is-show');
      els.tags.classList.remove('is-suppressed');
    }, opts.duration || 1900);
  }

  function hideCallout() {
    if (calloutTimer) clearTimeout(calloutTimer);
    els.callout.className = 'callout';
    els.tags.classList.remove('is-suppressed');
  }

  function projectToScreen(vec3) {
    tmpV.copy(vec3).project(camera);
    return { x: (tmpV.x * 0.5 + 0.5) * window.innerWidth, y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight, z: tmpV.z };
  }

  function addFloatScore(worldPos, pts, label) {
    const p = projectToScreen(worldPos.clone().add(new THREE.Vector3(0, 1.8, 0)));
    const el = document.createElement('div');
    el.className = 'float-score';
    el.innerHTML = `+${U.fmt(pts)}<span>${label}</span>`;
    const compact = isCompactUI();
    const x = clamp(p.x, compact ? 48 : 92, window.innerWidth - (compact ? 48 : 92));
    const y = clamp(p.y, compact ? 96 : 150, window.innerHeight - (compact ? 116 : 210));
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    els.popups.appendChild(el);
    setTimeout(() => el.remove(), 1450);
  }

  function addFloatTime(text, label) {
    const el = document.createElement('div');
    el.className = 'float-score is-time';
    el.innerHTML = `${text}<span>${label}</span>`;
    const compact = isCompactUI();
    el.style.left = compact ? '50%' : (window.innerWidth / 2 + 166) + 'px';
    el.style.top = compact ? '84px' : '72px';
    els.popups.appendChild(el);
    setTimeout(() => el.remove(), 1450);
  }

  function bumpScore() {
    els.score.classList.remove('bump');
    void els.score.offsetWidth;
    els.score.classList.add('bump');
  }

  function updateComboUI(pop = false) {
    const c = round ? round.combo : 0;
    if (c >= 2) {
      els.combo.classList.remove('is-hidden');
      els.comboX.textContent = '×' + Math.min(5, c);
      els.comboNext.textContent = '×' + Math.min(5, c + 1);
      if (pop) {
        els.combo.classList.remove('pop');
        void els.combo.offsetWidth;
        els.combo.classList.add('pop');
      }
    } else {
      els.combo.classList.add('is-hidden');
    }
  }

  function updateHud(force = false) {
    if (!round) return;
    const secs = Math.max(0, Math.ceil(round.timeLeft));
    if (force || secs !== S.lastTimerSec) {
      S.lastTimerSec = secs;
      els.timer.textContent = fmtTime(secs);
      const urgent = secs <= 10 && (S.phase === 'playing' || S.phase === 'overtime');
      els.timerCard.classList.toggle('is-urgent', urgent);
      if (urgent) {
        els.timerNote.textContent = secs <= 3 ? 'FINAL SECONDS!' : 'HURRY, SANTA!';
        if (S.phase === 'playing' && secs > 0) {
          if (round.lastTickSec !== secs) {
            round.lastTickSec = secs;
            audio.tick(secs <= 3);
          }
        }
      } else {
        els.timerNote.textContent = 'EVERY SECOND COUNTS';
      }
    }
    els.timerFill.style.width = clamp(round.timeLeft / D.ROUND_TIME, 0, 1) * 100 + '%';
    const targetScore = S.phase === 'ending' && S.ending.to === 'won' ? round.finalScore : round.score;
    round.shownScore = U.damp(round.shownScore, targetScore, 12, 0.016);
    if (Math.abs(round.shownScore - targetScore) < 1.2) round.shownScore = targetScore;
    const shown = Math.round(round.shownScore);
    if (shown !== round.lastShown || force) {
      round.lastShown = shown;
      els.score.textContent = U.fmt(shown);
    }
    els.speed.textContent = String(Math.round(flight.speed));
    els.alt.textContent = String(Math.round(flight.pos.y));
    const accText = round.drops > 0 ? Math.round((round.hits / round.drops) * 100) + '%' : '—';
    if (accText !== S.lastAccText || force) {
      S.lastAccText = accText;
      els.acc.textContent = accText;
    }
    if (force || S.time - (S.lastNextUpdate || 0) > 0.1) {
      S.lastNextUpdate = S.time;
      const near = world.nearestPending(flight.pos);
      let nm = '全部送达', dist = '— m', accent = '#ffd47f';
      if (near) {
        nm = near.target.def.name;
        dist = Math.round(near.distance) + ' m';
        accent = near.target.def.accent || '#ffd47f';
      }
      if (nm !== S.lastNextName || force) {
        S.lastNextName = nm;
        els.nextName.textContent = nm;
      }
      els.nextDist.textContent = dist;
      els.nextDot.style.background = accent;
      els.nextDot.style.boxShadow = `0 0 8px ${accent}`;
    }
    elemDelivered: {
      const txt = `${round.delivered} / ${world.targets.length}`;
      if (els.delivered.textContent !== txt) els.delivered.textContent = txt;
    }
    if (S.phase === 'ending') {
      // keep the HUD score rolling to the final total
      els.timerFill.style.width = clamp(round.timeLeft / D.ROUND_TIME, 0, 1) * 100 + '%';
    }
  }

  function updateTargetTags() {
    const show = isPlayingPhase() && S.phase !== 'ending';
    if (!show) { hideTargetTags(); return; }
    const W = window.innerWidth, H = window.innerHeight;
    const lockedId = S.aim.lockedId;
    for (const t of world.targets) {
      const ui = targetTags.get(t.id);
      if (!ui) continue;
      if (t.delivered) {
        if (ui.visible) { ui.el.classList.remove('is-visible', 'is-locked'); ui.visible = false; }
        continue;
      }
      tmpV.copy(t.markerPos).project(camera);
      const behind = tmpV.z > 1 || tmpV.z < -1;
      let x = (tmpV.x * 0.5 + 0.5) * W;
      let y = (-tmpV.y * 0.5 + 0.5) * H;
      if (behind || tmpV.x < -1.25 || tmpV.x > 1.25 || tmpV.y < -1.25 || tmpV.y > 1.25) {
        if (ui.visible) { ui.el.classList.remove('is-visible', 'is-locked'); ui.visible = false; }
        continue;
      }
      const dist = Math.hypot(t.chimney.x - flight.pos.x, t.chimney.z - flight.pos.z);
      if (dist > 150) {
        if (ui.visible) { ui.el.classList.remove('is-visible', 'is-locked'); ui.visible = false; }
        continue;
      }
      const compact = isCompactUI();
      const tx = clamp(x, compact ? 44 : 72, W - (compact ? 44 : 72));
      const ty = clamp(y - (compact ? 38 : 50), compact ? 92 : 126, H - (compact ? 86 : 205));
      ui.el.style.transform = `translate(-50%, -50%) translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      ui.el.style.zIndex = String(200 - Math.round(dist));
      ui.dist.textContent = Math.round(dist) + ' m';
      const isLocked = lockedId === t.id;
      ui.el.classList.toggle('is-locked', isLocked);
      if (!ui.visible) { ui.el.classList.add('is-visible'); ui.visible = true; }
    }
  }

  function hideTargetTags() {
    for (const ui of targetTags.values()) {
      ui.el.classList.remove('is-visible', 'is-locked');
      ui.visible = false;
    }
  }

  function updateWarning(dt) {
    if (S.warningTimer > 0) {
      S.warningTimer -= dt;
      if (S.warningTimer <= 0) {
        S.warningTimer = 0;
        els.warning.classList.remove('is-visible');
        S.warningText = '';
      }
    }
  }

  // -------------------------------------------------------------------------
  // radar (GTA-style rotating minimap)
  // -------------------------------------------------------------------------
  function drawRadar() {
    if (isCompactUI()) return;
    const c = els.radar;
    const ctx = c.getContext('2d');
    const W = c.width, cx = W / 2, cy = W / 2, R = 187;
    ctx.clearRect(0, 0, W, W);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    const yaw = flight.yaw;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const range = 134;
    const scale = R / range;
    const map = (wx, wz) => {
      const dx = wx - flight.pos.x, dz = wz - flight.pos.z;
      return [cx + (-dx * cs + dz * sn) * scale, cy + (-(dx * sn + dz * cs)) * scale];
    };
    // backing wash
    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, R);
    bg.addColorStop(0, 'rgba(27, 46, 88, 0.52)');
    bg.addColorStop(0.66, 'rgba(12, 23, 48, 0.48)');
    bg.addColorStop(1, 'rgba(5, 10, 24, 0.74)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, W);

    // map rings & spokes
    ctx.strokeStyle = 'rgba(255, 235, 198, 0.11)';
    ctx.lineWidth = 1.5;
    [0.36, 0.68, 1].forEach((f) => { ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, TAU); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();

    // pond
    const pond = SB.POND;
    const p0 = map(pond.x, pond.z);
    ctx.save();
    ctx.translate(p0[0], p0[1]);
    ctx.rotate(-yaw);
    ctx.fillStyle = 'rgba(112, 180, 232, 0.24)';
    ctx.strokeStyle = 'rgba(170, 225, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, pond.rx * scale, pond.rz * scale, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();

    // roads
    ctx.strokeStyle = 'rgba(193, 211, 242, 0.2)';
    ctx.lineWidth = 9;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const [x, y] = map(Math.cos(a) * 46, Math.sin(a) * 46);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    SB.ROAD_ENTRANCE.forEach((p, i) => { const [x, y] = map(p.x, p.z); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    for (const a of [2.62, 1.26, -0.08, -1.63, -2.9]) {
      const [x1, y1] = map(Math.cos(a) * 18, Math.sin(a) * 18);
      const [x2, y2] = map(Math.cos(a) * 46, Math.sin(a) * 46);
      ctx.strokeStyle = 'rgba(193, 211, 242, 0.13)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    // plaza
    const [px, py] = map(0, 0);
    ctx.fillStyle = 'rgba(242, 201, 124, 0.12)';
    ctx.strokeStyle = 'rgba(242, 201, 124, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, 17 * scale, 0, TAU); ctx.fill(); ctx.stroke();
    // tree diamond
    ctx.fillStyle = '#f6cd7d';
    ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px + 6, py); ctx.lineTo(px, py + 6); ctx.lineTo(px - 6, py); ctx.closePath(); ctx.fill();

    // ambient houses as tiny squares
    ctx.fillStyle = 'rgba(189, 208, 240, 0.25)';
    for (const h of SB.AMBIENT_HOUSES) {
      const [x, y] = map(h.x, h.z);
      if (Math.hypot(x - cx, y - cy) > R - 5) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-yaw + 0.3);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
    // target houses & blips
    const near = world.nearestPending(flight.pos);
    const pulse = 0.5 + 0.5 * Math.sin(S.time * 4.2);
    for (const t of world.targets) {
      const dx = t.chimney.x - flight.pos.x;
      const dz = t.chimney.z - flight.pos.z;
      const d = Math.hypot(dx, dz);
      let mx = (-dx * cs + dz * sn) * scale;
      let my = -(dx * sn + dz * cs) * scale;
      const lim = R - 18;
      const len = Math.hypot(mx, my);
      const clamped = len > lim;
      if (clamped) { mx = mx / len * lim; my = my / len * lim; }
      const x = cx + mx, y = cy + my;
      if (!t.delivered) {
        if (near && near.target === t && !clamped) {
          ctx.strokeStyle = `rgba(255, 214, 135, ${0.35 + 0.35 * pulse})`;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, 15 + pulse * 5, 0, TAU); ctx.stroke();
        }
        if (t === S.aim.target && S.aim.locked) {
          ctx.fillStyle = '#a4f5cf';
          ctx.shadowColor = '#8dffd0'; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.arc(x, y, clamped ? 6 : 8.5, 0, TAU); ctx.fill();
        } else {
          ctx.fillStyle = clamped ? 'rgba(255, 206, 122, 0.74)' : '#ffd47f';
          ctx.shadowColor = 'rgba(255, 179, 88, 0.9)'; ctx.shadowBlur = clamped ? 6 : 14;
          ctx.beginPath(); ctx.arc(x, y, clamped ? 5.5 : 8, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#1b1c2b';
          ctx.beginPath(); ctx.arc(x, y, clamped ? 2.1 : 3, 0, TAU); ctx.fill();
        }
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#99e8c1';
        ctx.beginPath(); ctx.arc(x, y, 7.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#143c31'; ctx.lineWidth = 2.3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 3.6, y + 0.2); ctx.lineTo(x - 1, y + 3); ctx.lineTo(x + 4, y - 2.8); ctx.stroke();
      }
    }
    // player arrow at center
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 32);
    glow.addColorStop(0, 'rgba(255, 234, 189, 0.36)');
    glow.addColorStop(1, 'rgba(255, 234, 189, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 32, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#fff0ce';
    ctx.strokeStyle = '#8f262d';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -15); ctx.lineTo(11, 11); ctx.lineTo(0, 5.5); ctx.lineTo(-11, 11); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
    // north marker
    const nx = cx + Math.sin(yaw) * (R - 17);
    const ny = cy - Math.cos(yaw) * (R - 17);
    ctx.fillStyle = 'rgba(6, 11, 26, 0.9)';
    ctx.beginPath(); ctx.arc(nx, ny, 11.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 221, 164, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(nx, ny, 11.5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffe4b1';
    ctx.font = '800 13px Manrope, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 0.7);
    ctx.restore();
    // frame
    ctx.strokeStyle = 'rgba(255, 232, 191, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R - 1.5, 0, TAU); ctx.stroke();
  }

  // -------------------------------------------------------------------------
  // confetti & fireworks
  // -------------------------------------------------------------------------
  function resizeConfetti() {
    const c = els.confetti;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * dpr);
    c.height = Math.round(window.innerHeight * dpr);
    c.dataset.dpr = String(dpr);
  }

  function startConfetti() {
    const colors = ['#ffd478', '#f6e4ba', '#cf3b44', '#3d8b6d', '#a4f5cf', '#f59aa4', '#fff7e4', '#e9b257'];
    S.confetti = [];
    const n = 170;
    for (let i = 0; i < n; i++) {
      S.confetti.push({
        x: Math.random() * window.innerWidth,
        y: -window.innerHeight * (0.05 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 80,
        vy: 95 + Math.random() * 130,
        w: 5 + Math.random() * 7,
        h: 9 + Math.random() * 10,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 7,
        sway: Math.random() * TAU,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.76 ? 'circle' : 'rect',
        life: 6 + Math.random() * 3,
      });
    }
    confettiDrawn = true;
  }

  function clearConfetti() {
    S.confetti = [];
    const c = els.confetti;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    confettiDrawn = false;
  }

  function updateConfetti(dt) {
    const c = els.confetti;
    const ctx = c.getContext('2d');
    const dpr = Number(c.dataset.dpr || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!S.confetti.length) { confettiDrawn = false; return; }
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = S.confetti.length - 1; i >= 0; i--) {
      const p = S.confetti[i];
      p.life -= dt;
      p.vy += 26 * dt;
      p.vx = U.damp(p.vx, Math.sin(S.time * 2.4 + p.sway) * 34, 1.2, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.sway += dt * 2.2;
      if (p.life <= 0 || p.y > H + 30) { S.confetti.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.62 + 0.38 * Math.abs(Math.sin(p.sway)));
      ctx.fillStyle = p.color;
      ctx.globalAlpha = clamp(p.life, 0, 1) * 0.92;
      if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(0, 0, p.w * 0.52, 0, TAU); ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
  }

  function spawnFirework() {
    camera.getWorldDirection(tmpV);
    const right = tmpV2.crossVectors(tmpV, camera.up).normalize();
    const pos = tmpV3.copy(camera.position).addScaledVector(tmpV, 58 + Math.random() * 38);
    pos.addScaledVector(right, (Math.random() - 0.5) * 64);
    pos.y += 24 + Math.random() * 17;
    pos.y = clamp(pos.y, 28, 62);
    fx.firework(pos);
    audio.firework();
  }

  // -------------------------------------------------------------------------
  // state transitions
  // -------------------------------------------------------------------------
  function closeAllModals() {
    els.howto.classList.add('is-hidden');
    els.pause.classList.add('is-hidden');
    els.result.classList.add('is-hidden');
    S.howtoOpen = false;
  }

  function openHowto() {
    if (S.phase !== 'title') return;
    audio.click();
    S.howtoOpen = true;
    els.howto.classList.remove('is-hidden');
  }

  function closeHowto() {
    if (!S.howtoOpen) return;
    audio.click();
    els.howto.classList.add('is-hidden');
    S.howtoOpen = false;
  }

  function enterTitle(replay = true) {
    S.phase = 'title';
    setBodyState('title');
    closeAllModals();
    clearGifts();
    resetAimState();
    hideCallout();
    clearConfetti();
    fx.reset();
    world.setShowcase(true);
    world.setLocked(null);
    els.hud.classList.add('is-hidden');
    els.hud.setAttribute('aria-hidden', 'true');
    els.countdown.classList.add('is-hidden');
    els.countdown.classList.remove('is-go');
    els.warning.classList.remove('is-visible');
    S.warningTimer = 0;
    hideTargetTags();
    S.goOverlay = 0;
    S.result = null;
    S.round = newRound();
    updateComboUI();
    initTitleFlight();
    setBestUI();
    audio.setMode('title');
    els.title.classList.remove('is-hidden', 'is-ready');
    void els.title.offsetWidth;
    if (replay) els.title.classList.add('is-ready');
    S.lastTimerSec = -1;
  }

  function resetHudForRound() {
    els.pips.querySelectorAll('.pip').forEach((p) => p.classList.remove('is-done'));
    els.delivered.textContent = `0 / ${world.targets.length}`;
    els.score.textContent = '0';
    els.acc.textContent = '—';
    els.timer.textContent = fmtTime(D.ROUND_TIME);
    els.timerFill.style.width = '100%';
    els.timerNote.textContent = 'EVERY SECOND COUNTS';
    els.timerCard.classList.remove('is-urgent');
    els.combo.classList.add('is-hidden');
    els.combo.classList.remove('pop');
    els.best.textContent = U.fmt(bestScore);
    els.aimHint.classList.remove('is-locked');
    setAimHint(null);
    S.warningText = '';
    S.warningTimer = 0;
    els.warning.classList.remove('is-visible');
    els.callout.className = 'callout';
    els.popups.innerHTML = '';
    hideTargetTags();
    S.lastTimerSec = -1;
    S.lastAccText = '';
    S.lastNextName = '';
    S.lastNextUpdate = 0;
  }

  function startRound() {
    unlockAudio();
    closeAllModals();
    clearConfetti();
    fx.reset();
    clearGifts();
    world.resetTargets();
    world.setLocked(null);
    resetAimState();
    hideCallout();
    if (calloutTimer) clearTimeout(calloutTimer);
    S.round = newRound();
    round = S.round;
    round.bestBefore = bestScore;
    resetHudForRound();
    resetFlightToStart();
    S.phase = 'countdown';
    setBodyState('countdown');
    els.title.classList.add('is-hidden');
    els.title.classList.remove('is-ready');
    els.hud.classList.remove('is-hidden');
    els.hud.setAttribute('aria-hidden', 'false');
    els.countdown.classList.remove('is-hidden', 'is-go');
    els.countKicker.textContent = 'CLEARED FOR TAKEOFF';
    els.countSub.textContent = isTouchUI() ? '握稳手机，左手摇杆准备起飞。' : '系好围巾，握紧操纵杆。';
    els.countNum.textContent = '3';
    S.countdown = 3.0;
    S.countNum = 3;
    S.goOverlay = 0;
    S.cooldown = 0;
    S.autoIdx = 1;
    clearKeys();
    restartCountPop();
    audio.unlock().then(() => {
      if (S.phase === 'countdown') {
        audio.setMode('countdown');
        audio.countdown(false);
      }
    });
    updateHud(true);
    setAimHint(null);
    S.lastTimerSec = -1;
  }

  function restartCountPop() {
    els.countNum.classList.remove('pop');
    void els.countNum.offsetWidth;
    els.countNum.classList.add('pop');
  }

  function startPlaying() {
    S.phase = 'playing';
    setBodyState('playing');
    S.goOverlay = 0.68;
    round.timeLeft = D.ROUND_TIME;
    round.startTime = S.time;
    round.lastTickSec = null;
    els.countdown.classList.add('is-go');
    els.countNum.textContent = '圣诞起飞！';
    els.countSub.textContent = isTouchUI() ? '光环变绿时，点右下角「投弹」' : '准星变绿时，按空格投放礼物';
    els.countKicker.textContent = 'CLEARED FOR TAKEOFF · GO';
    restartCountPop();
    audio.countdown(true);
    audio.startFlying();
    audio.setMode('playing');
    S.lastTimerSec = -1;
    setAimHint(null);
    updateHud(true);
  }

  function pauseGame() {
    if (S.phase !== 'playing') return;
    clearKeys();
    S.dropRequested = false;
    S.phase = 'paused';
    setBodyState('paused');
    els.pauseDelivered.textContent = `${round.delivered} / ${world.targets.length}`;
    els.pauseScore.textContent = U.fmt(round.score);
    els.pauseTime.textContent = fmtTime(round.timeLeft);
    els.pause.classList.remove('is-hidden');
    audio.setMode('paused');
    audio.setFlight(0, 0);
    lastFrame = performance.now();
  }

  function resumeGame() {
    if (S.phase !== 'paused') return;
    els.pause.classList.add('is-hidden');
    S.phase = 'playing';
    setBodyState('playing');
    audio.setMode('playing');
    lastFrame = performance.now();
  }

  function restartRoundFromPause() {
    els.pause.classList.add('is-hidden');
    startRound();
  }

  function returnToTitle() {
    els.pause.classList.add('is-hidden');
    els.result.classList.add('is-hidden');
    els.howto.classList.add('is-hidden');
    S.howtoOpen = false;
    clearKeys();
    S.goOverlay = 0;
    if (S.phase === 'paused') audio.setMode('title');
    enterTitle(true);
    S.round = newRound();
    round = S.round;
    audio.setMode('title');
    lastFrame = performance.now();
  }

  function showResult(kind) {
    const won = kind === 'won';
    const pendingNames = world.targets.filter((t) => !t.delivered).map((t) => t.def.name);
    S.phase = kind;
    setBodyState(kind);
    hideTargetTags();
    hideCallout();
    els.hud.classList.add('is-hidden');
    els.hud.setAttribute('aria-hidden', 'true');
    els.countdown.classList.add('is-hidden');
    els.countdown.classList.remove('is-go');
    S.warningTimer = 0;
    els.warning.classList.remove('is-visible');
    clearGifts();
    resetAimState();
    S.shake = 0;
    const finalScore = won ? round.finalScore : round.score;
    round.newBest = saveBest(finalScore);
    // festive victory backdrop
    world.setShowcase(true);
    plane.group.scale.setScalar(0.88);
    S.autoIdx = nearestAutoIndex();
    S.fireworksLeft = won ? 17 : 0;
    S.fireworkTimer = 0.35;
    S.result = { kind, final: finalScore, shown: 0, start: S.time, pendingNames, newBest: round.newBest, lastText: '' };
    updateCamera(0, 'result', true);
    // fill the certificate
    els.result.classList.remove('is-hidden', 'is-win', 'is-lose');
    els.result.classList.add(won ? 'is-win' : 'is-lose');
    els.resultKicker.textContent = won ? 'MISSION COMPLETE' : "TIME'S UP";
    els.resultDate.textContent = won ? '平安夜 · 23:58' : '平安夜 · 00:00';
    els.resultTitle.innerHTML = won ? '圣诞奇迹，<br><em>准时送达！</em>' : '只差一点点，<br><em>再飞一轮吧。</em>';
    if (won) {
      let grade = 'C';
      let stars = 2;
      if (finalScore >= 6900) { grade = 'S'; stars = 5; }
      else if (finalScore >= 5200) { grade = 'A'; stars = 4; }
      else if (finalScore >= 3900) { grade = 'B'; stars = 3; }
      els.resultGrade.textContent = grade;
      els.resultGradeLabel.textContent = 'SANTA GRADE';
      els.resultSub.textContent = `所有 ${world.targets.length} 座烟囱都亮起来了，Mistletoe Hollow 的平安夜被稳稳接住。`;
      els.resultStars.innerHTML = Array.from({ length: 5 }, (_, i) => `<svg class="ic fill${i < stars ? ' on' : ''}"><use href="#i-star"/></svg>`).join('');
      els.resultTime.textContent = fmtTime(Math.floor(round.remainingAtFinish));
      els.receiptBase.textContent = U.fmt(round.score);
      els.receiptTimeNote.textContent = `剩余 ${Math.floor(round.remainingAtFinish)} 秒 × 20`;
      els.receiptTime.textContent = '+' + U.fmt(round.timeBonus);
      els.receiptComplete.textContent = '+' + U.fmt(round.completeBonus);
      els.receiptTotal.textContent = U.fmt(finalScore);
      els.resultTip.textContent = '';
      els.againText.textContent = '再飞一轮';
    } else {
      const delivered = round.delivered;
      const stars = clamp(delivered - 3, 0, 4);
      els.resultGrade.textContent = `${delivered}/8`;
      els.resultGradeLabel.textContent = 'CHIMNEYS LIT';
      if (delivered >= 6) {
        els.resultTitle.innerHTML = '只差一点点，<br><em>再飞一轮吧。</em>';
        els.resultSub.textContent = '圣诞老人把轰炸机悬在了半空——还有几座烟囱没等到礼物，但平安夜还没有结束。';
      } else if (delivered >= 3) {
        els.resultTitle.innerHTML = '烟囱还没熄，<br><em>再飞一轮吧。</em>';
        els.resultSub.textContent = 'Mistletoe Hollow 的灯还亮着——再飞一轮，把剩下的礼物稳稳送进烟囱。';
      } else {
        els.resultTitle.innerHTML = '时间到，<br><em>再飞一轮吧。</em>';
      els.resultSub.textContent = isTouchUI()
        ? '这一次，先别急着松手——等空投光环靠近烟囱、变成薄荷绿，再点右下角「投弹」。'
        : '这一次，先别急着松手——等空投光环靠近烟囱、变成薄荷绿，再按下空格。';
      }
      els.resultStars.innerHTML = Array.from({ length: 5 }, (_, i) => `<svg class="ic fill${i < stars ? ' on' : ''}"><use href="#i-star"/></svg>`).join('');
      els.resultTime.textContent = '00:00';
      const names = pendingNames.slice(0, 3).join('、') + (pendingNames.length > 3 ? ' 等' : '');
      els.resultTip.textContent = pendingNames.length
        ? `还差 ${pendingNames.length} 座烟囱：${names}。试试在准星变成薄荷绿时再${isTouchUI() ? '点右下角「投弹」' : '按空格'}；连续命中会把积分一路推到 ×5。`
        : '再来一次，圣诞老人相信你能把每一座烟囱都点亮。';
      els.againText.textContent = '再试一次';
    }
    els.resultDelivered.textContent = `${round.delivered} / ${world.targets.length}`;
    els.resultCombo.textContent = round.maxCombo > 0 ? '×' + round.maxCombo : '—';
    els.resultAcc.textContent = round.drops > 0 ? Math.round((round.hits / round.drops) * 100) + '%' : '—';
    els.resultScore.textContent = '0';
    els.newBest.classList.toggle('is-hidden', !round.newBest);
    els.resultBestText.textContent = `最佳纪录 ${U.fmt(bestScore)}`;
    els.result.modalCardTop = 0;
    const card = els.result.querySelector('.result-card');
    if (card) card.scrollTop = 0;
    els.result.classList.remove('is-hidden');
    if (won) {
      startConfetti();
      audio.success();
    } else {
      clearConfetti();
      audio.fail();
    }
    audio.setMode('result');
    setBestUI();
    updateHud(true);
    lastFrame = performance.now();
  }

  function updateResultUI() {
    if (!S.result || !(S.phase === 'won' || S.phase === 'lost')) return;
    const r = S.result;
    const t = clamp((S.time - r.start) / 1.05, 0, 1);
    const val = Math.round(r.final * U.easeOutCubic(t));
    if (val !== r.shown) {
      r.shown = val;
      els.resultScore.textContent = U.fmt(val);
    }
  }

  function finishEnding() {
    if (S.ending.to === 'won') showResult('won');
    else showResult('lost');
  }

  function handleEnter() {
    if (!els.howto.classList.contains('is-hidden')) { closeHowto(); startRound(); return; }
    if (S.phase === 'paused') { resumeGame(); return; }
    if (S.phase === 'title') { audio.click(); startRound(); return; }
    if (S.phase === 'won' || S.phase === 'lost') { startRound(); return; }
    if (S.phase === 'ending' || S.phase === 'countdown') return;
  }

  function handleEscape() {
    if (!els.howto.classList.contains('is-hidden')) { closeHowto(); return; }
    if (S.phase === 'paused') { resumeGame(); return; }
    if (S.phase === 'playing') { audio.click(); pauseGame(); return; }
    if (S.phase === 'won' || S.phase === 'lost') { returnToTitle(); return; }
  }

  function toggleCamera() {
    if (S.phase !== 'playing' && S.phase !== 'countdown') return;
    S.camMode = S.camMode === 0 ? 1 : 0;
    audio.click();
    showWarning(S.camMode === 0 ? '镜头：越肩近景' : '镜头：经典远景', 1.25, true);
  }

  // -------------------------------------------------------------------------
  // input
  // -------------------------------------------------------------------------
  const MOVE_KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'boost', ShiftRight: 'boost',
  };

  function setMove(code, down) {
    const k = MOVE_KEYS[code];
    if (k) S.keys[k] = down;
  }

  function onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    if (e.repeat) {
      if (MOVE_KEYS[code] && (S.phase === 'playing' || S.phase === 'overtime')) setMove(code, true);
      return;
    }
    if (code === 'KeyM') { toggleSound(); return; }
    if (code === 'Escape') { handleEscape(); return; }
    if (code === 'Enter' || code === 'NumpadEnter') { handleEnter(); return; }
    if (S.phase === 'playing') {
      if (code === 'Space') { S.dropRequested = true; return; }
      if (code === 'KeyC') { toggleCamera(); return; }
      if (code === 'KeyP') { pauseGame(); return; }
      setMove(code, true);
    } else if (S.phase === 'overtime') {
      if (code === 'KeyC') { toggleCamera(); return; }
      setMove(code, true);
    } else if (S.phase === 'countdown') {
      if (code === 'KeyC') { toggleCamera(); return; }
    } else if (S.phase === 'paused') {
      if (code === 'KeyP') resumeGame();
    } else if (S.phase === 'title') {
      if (code === 'Space' && S.howtoOpen) { closeHowto(); startRound(); }
    } else if (S.phase === 'won' || S.phase === 'lost') {
      if (code === 'KeyR') startRound();
    }
  }

  function onKeyUp(e) {
    setMove(e.code, false);
  }

  function onBlur() {
    clearKeys();
  }

  // -------------------------------------------------------------------------
  // touch controls & portrait rotate guard
  // -------------------------------------------------------------------------
  function updateRotateGuard() {
    if (!els.rotate) return;
    const need = isTouchUI() && window.innerHeight > window.innerWidth && !portraitOK;
    els.rotate.classList.toggle('is-visible', need);
    els.rotate.setAttribute('aria-hidden', need ? 'false' : 'true');
    if (need) {
      if (S.phase === 'playing') { rotatePaused = true; pauseGame(); }
    } else if (rotatePaused) {
      rotatePaused = false;
      if (S.phase === 'paused') resumeGame();
    }
  }

  function setTouchStickFromEvent(e) {
    if (!els.stick) return;
    const r = els.stick.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const radius = Math.min(r.width, r.height) * 0.34;
    let dx = (e.clientX - cx) / radius, dy = (e.clientY - cy) / radius;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    const dead = 0.16;
    const norm = (v) => (Math.abs(v) < dead ? 0 : Math.sign(v) * (Math.abs(v) - dead) / (1 - dead));
    const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), 1.16);
    S.touch.x = clamp(curve(norm(dx)), -1, 1);
    S.touch.y = clamp(-curve(norm(dy)), -1, 1);
    els.knob.style.transform = `translate3d(${(dx * radius * 0.82).toFixed(1)}px, ${(dy * radius * 0.82).toFixed(1)}px, 0)`;
  }

  function resetTouchStick() {
    S.touch.active = false; S.touch.x = 0; S.touch.y = 0; S.touch.pointerId = null;
    if (els.knob) els.knob.style.transform = '';
    if (els.stick) els.stick.classList.remove('is-active');
  }

  function setupTouchControls() {
    if (!els.stick || !els.drop || !els.boost) return;
    els.stick.addEventListener('pointerdown', (e) => {
      if (S.phase !== 'playing' && S.phase !== 'overtime') return;
      e.preventDefault();
      unlockAudio();
      try { els.stick.setPointerCapture(e.pointerId); } catch {}
      S.touch.active = true; S.touch.pointerId = e.pointerId;
      els.stick.classList.add('is-active');
      setTouchStickFromEvent(e);
    });
    window.addEventListener('pointermove', (e) => {
      if (!S.touch.active || e.pointerId !== S.touch.pointerId) return;
      e.preventDefault();
      setTouchStickFromEvent(e);
    }, { passive: false });
    const endStick = (e) => {
      if (!S.touch.active) return;
      if (e && e.pointerId != null && S.touch.pointerId != null && e.pointerId !== S.touch.pointerId) return;
      resetTouchStick();
    };
    window.addEventListener('pointerup', endStick);
    window.addEventListener('pointercancel', endStick);
    els.stick.addEventListener('lostpointercapture', () => { if (S.touch.active) resetTouchStick(); });

    els.drop.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlockAudio();
      els.drop.classList.add('is-pressed');
      if (S.phase === 'playing') S.dropRequested = true;
      try { if (navigator.vibrate) navigator.vibrate(8); } catch {}
    });
    const endDrop = () => els.drop.classList.remove('is-pressed');
    els.drop.addEventListener('pointerup', endDrop);
    els.drop.addEventListener('pointercancel', endDrop);
    els.drop.addEventListener('pointerleave', endDrop);
    els.drop.addEventListener('click', (e) => e.preventDefault());

    let boostPointer = null;
    els.boost.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      unlockAudio();
      boostPointer = e.pointerId;
      S.touch.boost = true;
      els.boost.classList.add('is-held');
      try { els.boost.setPointerCapture(e.pointerId); } catch {}
    });
    const endBoost = (e) => {
      if (boostPointer == null) return;
      if (e && e.pointerId != null && e.pointerId !== boostPointer) return;
      boostPointer = null;
      S.touch.boost = false;
      els.boost.classList.remove('is-held');
    };
    window.addEventListener('pointerup', endBoost);
    window.addEventListener('pointercancel', endBoost);
    els.boost.addEventListener('lostpointercapture', endBoost);
    els.touch.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function wireEvents() {
    window.addEventListener('pointerdown', () => { unlockAudio(); }, { capture: true });
    window.addEventListener('keydown', (e) => {
      unlockAudio();
      onKeyDown(e);
    });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => {
      setTimeout(() => { onResize(); updateRotateGuard(); }, 180);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && S.phase === 'playing') pauseGame();
    });
    // title / modal buttons
    els.start.addEventListener('click', () => { audio.click(); startRound(); });
    els.howtoBtn.addEventListener('click', openHowto);
    els.howtoStart.addEventListener('click', () => { audio.click(); closeHowto(); startRound(); });
    $$('.js-close-howto').forEach((b) => b.addEventListener('click', closeHowto));
    els.howto.addEventListener('click', (e) => { if (e.target === els.howto) closeHowto(); });
    $$('.js-sound').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); toggleSound(); }));
    els.pauseBtn.addEventListener('click', () => { audio.click(); pauseGame(); });
    els.resume.addEventListener('click', () => { audio.click(); resumeGame(); });
    els.restart.addEventListener('click', () => { audio.click(); restartRoundFromPause(); });
    els.quit.addEventListener('click', () => { audio.click(); returnToTitle(); });
    els.again.addEventListener('click', () => { audio.click(); startRound(); });
    els.hangar.addEventListener('click', () => { audio.click(); returnToTitle(); });
    if (els.camTouch) els.camTouch.addEventListener('click', (e) => { e.preventDefault(); audio.click(); toggleCamera(); });
    if (els.rotateOk) els.rotateOk.addEventListener('click', () => { audio.click(); portraitOK = true; updateRotateGuard(); });
    setupTouchControls();
    // audio unlock on first click; mode synced once available
    document.addEventListener('pointerdown', () => {
      if (!audio.ready) unlockAudio();
    }, { once: true });
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    document.documentElement.classList.toggle('compact', isTouchUI() || w <= 900 || h <= 520);
    const ratio = pixelRatioForDevice();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fx.setViewport(h * ratio);
    world.setViewport(h * ratio, ratio);
    resizeConfetti();
    updateRotateGuard();
  }

  // -------------------------------------------------------------------------
  // main loop
  // -------------------------------------------------------------------------
  function updateTitle(dt) {
    autoPilot(dt, { speed: 12.0 });
    applyPlaneTransform(S.time, true);
    plane.update(dt, S.time);
    updateCamera(dt, 'title');
    plane.updateShadow(SB.terrainHeight);
    world.update(dt, S.time, fx);
    fx.update(dt, S.time, camera);
  }

  function updateCountdown(dt) {
    S.countdown -= dt;
    const n = Math.max(1, Math.ceil(S.countdown));
    if (n !== S.countNum) {
      S.countNum = n;
      els.countNum.textContent = String(n);
      restartCountPop();
      audio.countdown(false);
    }
    stepFlight(dt, { turn: 0, pitchIn: null, speed: 8, warnings: false });
    applyPlaneTransform(S.time, true);
    plane.update(dt, S.time);
    updateCamera(dt, S.camMode === 0 ? 'game0' : 'game1');
    plane.updateShadow(SB.terrainHeight);
    world.update(dt, S.time, fx);
    fx.update(dt, S.time, camera);
    updateAim(S.time, dt);
    updateWarning(dt);
    updateHud();
    updateTargetTags();
    drawRadar();
    if (S.countdown <= 0) startPlaying();
  }

  function updatePlaying(dt) {
    round.elapsed = S.time - round.startTime;
    if (S.goOverlay > 0) {
      S.goOverlay -= dt;
      if (S.goOverlay <= 0) {
        els.countdown.classList.add('is-hidden');
        els.countdown.classList.remove('is-go');
      }
    }
    if (S.cooldown > 0) S.cooldown = Math.max(0, S.cooldown - dt);
    // timer
    if (S.phase === 'playing') {
      round.timeLeft = Math.max(0, round.timeLeft - dt);
      if (round.timeLeft <= 0) triggerOvertime();
    } else if (S.phase === 'overtime') {
      S.overtime -= dt;
      if (round.delivered >= world.targets.length) {
        triggerWin();
      } else if (S.overtime <= 0) {
        triggerLose();
      }
    }
    // flight
    if (S.phase === 'playing') {
      const stick = S.touch.active ? S.touch : null;
      const turn = clamp((S.keys.right ? 1 : 0) - (S.keys.left ? 1 : 0) + (stick ? stick.x : 0), -1, 1);
      const pitchIn = clamp((S.keys.up ? 1 : 0) - (S.keys.down ? 1 : 0) + (stick ? stick.y : 0), -1, 1);
      stepFlight(dt, { turn, pitchIn, boost: S.keys.boost || S.touch.boost, warnings: true });
      applyPlaneTransform(S.time, true);
      updateAim(S.time, dt);
      if (S.dropRequested) {
        S.dropRequested = false;
        attemptDrop();
      }
    } else if (S.phase === 'overtime') {
      const turn = (S.keys.right ? 1 : 0) - (S.keys.left ? 1 : 0);
      const pitchIn = (S.keys.up ? 1 : 0) - (S.keys.down ? 1 : 0);
      stepFlight(dt, { turn, pitchIn, boost: false, warnings: false });
      applyPlaneTransform(S.time, true);
      resetAimStateIfNeeded();
    }
    if (isPlayingPhase()) {
      updateGifts(dt);
      // in-flight hit during overtime may have completed the mission
      if (S.phase === 'overtime' && round.delivered >= world.targets.length) triggerWin();
    }
    plane.update(dt, S.time);
    if (isPlayingPhase()) {
      updateCamera(dt, S.camMode === 0 ? 'game0' : 'game1');
      plane.updateShadow(SB.terrainHeight);
      world.update(dt, S.time, fx);
      fx.update(dt, S.time, camera);
      updateWarning(dt);
      updateHud();
      updateTargetTags();
      drawRadar();
      if (audio.ready) audio.setFlight(clamp((flight.speed - 15) / 18, 0, 1), flight.boost);
    }
  }

  let aimResetFrame = -1;
  function resetAimStateIfNeeded() {
    if (aim && (aim.group.visible || aim.traj.visible || S.aim.lockedId)) resetAimState();
  }

  function updateEnding(dt) {
    S.ending.timer -= dt;
    stepFlight(dt, { turn: 0, pitchIn: null, speed: 21, warnings: false });
    applyPlaneTransform(S.time, true);
    plane.update(dt, S.time);
    updateCamera(dt, S.camMode === 0 ? 'game0' : 'game1');
    plane.updateShadow(SB.terrainHeight);
    world.update(dt, S.time, fx);
    fx.update(dt, S.time, camera);
    updateWarning(dt);
    updateHud();
    drawRadar();
    if (S.ending.timer <= 0) finishEnding();
  }

  function updateResult(dt) {
    if (S.phase === 'won' || S.phase === 'lost') {
      autoPilot(dt, { speed: S.phase === 'won' ? 22 : 17 });
      applyPlaneTransform(S.time, true);
      plane.update(dt, S.time);
      updateCamera(dt, 'result');
      plane.updateShadow(SB.terrainHeight);
      world.update(dt, S.time, fx);
      fx.update(dt, S.time, camera);
      updateResultUI();
      if (S.phase === 'won' && S.result) {
        const age = S.time - S.result.start;
        if (age > 0.25 && S.fireworksLeft > 0) {
          S.fireworkTimer -= dt;
          if (S.fireworkTimer <= 0) {
            S.fireworkTimer = 0.42 + Math.random() * 0.48;
            S.fireworksLeft -= 1;
            spawnFirework();
          }
        }
      }
      if (confettiDrawn || S.confetti.length) updateConfetti(dt);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!isFinite(dt) || dt <= 0) dt = 1 / 60;
    dt = Math.min(dt, 0.05);
    if (S.phase === 'paused') {
      renderer.render(scene, camera);
      return;
    }
    S.time += dt;
    if (S.phase === 'title') updateTitle(dt);
    else if (S.phase === 'countdown') updateCountdown(dt);
    else if (S.phase === 'playing' || S.phase === 'overtime') updatePlaying(dt);
    else if (S.phase === 'ending') updateEnding(dt);
    else if (S.phase === 'won' || S.phase === 'lost') updateResult(dt);
    renderer.render(scene, camera);
  }

  // -------------------------------------------------------------------------
  // boot
  // -------------------------------------------------------------------------
  async function init() {
    refreshMuteUI();
    setBestUI();
    els.resultStars.innerHTML = Array.from({ length: 5 }, () => '<svg class="ic fill"><use href="#i-star"/></svg>').join('');
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
      }
      setupRenderer();
      textures = SB.buildTextures();
      mats = SB.buildMaterials(textures);
      world = SB.createWorld(scene, textures, mats, renderer);
      fx = new SB.Fx(scene);
      plane = new SB.Plane(scene, textures, mats);
      world.update(0, 0, null);
      buildAim();
      buildGifts();
      createTargetUI();
      S.round = newRound();
      round = S.round;
      resizeConfetti();
      onResize();
      wireEvents();
      enterTitle(false);
      renderer.compile(scene, camera);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      els.loading.classList.add('is-done');
      setTimeout(() => { if (S.phase === 'title') els.title.classList.add('is-ready'); }, 120);
      lastFrame = performance.now();
      requestAnimationFrame(frame);
      if (SB.audio && SB.audio.muted) refreshMuteUI();
      window.__santaGame = {
        state: S, flight, world, plane, fx, renderer, camera, scene, startRound, pauseGame, resumeGame, returnToTitle,
        get aim() { return S.aim; }, get round() { return S.round; }, get best() { return bestScore; },
        debug: {
          setFlight(x, z, alt, yaw = 0, pitch = 0) {
            flight.pos.set(x, alt, z); flight.yaw = yaw; flight.pitch = pitch; flight.bank = 0; flight.speed = 23; computeForward();
            applyPlaneTransform(S.time, false); updateCamera(0, 'game0', true);
          },
          drop: attemptDrop,
          finishWin: triggerWin,
          skipCountdown() { if (S.phase === 'countdown') { S.countdown = 0.01; } },
          addTime(sec) { if (S.round) S.round.timeLeft += sec; },
          setTime(sec) { if (S.round) S.round.timeLeft = sec; },
          getAimInfo() { return { pred: S.aim.pred, locked: S.aim.locked, error: S.aim.error, target: S.aim.target && S.aim.target.id, phase: S.phase, delivered: S.round.delivered, score: S.round.score, combo: S.round.combo, timeLeft: S.round.timeLeft, drops: S.round.drops, hits: S.round.hits }; },
        },
      };
    } catch (err) {
      console.error(err);
      els.loading.innerHTML = `<div class="loading-title">Santa’s <b>BOMBER</b></div><div class="loading-sub" style="max-width:520px;text-align:center;line-height:1.9">雪夜里的某盏灯好像没亮起来：<br>${String(err && err.message || err).replace(/</g, '&lt;')}</div><div class="loading-brand">PLEASE REFRESH · WEBGL 2 REQUIRED</div>`;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
