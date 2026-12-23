// Оптимизированный 3D-стол Winter Snap! (Three.js)
// Финализированный дизайн из table3d-demo.html + синхронизация реальных игровых карт и стопок.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createTable3D(canvas, options = {}) {
  if (!canvas) return null;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  // Зафиксированный игровой угол (при отпускании ЛКМ плавно возвращается обратно)
  const LOCKED_POLAR = 0.72;
  const computeTargetZ = () => {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.75 ? -0.25 : -0.42;
  };
  const LOCKED_TARGET = new THREE.Vector3(0, 0.16, computeTargetZ());

  function computeDefaultDist() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const vTan = Math.tan(THREE.MathUtils.degToRad(35 / 2));
    const distH = 5.0 / (vTan * Math.max(0.35, aspect));
    return Math.min(30.5, Math.max(10.8, distH));
  }

  let userZoomDist = computeDefaultDist();

  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 80);
  const lockedPosFromDist = (dist) => {
    const y = LOCKED_TARGET.y + Math.cos(LOCKED_POLAR) * dist;
    const z = LOCKED_TARGET.z + Math.sin(LOCKED_POLAR) * dist;
    return new THREE.Vector3(0, y, z);
  };
  camera.position.copy(lockedPosFromDist(userZoomDist));

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(LOCKED_TARGET);
  controls.enablePan = false;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: null,
  };
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.5;
  controls.maxDistance = Math.max(22.0, userZoomDist + 4.0);
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.update();

  let isDragging = false;
  controls.addEventListener('start', () => { isDragging = true; });
  controls.addEventListener('end', () => { isDragging = false; });
  canvas.addEventListener('wheel', () => {
    setTimeout(() => {
      userZoomDist = THREE.MathUtils.clamp(
        camera.position.distanceTo(LOCKED_TARGET),
        controls.minDistance,
        controls.maxDistance
      );
    }, 40);
  }, { passive: true });

  // =========================================================
  // Процедурные текстуры
  // =========================================================
  function makeVelvetMaps() {
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = 512; c.height = b.height = 384;
    const ctx = c.getContext('2d');
    const btx = b.getContext('2d');
    const g = ctx.createRadialGradient(256, 180, 28, 256, 192, 320);
    g.addColorStop(0, '#1e6949');
    g.addColorStop(0.45, '#134934');
    g.addColorStop(0.82, '#0a2d20');
    g.addColorStop(1, '#061c14');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 384);
    btx.fillStyle = '#808080'; btx.fillRect(0, 0, 512, 384);

    for (let i = 0; i < 120; i += 1) {
      const rx = Math.random() * 512, ry = Math.random() * 384, rad = 22 + Math.random() * 56;
      const sg = ctx.createRadialGradient(rx, ry, 2, rx, ry, rad);
      sg.addColorStop(0, Math.random() > 0.48 ? 'rgba(92,210,160,0.045)' : 'rgba(0,18,12,0.075)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.fillRect(rx - rad, ry - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 24000; i += 1) {
      const x = Math.random() * 512, y = Math.random() * 384;
      const lum = 95 + Math.floor(Math.random() * 70);
      btx.fillStyle = `rgb(${lum},${lum},${lum})`; btx.fillRect(x, y, 2, 1);
      const a = Math.random() * 0.055;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(195,255,220,${a})` : `rgba(0,0,0,${a * 1.4})`;
      ctx.fillRect(x, y, 2, 1);
    }
    const map = new THREE.CanvasTexture(c);
    const bump = new THREE.CanvasTexture(b);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, bump };
  }

  function makeWoodMaps() {
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = 512; c.height = b.height = 256;
    const ctx = c.getContext('2d'); const btx = b.getContext('2d');
    ctx.fillStyle = '#4a2b17'; ctx.fillRect(0, 0, 512, 256);
    btx.fillStyle = '#7e7e7e'; btx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 1) {
      const wave = Math.sin(y * 0.09) * 14 + Math.sin(y * 0.27) * 5;
      const shade = Math.floor(Math.sin((y + wave) * 0.24) * 18);
      ctx.fillStyle = `rgba(${74 + shade}, ${42 + Math.floor(shade * 0.58)}, ${22 + Math.floor(shade * 0.34)}, 0.72)`;
      ctx.fillRect(0, y, 512, 1);
      const bv = 128 + shade * 2;
      btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 4000; i += 1) {
      ctx.fillStyle = `rgba(18,8,3,${Math.random() * 0.2})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 22 + Math.random() * 34, 1);
    }
    const map = new THREE.CanvasTexture(c);
    const bump = new THREE.CanvasTexture(b);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bump].forEach((t) => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; });
    return { map, bump };
  }

  function makeStoneMaps() {
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = 256; c.height = b.height = 256;
    const ctx = c.getContext('2d'); const btx = b.getContext('2d');
    ctx.fillStyle = '#4f463d'; ctx.fillRect(0, 0, 256, 256);
    btx.fillStyle = '#252525'; btx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 12; row += 1) {
      const y = row * 22, off = (row % 2) * 18;
      for (let col = -1; col < 8; col += 1) {
        const x = col * 38 + off;
        const w = 34 + (Math.random() - 0.5) * 3;
        const tone = 112 + Math.floor(Math.random() * 62);
        const warm = Math.floor(Math.random() * 14);
        ctx.fillStyle = `rgb(${tone + warm}, ${tone - 6 + warm * 0.5}, ${tone - 22})`;
        ctx.fillRect(x + 2, y + 2, w, 18);
        const bv = 165 + Math.floor(Math.random() * 70);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.fillRect(x + 3, y + 3, w - 2, 16);
      }
    }
    const map = new THREE.CanvasTexture(c);
    const bump = new THREE.CanvasTexture(b);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bump].forEach((t) => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; });
    return { map, bump };
  }

  function makeSnowMaps() {
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = 256; c.height = b.height = 256;
    const ctx = c.getContext('2d'); const btx = b.getContext('2d');
    ctx.fillStyle = '#eaf1fa'; ctx.fillRect(0, 0, 256, 256);
    btx.fillStyle = '#808080'; btx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i += 1) {
      const x = Math.random() * 256, y = Math.random() * 256;
      const v = 224 + Math.floor(Math.random() * 31);
      ctx.fillStyle = `rgba(${v},${v + 3},255,0.52)`; ctx.fillRect(x, y, 2, 2);
      const bv = 90 + Math.floor(Math.random() * 110);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.fillRect(x, y, 2, 2);
    }
    const map = new THREE.CanvasTexture(c);
    const bump = new THREE.CanvasTexture(b);
    map.colorSpace = THREE.SRGBColorSpace;
    [map, bump].forEach((t) => { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; });
    return { map, bump };
  }

  function makeSoftDotTexture(r = 255, gr = 255, b = 255, peak = 1) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    g.addColorStop(0, `rgba(${r},${gr},${b},${peak})`);
    g.addColorStop(0.42, `rgba(${r},${gr},${b},${peak * 0.45})`);
    g.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makeBootPrintTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(232,243,255,0.68)';
    ctx.beginPath(); ctx.ellipse(32, 34, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(32, 72, 11, 12, 0, 0, Math.PI * 2); ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  function makePawPrintTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(235,245,255,0.75)';
    ctx.beginPath(); ctx.ellipse(32, 39, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    [[17, 24, -0.35], [26, 17, -0.12], [38, 17, 0.12], [47, 24, 0.35]].forEach(([tx, ty, rot]) => {
      ctx.beginPath(); ctx.ellipse(tx, ty, 4.4, 6.2, rot, 0, Math.PI * 2); ctx.fill();
    });
    return new THREE.CanvasTexture(c);
  }

  const velvetMaps = makeVelvetMaps();
  const woodMaps = makeWoodMaps();
  const stoneMaps = makeStoneMaps();
  const snowMaps = makeSnowMaps();
  const glowTex = makeSoftDotTexture(255, 206, 108, 1);
  const smokeTex = makeSoftDotTexture(236, 242, 250, 0.85);
  const snowflakeTex = makeSoftDotTexture(255, 255, 255, 0.95);
  const bootTex = makeBootPrintTexture();
  const pawTex = makePawPrintTexture();
  const redGlowTex = makeSoftDotTexture(255, 45, 55, 0.95);
  const contactTex = makeSoftDotTexture(4, 14, 10, 0.45);

  // =========================================================
  // Освещение (оптимизированное: только 1 shadow-casting directional light!)
  // =========================================================
  scene.add(new THREE.HemisphereLight('#c4dcff', '#182b24', 0.78));

  const moon = new THREE.DirectionalLight('#d8e8ff', 0.92);
  moon.position.set(1.2, 13.0, 2.2);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 3;
  moon.shadow.camera.far = 26;
  moon.shadow.camera.left = -6.8;
  moon.shadow.camera.right = 6.8;
  moon.shadow.camera.top = 5.6;
  moon.shadow.camera.bottom = -5.6;
  moon.shadow.bias = -0.0004;
  scene.add(moon);

  const warmRim = new THREE.DirectionalLight('#ffdfb8', 0.35);
  warmRim.position.set(6, 5, -5);
  scene.add(warmRim);

  // Благородные матовые материалы
  const woodMat = new THREE.MeshStandardMaterial({ map: woodMaps.map, bumpMap: woodMaps.bump, bumpScale: 0.018, roughness: 0.34, metalness: 0.1 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#2c1a0f', bumpMap: woodMaps.bump, bumpScale: 0.012, roughness: 0.62, metalness: 0.06 });
  const weatheredWoodMat = new THREE.MeshStandardMaterial({ color: '#6b533e', bumpMap: woodMaps.bump, bumpScale: 0.025, roughness: 0.88 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#cfa652', roughness: 0.34, metalness: 0.78 });
  const antiqueGoldMat = new THREE.MeshStandardMaterial({ color: '#a88338', roughness: 0.42, metalness: 0.72 });
  const feltMat = new THREE.MeshStandardMaterial({ map: velvetMaps.map, bumpMap: velvetMaps.bump, bumpScale: 0.015, roughness: 0.98, metalness: 0.01 });
  const snowMat = new THREE.MeshStandardMaterial({ map: snowMaps.map, bumpMap: snowMaps.bump, bumpScale: 0.022, color: '#e6edf6', roughness: 0.92, metalness: 0.01 });
  const pineDarkMat = new THREE.MeshStandardMaterial({ color: '#133b27', roughness: 0.94 });
  const pineMidMat = new THREE.MeshStandardMaterial({ color: '#1e5237', roughness: 0.9 });
  const rockMat = new THREE.MeshStandardMaterial({ color: '#697078', bumpMap: stoneMaps.bump, bumpScale: 0.025, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#202428', roughness: 0.38, metalness: 0.85 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: '#dfd3be', roughness: 0.9 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#ba2830', roughness: 0.36, metalness: 0.2 });
  const blueBaubleMat = new THREE.MeshStandardMaterial({ color: '#2b6cb0', roughness: 0.2, metalness: 0.72 });
  const redBaubleMat = new THREE.MeshStandardMaterial({ color: '#c92a2a', roughness: 0.2, metalness: 0.72 });
  const silverBaubleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.16, metalness: 0.88 });
  const emeraldBaubleMat = new THREE.MeshStandardMaterial({ color: '#2b8a3e', roughness: 0.22, metalness: 0.65 });
  const iceMat = new THREE.MeshPhysicalMaterial({ color: '#dceeff', transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1 });
  const glowGlassMat = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffaa34', emissiveIntensity: 2.5, roughness: 0.15 });
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneMaps.map, bumpMap: stoneMaps.bump, bumpScale: 0.036, roughness: 0.88 });
  const quoinMat = new THREE.MeshStandardMaterial({ color: '#8d8072', roughness: 0.86 });
  const berryMat = new THREE.MeshStandardMaterial({ color: '#c42b2b', roughness: 0.45 });
  const deerCoatMat = new THREE.MeshStandardMaterial({ color: '#7a4f2f', roughness: 0.85 });
  const deerBellyMat = new THREE.MeshStandardMaterial({ color: '#c4a484', roughness: 0.9 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: '#d2c0a8', roughness: 0.78 });
  const rudolphNoseMat = new THREE.MeshStandardMaterial({ color: '#ff2b3a', emissive: '#ff1e2d', emissiveIntensity: 2.8, roughness: 0.2 });
  const whiteFurMat = new THREE.MeshStandardMaterial({ color: '#f7f8fc', roughness: 0.95 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f4c6a4', roughness: 0.7 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: '#ee8d8a', roughness: 0.65 });
  const sackMat = new THREE.MeshStandardMaterial({ color: '#9c784d', roughness: 0.92 });
  const eyeSparkMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const coneScaleMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.86 });
  const coneCoreMat = new THREE.MeshStandardMaterial({ color: '#3b2212', roughness: 0.94 });
  const logEndMat = new THREE.MeshStandardMaterial({ color: '#c89b6a', roughness: 0.82 });

  const tableGroup = new THREE.Group();
  scene.add(tableGroup);

  function addSnowPoolLight(parent, x, y, z, sx, sz, opacity = 0.3) {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    parent.add(p);
  }

  function addGlowSprite(parent, x, y, z, scale = 0.55, opacity = 0.75) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sp.position.set(x, y, z);
    sp.scale.setScalar(scale);
    parent.add(sp);
    return sp;
  }

  // =========================================================
  // Тонкая резная столешница из ореха + античное золото (без ножек)
  // =========================================================
  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const outer = roundedRectShape(9.42, 5.82, 0.78);
  const hole = new THREE.Path();
  const hw = 4.44, hh = 2.64, hr = 0.56;
  hole.moveTo(-hw + hr, -hh); hole.lineTo(hw - hr, -hh);
  hole.quadraticCurveTo(hw, -hh, hw, -hh + hr); hole.lineTo(hw, hh - hr);
  hole.quadraticCurveTo(hw, hh, hw - hr, hh); hole.lineTo(-hw + hr, hh);
  hole.quadraticCurveTo(-hw, hh, -hw, hh - hr); hole.lineTo(-hw, -hh + hr);
  hole.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
  outer.holes.push(hole);

  const frameGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.28, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 26,
  });
  frameGeo.rotateX(Math.PI / 2);
  const frame = new THREE.Mesh(frameGeo, woodMat);
  frame.position.y = 0.31; frame.castShadow = true; frame.receiveShadow = true;
  tableGroup.add(frame);

  const skirtGeo = new THREE.ExtrudeGeometry(roundedRectShape(9.2, 5.6, 0.72), {
    depth: 0.2, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 4, curveSegments: 22,
  });
  skirtGeo.rotateX(Math.PI / 2);
  const skirt = new THREE.Mesh(skirtGeo, darkWoodMat);
  skirt.position.y = 0.01; skirt.castShadow = true; skirt.receiveShadow = true;
  tableGroup.add(skirt);

  const feltGeo = new THREE.ShapeGeometry(roundedRectShape(8.98, 5.38, 0.56), 26);
  feltGeo.rotateX(-Math.PI / 2);
  const fp = feltGeo.attributes.position;
  const uvs = [];
  for (let i = 0; i < fp.count; i += 1) {
    uvs.push((fp.getX(i) + 4.49) / 8.98, (fp.getZ(i) + 2.69) / 5.38);
  }
  feltGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const felt = new THREE.Mesh(feltGeo, feltMat);
  felt.position.y = 0.12; felt.receiveShadow = true;
  tableGroup.add(felt);

  function addGoldRail(w, h, r, y, tube = 0.016, mat = goldMat) {
    const pts = roundedRectShape(w, h, r).getPoints(96).map((p) => new THREE.Vector3(p.x, y, -p.y));
    tableGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, tube, 7, true), mat));
  }
  addGoldRail(8.76, 5.16, 0.52, 0.135, 0.016, goldMat);
  addGoldRail(8.62, 5.02, 0.49, 0.132, 0.01, antiqueGoldMat);
  addGoldRail(9.12, 5.52, 0.66, 0.37, 0.02, goldMat);
  addGoldRail(9.42, 5.82, 0.78, 0.2, 0.016, antiqueGoldMat);
  addGoldRail(9.22, 5.62, 0.72, 0.01, 0.014, antiqueGoldMat);

  function makeBaroqueScroll(scale = 1) {
    const g = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 1), goldMat);
    gem.scale.set(1.25, 0.65, 0.45); g.add(gem);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 7, 18), antiqueGoldMat));
    for (const dir of [-1, 1]) {
      const c1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.1, 0.015, 0.015), new THREE.Vector3(dir * 0.28, 0.08, 0.03),
        new THREE.Vector3(dir * 0.48, 0.015, 0.02), new THREE.Vector3(dir * 0.62, -0.06, 0.015),
      ]);
      const c2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.14, -0.03, 0.015), new THREE.Vector3(dir * 0.32, -0.09, 0.02),
        new THREE.Vector3(dir * 0.44, -0.015, 0.015), new THREE.Vector3(dir * 0.78, 0.04, 0.015),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c1, 16, 0.016, 6, false), goldMat));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c2, 16, 0.012, 6, false), antiqueGoldMat));
    }
    g.scale.setScalar(scale);
    return g;
  }
  const fc = makeBaroqueScroll(1.0); fc.position.set(0, 0.15, 2.95); tableGroup.add(fc);
  const bc = makeBaroqueScroll(1.0); bc.position.set(0, 0.15, -2.95); bc.rotation.y = Math.PI; tableGroup.add(bc);
  const ls = makeBaroqueScroll(0.85); ls.position.set(-4.75, 0.15, 0); ls.rotation.y = -Math.PI / 2; tableGroup.add(ls);
  const rs = makeBaroqueScroll(0.85); rs.position.set(4.75, 0.15, 0); rs.rotation.y = Math.PI / 2; tableGroup.add(rs);

  [[-4.46, -2.66, Math.PI * 0.25], [4.46, -2.66, -Math.PI * 0.25], [-4.46, 2.66, Math.PI * 0.75], [4.46, 2.66, -Math.PI * 0.75]].forEach(([cx, cz, ang]) => {
    const cg = new THREE.Group(); cg.position.set(cx, 0.375, cz); cg.rotation.y = ang;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 7, 18), goldMat); ring.rotation.x = Math.PI / 2; cg.add(ring);
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), goldMat); ctr.scale.set(1, 0.5, 1); cg.add(ctr);
    tableGroup.add(cg);
  });

  // =========================================================
  // Единый плавный 3D-снег (96×64 — быстро и без квадратных пикселей!)
  // =========================================================
  const FELT_Y = 0.12;
  const SNOW_W = 8.76;
  const SNOW_D = 5.16;

  function hash2(ix, iz) {
    const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function vnoise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz), b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z) {
    return vnoise(x, z) * 0.58 + vnoise(x * 2.15 + 7.3, z * 2.15 + 3.1) * 0.28 + vnoise(x * 4.4 + 1.9, z * 4.4 + 8.7) * 0.14;
  }

  function snowMaskAt(x, z) {
    const lobes = [
      { x: -3.38, z: -1.82, rx: 1.62, rz: 1.12, w: 1.2 },
      { x: -2.44, z: -1.98, rx: 1.12, rz: 0.8, w: 0.86 },
      { x: -3.76, z: -1.04, rx: 0.98, rz: 0.92, w: 0.8 },
      { x: 2.96, z: -1.58, rx: 1.82, rz: 1.24, w: 1.2 },
      { x: 1.84, z: -1.86, rx: 1.12, rz: 0.82, w: 0.84 },
      { x: -3.22, z: 1.78, rx: 1.52, rz: 0.98, w: 1.06 },
      { x: 3.04, z: 1.8, rx: 1.68, rz: 1.02, w: 1.1 },
    ];
    let val = 0;
    for (const l of lobes) {
      const dx = (x - l.x) / l.rx;
      const dz = (z - l.z) / l.rz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 1.3) {
        val = Math.max(val, Math.pow(Math.max(0, 1 - Math.sqrt(d2)), 1.38) * l.w);
      }
    }
    const n = fbm(x * 1.18 + 4.2, z * 1.18 + 2.7);
    const edgeWarp = (n - 0.48) * 0.42;
    const cardClear = Math.min(1, Math.max(0, (Math.hypot(x * 0.54, z * 0.82) - 0.92) / 0.46));
    return Math.max(0, Math.min(1, (val + edgeWarp * Math.min(1, val * 1.45)) * cardClear));
  }

  function snowHeightAt(x, z) {
    const m = snowMaskAt(x, z);
    if (m <= 0.01) return FELT_Y;
    const billows = (fbm(x * 1.8 + 11.4, z * 1.8 + 6.2) - 0.42) * 0.07 * m;
    return Math.max(FELT_Y + 0.002, FELT_Y + Math.pow(m, 0.92) * 0.29 + billows);
  }

  const sw = 512, sh = 304;
  const saC = document.createElement('canvas'); saC.width = sw; saC.height = sh;
  const scC = document.createElement('canvas'); scC.width = sw; scC.height = sh;
  const saCtx = saC.getContext('2d'), scCtx = scC.getContext('2d');
  const saImg = saCtx.createImageData(sw, sh), scImg = scCtx.createImageData(sw, sh);
  for (let py = 0; py < sh; py += 1) {
    const z = ((py / (sh - 1)) - 0.5) * SNOW_D;
    for (let px = 0; px < sw; px += 1) {
      const x = ((px / (sw - 1)) - 0.5) * SNOW_W;
      const m = snowMaskAt(x, z);
      const fine = vnoise(x * 8.5, z * 8.5);
      const t = Math.max(0, Math.min(1, (m - 0.02) / 0.28));
      const av = Math.floor(t * t * (3 - 2 * t) * 255);
      const idx = (py * sw + px) * 4;
      saImg.data[idx] = saImg.data[idx + 1] = saImg.data[idx + 2] = av; saImg.data[idx + 3] = 255;
      scImg.data[idx] = Math.min(255, 234 + fine * 16);
      scImg.data[idx + 1] = Math.min(255, 240 + fine * 11);
      scImg.data[idx + 2] = Math.min(255, 248 + fine * 5);
      scImg.data[idx + 3] = 255;
    }
  }
  saCtx.putImageData(saImg, 0, 0); scCtx.putImageData(scImg, 0, 0);
  const snowAlphaTex = new THREE.CanvasTexture(saC);
  const snowColorTex = new THREE.CanvasTexture(scC);
  snowAlphaTex.minFilter = snowAlphaTex.magFilter = THREE.LinearFilter;
  snowColorTex.minFilter = snowColorTex.magFilter = THREE.LinearFilter;
  snowColorTex.colorSpace = THREE.SRGBColorSpace;

  const snowFieldGeo = new THREE.PlaneGeometry(SNOW_W, SNOW_D, 96, 64);
  snowFieldGeo.rotateX(-Math.PI / 2);
  const sfPos = snowFieldGeo.attributes.position;
  for (let i = 0; i < sfPos.count; i += 1) {
    const x = sfPos.getX(i), z = sfPos.getZ(i);
    sfPos.setY(i, snowMaskAt(x, z) <= 0.01 ? FELT_Y - 0.012 : snowHeightAt(x, z));
  }
  snowFieldGeo.computeVertexNormals();
  const snowField = new THREE.Mesh(snowFieldGeo, new THREE.MeshStandardMaterial({
    map: snowColorTex, alphaMap: snowAlphaTex, bumpMap: snowMaps.bump, bumpScale: 0.014,
    transparent: true, depthWrite: true, roughness: 0.9, metalness: 0.02,
  }));
  snowField.receiveShadow = true; snowField.castShadow = true;
  tableGroup.add(snowField);

  // Мягкие круглые снежинки по краю сугробов
  const speckGeo = new THREE.CircleGeometry(0.022, 10); speckGeo.rotateX(-Math.PI / 2);
  const speckMat = new THREE.MeshBasicMaterial({ color: '#f3f8ff', transparent: true, opacity: 0.65, depthWrite: false });
  for (let i = 0; i < 85; i += 1) {
    const x = (Math.random() - 0.5) * (SNOW_W - 0.4), z = (Math.random() - 0.5) * (SNOW_D - 0.4);
    const m = snowMaskAt(x, z);
    if (m > 0.015 && m < 0.22) {
      const dot = new THREE.Mesh(speckGeo, speckMat);
      dot.scale.setScalar(0.45 + Math.random() * 1.1);
      dot.position.set(x, FELT_Y + 0.015, z); dot.renderOrder = 3; tableGroup.add(dot);
    }
  }

  // Разнесённые следы на зелёном бархате (лапки слева, ботинки справа!)
  [[2.28, -0.05, 0.25], [2.46, 0.24, 0.18], [2.62, 0.52, 0.12], [2.76, 0.8, 0.08]].forEach(([x, z, rot], i) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({
      map: bootTex, transparent: true, opacity: 0.84, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    }));
    p.rotation.x = -Math.PI / 2; p.rotation.z = -rot; p.renderOrder = 6;
    const off = (i % 2 ? 1 : -1) * 0.075;
    p.position.set(x + Math.cos(rot) * off, FELT_Y + 0.02, z + Math.sin(rot) * off);
    tableGroup.add(p);
  });
  [[-2.78, -0.35, -0.22], [-2.64, -0.08, -0.18], [-2.48, 0.2, -0.12], [-2.34, 0.48, -0.08]].forEach(([x, z, rot], i) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({
      map: pawTex, transparent: true, opacity: 0.88, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    }));
    p.rotation.x = -Math.PI / 2; p.rotation.z = -rot; p.renderOrder = 6;
    const off = (i % 2 ? 1 : -1) * 0.044;
    p.position.set(x + Math.cos(rot) * off, FELT_Y + 0.021, z + Math.sin(rot) * off);
    tableGroup.add(p);
  });

  function addContactAO(x, z, sx, sz) {
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.7 })
    );
    ao.rotation.x = -Math.PI / 2; ao.position.set(x, snowHeightAt(x, z) + 0.008, z); ao.renderOrder = 2;
    tableGroup.add(ao);
  }
  addContactAO(2.84, -1.46, 2.1, 1.7);
  addContactAO(-3.28, -1.78, 2.1, 1.5);
  addContactAO(-2.56, 1.78, 1.0, 0.65);
  addContactAO(2.28, 1.78, 1.5, 0.95);

  function addFrostedBush(x, z, scale = 1) {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2, r = 0.08 + Math.random() * 0.04;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + Math.random() * 0.03, 1), i % 2 ? pineDarkMat : pineMidMat);
      b.position.set(Math.cos(a) * r, 0.07 + Math.random() * 0.05, Math.sin(a) * r); b.castShadow = true; g.add(b);
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5), snowMat);
      s.scale.set(1.2, 0.55, 1.1); s.position.set(b.position.x, b.position.y + 0.07, b.position.z); g.add(s);
    }
    g.position.set(x, snowHeightAt(x, z) - 0.03, z); g.scale.setScalar(scale); tableGroup.add(g);
  }
  addFrostedBush(-3.16, -0.64, 0.82);
  addFrostedBush(-3.65, -0.62, 0.85);

  // =========================================================
  // Пышные ёлочки
  // =========================================================
  function createLushPine(height = 1.65, radius = 0.52) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.1, radius * 0.15, height * 0.26, 7), darkWoodMat);
    trunk.position.y = height * 0.13; trunk.castShadow = true; tree.add(trunk);
    const tiers = 7;
    for (let i = 0; i < tiers; i += 1) {
      const t = i / (tiers - 1);
      const r = radius * (1.02 - t * 0.72), h = height * (0.28 - t * 0.06);
      const tierGrp = new THREE.Group(); tierGrp.position.y = height * 0.21 + i * height * 0.118;
      const bc = 7 - Math.floor(t * 2);
      for (let k = 0; k < bc; k += 1) {
        const ang = (k / bc) * Math.PI * 2 + i * 0.62 + (Math.random() - 0.5) * 0.2;
        const len = r * (0.86 + Math.random() * 0.24);
        const frond = new THREE.Mesh(new THREE.ConeGeometry(len * 0.42, len * 1.12, 5), i % 2 === 0 ? pineDarkMat : pineMidMat);
        frond.rotation.z = -Math.PI * 0.41; frond.rotation.y = ang;
        frond.position.set(Math.cos(ang) * len * 0.36, -0.02, -Math.sin(ang) * len * 0.36);
        frond.castShadow = true; frond.receiveShadow = true; tierGrp.add(frond);
        const snowPad = new THREE.Mesh(new THREE.SphereGeometry(len * 0.29, 6, 4), snowMat);
        snowPad.scale.set(1.22, 0.28, 0.82);
        snowPad.position.set(Math.cos(ang) * len * 0.42, 0.048, -Math.sin(ang) * len * 0.42);
        snowPad.rotation.y = ang; tierGrp.add(snowPad);
      }
      const core = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h, 6), pineDarkMat);
      core.position.y = h * 0.35; core.castShadow = true; tierGrp.add(core);
      tree.add(tierGrp);
    }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.13, height * 0.16, 6), snowMat);
    tip.position.y = height * 0.99; tree.add(tip);
    return tree;
  }

  [
    [-3.4, -1.88, 1.76, 0.52], [-2.72, -2.02, 1.44, 0.43], [-3.82, -1.36, 1.35, 0.4],
    [-2.92, -1.46, 1.16, 0.35], [-2.38, -1.7, 1.04, 0.32], [-3.54, -1.06, 0.85, 0.27],
  ].forEach(([x, z, h, r]) => {
    const p = createLushPine(h, r); p.position.set(x, snowHeightAt(x, z) - 0.03, z); tableGroup.add(p);
  });

  // =========================================================
  // Большой олень и маленький Рудольф
  // =========================================================
  // Помощник для плавно сужающихся органических трубок (рога оленей!)
  function createTaperedTube(points, rStart, rEnd, segs = 14, radSegs = 7, mat = antlerMat) {
    const curve = new THREE.CatmullRomCurve3(points);
    const frames = curve.computeFrenetFrames(segs, false);
    const positions = [];
    const normals = [];
    const indices = [];

    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const pt = curve.getPointAt(t);
      const r = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
      const N = frames.normals[i];
      const B = frames.binormals[i];
      for (let j = 0; j <= radSegs; j += 1) {
        const ang = (j / radSegs) * Math.PI * 2;
        const cos = Math.cos(ang), sin = Math.sin(ang);
        const nx = N.x * cos + B.x * sin;
        const ny = N.y * cos + B.y * sin;
        const nz = N.z * cos + B.z * sin;
        positions.push(pt.x + nx * r, pt.y + ny * r, pt.z + nz * r);
        normals.push(nx, ny, nz);
      }
    }

    const row = radSegs + 1;
    for (let i = 0; i < segs; i += 1) {
      for (let j = 0; j < radSegs; j += 1) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + j + 1;
        const d = i * row + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    const grp = new THREE.Group();
    grp.add(mesh);
    // Скруглённый кончик, чтобы рога не выглядели обрезанными палками
    const endPt = curve.getPointAt(1);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.005, rEnd), 6, 5), mat);
    tip.position.copy(endPt);
    grp.add(tip);
    return grp;
  }

  // Сказочные скульптурные олени: большой олень и маленький Рудольф
  // =========================================================
  const antlerBoneMat = new THREE.MeshStandardMaterial({ color: '#cbb193', roughness: 0.66, metalness: 0.04 });
  const deerWarmCoatMat = new THREE.MeshStandardMaterial({ color: '#6b4229', roughness: 0.86, metalness: 0.02 });
  const deerCreamMat = new THREE.MeshStandardMaterial({ color: '#e6d4be', roughness: 0.9 });

  function createReindeer({ scale = 1, isRudolph = false } = {}) {
    const g = new THREE.Group();

    // Плавный скульптурный корпус (грудь, талия, округлый круп)
    const chestBody = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), deerWarmCoatMat);
    chestBody.scale.set(0.90, 0.98, 1.18); chestBody.position.set(0, 0.50, 0.14); chestBody.castShadow = true; g.add(chestBody);
    const midBody = new THREE.Mesh(new THREE.SphereGeometry(0.156, 16, 12), deerWarmCoatMat);
    midBody.scale.set(0.86, 0.90, 1.85); midBody.position.set(0, 0.495, -0.02); midBody.castShadow = true; g.add(midBody);
    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), deerWarmCoatMat);
    rump.scale.set(0.90, 0.96, 1.10); rump.position.set(0, 0.51, -0.19); rump.castShadow = true; g.add(rump);

    // Пушистая кремовая грудка (чуть компактнее по Z, чтобы золотой колокольчик свободно висел спереди!)
    const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), deerCreamMat);
    ruff.scale.set(0.84, 1.18, 0.72); ruff.position.set(0, 0.525, 0.255); g.add(ruff);

    // Пушистый хвостик с кремовым кончиком
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.125, 8), deerWarmCoatMat);
    tail.rotation.x = -0.85; tail.position.set(0, 0.59, -0.35); g.add(tail);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), deerCreamMat);
    tailTip.position.set(0, 0.625, -0.385); g.add(tailTip);

    // Цельные плавные изогнутые ножки (один непрерывный конус от плеча/бедра прямо в копытце — без ступенек и шариков!)
    for (const sx of [-0.086, 0.086]) {
      // Передняя нога
      g.add(createTaperedTube([
        new THREE.Vector3(sx, 0.47, 0.175),
        new THREE.Vector3(sx, 0.34, 0.188),
        new THREE.Vector3(sx, 0.20, 0.194),
        new THREE.Vector3(sx, 0.04, 0.198),
      ], 0.054, 0.019, 12, 8, deerWarmCoatMat));
      const fHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.029, 0.048, 8), ironMat);
      fHoof.position.set(sx, 0.024, 0.202); fHoof.castShadow = true; g.add(fHoof);

      // Задняя нога (с естественным лёгким изгибом скакательного сустава назад)
      g.add(createTaperedTube([
        new THREE.Vector3(sx, 0.49, -0.165),
        new THREE.Vector3(sx, 0.35, -0.198),
        new THREE.Vector3(sx, 0.23, -0.222),
        new THREE.Vector3(sx, 0.04, -0.192),
      ], 0.064, 0.019, 12, 8, deerWarmCoatMat));
      const bHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.029, 0.048, 8), ironMat);
      bHoof.position.set(sx, 0.024, -0.188); bHoof.castShadow = true; g.add(bHoof);
    }

    // Изогнутая грациозная шея
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.112, 0.34, 10), deerWarmCoatMat);
    neck.position.set(0, 0.69, 0.255); neck.rotation.x = 0.38; neck.castShadow = true; g.add(neck);

    // Скульптурная голова с мягкой мордочкой и блестящими глазками
    const head = new THREE.Group();
    head.position.set(0, 0.86, 0.35);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.108, 12, 10), deerWarmCoatMat);
    skull.scale.set(0.92, 0.92, 1.18); skull.castShadow = true; head.add(skull);

    // Плавно сужающаяся морда + кремовый подбородок
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.072, 0.15, 10), deerWarmCoatMat);
    muzzle.rotation.x = Math.PI / 2 + 0.12; muzzle.position.set(0, -0.018, 0.125); head.add(muzzle);
    const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), deerCreamMat);
    muzzlePad.scale.set(1.02, 0.86, 1.05); muzzlePad.position.set(0, -0.028, 0.18); head.add(muzzlePad);

    for (const sx of [-0.062, 0.062]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 7), ironMat);
      eye.position.set(sx, 0.028, 0.088); head.add(eye);
      const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.007, 5, 5), eyeSparkMat);
      catchlight.position.set(sx + (sx > 0 ? 0.004 : -0.004), 0.036, 0.104); head.add(catchlight);

      // Листовидные аккуратные ушки с кремовой серединкой
      const earGrp = new THREE.Group();
      earGrp.position.set(sx * 1.38, 0.082, -0.028);
      earGrp.rotation.set(-0.32, sx > 0 ? -0.35 : 0.35, sx > 0 ? -0.95 : 0.95);
      const earOut = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.125, 7), deerWarmCoatMat);
      earOut.scale.set(0.85, 1.0, 0.42); earOut.position.y = 0.045; earGrp.add(earOut);
      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), deerCreamMat);
      earIn.scale.set(0.8, 1.0, 0.35); earIn.position.set(0, 0.038, 0.014); earGrp.add(earIn);
      head.add(earGrp);
    }

    // Небольшой светящийся красный носик (у Рудольфа чуть ярче)
    const rNose = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.026 : 0.022, 10, 8), rudolphNoseMat);
    rNose.position.set(0, -0.012, 0.222); head.add(rNose);
    const rGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: redGlowTex, transparent: true, opacity: isRudolph ? 0.68 : 0.46, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    rGlow.position.set(0, -0.012, 0.236); rGlow.scale.setScalar(isRudolph ? 0.15 : 0.11); head.add(rGlow);

    // Изящные ветвистые изогнутые рога с плавным сужением к кончикам!
    for (const sx of [-1, 1]) {
      if (!isRudolph) {
        // Главная плавная дуга рога (вверх → в стороны → назад → лёгкий изгиб вперёд)
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.038, 0.082, -0.005),
          new THREE.Vector3(sx * 0.095, 0.175, -0.035),
          new THREE.Vector3(sx * 0.195, 0.285, -0.075),
          new THREE.Vector3(sx * 0.245, 0.415, -0.055),
          new THREE.Vector3(sx * 0.205, 0.505, 0.015),
        ], 0.020, 0.006, 16, 7, antlerBoneMat));

        // Нижний надглазничный отросток вперёд-вверх
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.082, 0.165, -0.03),
          new THREE.Vector3(sx * 0.12, 0.205, 0.055),
          new THREE.Vector3(sx * 0.10, 0.265, 0.12),
        ], 0.014, 0.005, 9, 6, antlerBoneMat));

        // Средний красивый изогнутый отросток
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.175, 0.265, -0.068),
          new THREE.Vector3(sx * 0.245, 0.315, -0.005),
          new THREE.Vector3(sx * 0.27, 0.395, 0.055),
        ], 0.013, 0.005, 9, 6, antlerBoneMat));

        // Верхняя корона (боковой зубец)
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.232, 0.385, -0.06),
          new THREE.Vector3(sx * 0.295, 0.455, -0.085),
          new THREE.Vector3(sx * 0.315, 0.515, -0.05),
        ], 0.011, 0.005, 8, 6, antlerBoneMat));
      } else {
        // Маленькие милые изогнутые рожки для оленёнка Рудольфа
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.036, 0.08, -0.005),
          new THREE.Vector3(sx * 0.09, 0.145, -0.025),
          new THREE.Vector3(sx * 0.12, 0.225, -0.01),
          new THREE.Vector3(sx * 0.105, 0.275, 0.035),
        ], 0.015, 0.005, 10, 6, antlerBoneMat));
        head.add(createTaperedTube([
          new THREE.Vector3(sx * 0.082, 0.145, -0.022),
          new THREE.Vector3(sx * 0.125, 0.185, 0.035),
        ], 0.010, 0.004, 6, 5, antlerBoneMat));
      }
    }
    g.add(head);

    // Праздничный красный ошейник с золотым бубенчиком (вынесен вперёд, НЕ тонет в грудке!)
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.023, 8, 18), redMat);
    collar.rotation.x = Math.PI / 2 + 0.4; collar.position.set(0, 0.635, 0.245); g.add(collar);
    const bellRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0055, 6, 10), goldMat);
    bellRing.position.set(0, 0.578, 0.362); g.add(bellRing);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(isRudolph ? 0.048 : 0.044, 12, 10), goldMat);
    bell.position.set(0, 0.538, 0.376); g.add(bell);
    const bellSlot = new THREE.Mesh(new THREE.BoxGeometry(isRudolph ? 0.038 : 0.034, 0.009, 0.012), ironMat);
    bellSlot.position.set(0, 0.512, 0.408); g.add(bellSlot);

    g.scale.setScalar(scale);
    return g;
  }

  const bigDeer = createReindeer({ scale: 0.68, isRudolph: false });
  bigDeer.position.set(-2.66, snowHeightAt(-2.66, -0.92) - 0.018, -0.92); bigDeer.rotation.y = 1.18; tableGroup.add(bigDeer);
  const rudolph = createReindeer({ scale: 0.44, isRudolph: true });
  rudolph.position.set(-2.18, snowHeightAt(-2.18, -1.08) - 0.014, -1.08); rudolph.rotation.y = 0.48; tableGroup.add(rudolph);

  // =========================================================
  // Домик + Санта на крыше + нарядная ёлка + дровник + дорожка
  // =========================================================
  const COTTAGE_SCALE = 0.78;
  const cottage = new THREE.Group();
  cottage.scale.setScalar(COTTAGE_SCALE);
  cottage.position.set(2.84, snowHeightAt(2.84, -1.46) - 0.04, -1.46);
  cottage.rotation.y = -0.58;
  tableGroup.add(cottage);

  const fSub = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.42, 1.3), rockMat); fSub.position.y = -0.16; cottage.add(fSub);
  for (const px of [-0.29, 0.29]) {
    const pSub = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.42, 0.052), darkWoodMat); pSub.position.set(px, -0.05, 0.84); cottage.add(pSub);
  }
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 1.3), rockMat); foundation.position.y = 0.08; cottage.add(foundation);
  const lowerWalls = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.64, 1.18), wallMat); lowerWalls.position.y = 0.47; lowerWalls.castShadow = true; lowerWalls.receiveShadow = true; cottage.add(lowerWalls);
  for (const sx of [-0.77, 0.77]) {
    for (const sz of [-0.59, 0.59]) {
      for (let q = 0; q < 4; q += 1) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(q % 2 === 0 ? 0.14 : 0.1, 0.13, q % 2 === 0 ? 0.1 : 0.14), quoinMat);
        st.position.set(sx, 0.24 + q * 0.15, sz); cottage.add(st);
      }
    }
  }
  const upperWalls = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.44, 1.24), plasterMat); upperWalls.position.y = 0.98; upperWalls.castShadow = true; cottage.add(upperWalls);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 1.3), darkWoodMat); belt.position.y = 0.78; cottage.add(belt);
  for (const sx of [-0.81, 0.81]) for (const sz of [-0.62, 0.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.085), darkWoodMat); post.position.set(sx, 1.0, sz); cottage.add(post);
  }
  const tpF = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.07), darkWoodMat); tpF.position.set(0, 1.19, 0.62); cottage.add(tpF);
  const tpB = tpF.clone(); tpB.position.z = -0.62; cottage.add(tpB);
  for (const dir of [-1, 1]) {
    const dF = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.05), darkWoodMat); dF.position.set(dir * 0.54, 0.99, 0.62); dF.rotation.z = dir * 0.72; cottage.add(dF);
    const dB = dF.clone(); dB.position.z = -0.62; cottage.add(dB);
  }

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.02, 0); roofShape.lineTo(0, 0.98); roofShape.lineTo(1.02, 0);
  roofShape.lineTo(0.88, 0); roofShape.lineTo(0, 0.84); roofShape.lineTo(-0.88, 0); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.54, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  roofGeo.translate(0, 0, -0.77);
  const roofMesh = new THREE.Mesh(roofGeo, darkWoodMat); roofMesh.position.y = 1.16; roofMesh.castShadow = true; cottage.add(roofMesh);
  const gableShape = new THREE.Shape(); gableShape.moveTo(-0.8, 0); gableShape.lineTo(0, 0.84); gableShape.lineTo(0.8, 0); gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.24, bevelEnabled: false }); gableGeo.translate(0, 0, -0.62);
  const gable = new THREE.Mesh(gableGeo, plasterMat); gable.position.y = 1.18; cottage.add(gable);
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.17, 1.62), snowMat);
    slope.position.set(side * 0.49, 1.68, 0); slope.rotation.z = -side * 0.76; slope.castShadow = true; slope.receiveShadow = true; cottage.add(slope);
    const lip = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 1.5, 5, 8), snowMat);
    lip.rotation.x = Math.PI / 2; lip.position.set(side * 0.93, 1.25, 0); cottage.add(lip);
    for (let r = -3; r <= 3; r += 1) {
      const raf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.055), darkWoodMat);
      raf.position.set(side * 0.94, 1.16, r * 0.22); raf.rotation.z = -side * 0.45; cottage.add(raf);
    }
    for (let i = -3; i <= 3; i += 1) {
      const hIc = 0.11 + ((Math.abs(i * 3) + 1) % 3) * 0.055;
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.022, hIc, 5), iceMat);
      ic.rotation.x = Math.PI; ic.position.set(side * 0.93, 1.16 - hIc * 0.42, i * 0.21); cottage.add(ic);
    }
  }
  const ridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 1.5, 5, 10), snowMat);
  ridge.rotation.x = Math.PI / 2; ridge.position.set(0, 2.09, 0); cottage.add(ridge);

  // =========================================================
  // Украшения фронтона и крыши: хвойная гирлянда + красные флажки с золотой каймой + фонарики!
  // =========================================================
  const shutterGreenMat = new THREE.MeshStandardMaterial({ color: '#1b4a36', roughness: 0.72 });
  const flagCrimsonMat = new THREE.MeshStandardMaterial({ color: '#b51b24', roughness: 0.62, side: THREE.DoubleSide });
  const flagGoldTrimMat = new THREE.MeshStandardMaterial({ color: '#f3cf6e', emissive: '#a67418', emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.7, side: THREE.DoubleSide });

  function makeBuntingFlag(w = 0.125, h = 0.155) {
    const fg = new THREE.Group();
    const outerS = new THREE.Shape();
    outerS.moveTo(-w / 2, 0); outerS.lineTo(w / 2, 0); outerS.lineTo(0, -h); outerS.closePath();
    const goldEdge = new THREE.Mesh(new THREE.ShapeGeometry(outerS), flagGoldTrimMat);
    fg.add(goldEdge);
    const innerS = new THREE.Shape();
    innerS.moveTo(-w * 0.38, -h * 0.08); innerS.lineTo(w * 0.38, -h * 0.08); innerS.lineTo(0, -h * 0.80); innerS.closePath();
    const redFace = new THREE.Mesh(new THREE.ShapeGeometry(innerS), flagCrimsonMat);
    redFace.position.z = 0.004;
    const redBack = redFace.clone(); redBack.position.z = -0.004;
    fg.add(redFace, redBack);
    return fg;
  }

  // Тёмная резная лобовая доска, еловая гирлянда, красные флажки с золотой каймой и кулон — И СПЕРЕДИ, И СЗАДИ!
  for (const zSign of [1, -1]) {
    for (const side of [-1, 1]) {
      const bargePts = [
        new THREE.Vector3(0, 2.13, zSign * 0.80),
        new THREE.Vector3(side * 0.50, 1.66, zSign * 0.80),
        new THREE.Vector3(side * 0.99, 1.21, zSign * 0.80),
      ];
      // Уровень 1: пышная еловая гирлянда с огоньками и ягодами вдоль обоих скатов крыши
      const gCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.10, zSign * 0.83),
        new THREE.Vector3(side * 0.25, 1.84, zSign * 0.84),
        new THREE.Vector3(side * 0.50, 1.64, zSign * 0.83),
        new THREE.Vector3(side * 0.74, 1.40, zSign * 0.84),
        new THREE.Vector3(side * 0.98, 1.22, zSign * 0.83),
      ]);
      cottage.add(new THREE.Mesh(new THREE.TubeGeometry(gCurve, 22, 0.048, 7, false), pineMidMat));
      for (let gi = 0; gi <= 9; gi += 1) {
        const pt = gCurve.getPoint(gi / 9);
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.056, 6, 5), gi % 2 === 0 ? pineDarkMat : pineMidMat);
        puff.position.set(pt.x, pt.y - 0.015, pt.z + zSign * 0.015);
        cottage.add(puff);
        if (gi % 2 === 1) {
          const lBulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 6, 6),
            new THREE.MeshStandardMaterial({ color: gi % 4 === 1 ? '#ffd85e' : '#ff6b6b', emissive: gi % 4 === 1 ? '#ffbe2e' : '#ff3b3b', emissiveIntensity: 2.2, roughness: 0.2 })
          );
          lBulb.position.set(pt.x, pt.y - 0.052, pt.z + zSign * 0.045);
          cottage.add(lBulb);
        } else if (gi > 0 && gi < 9) {
          const bDot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 5, 5), berryMat);
          bDot.position.set(pt.x + side * 0.015, pt.y + 0.02, pt.z + zSign * 0.055);
          cottage.add(bDot);
        }
      }

      // Уровень 2: красные треугольные флажки с золотой каймой на золотом шнурке
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.06, 2.02, zSign * 0.855),
        new THREE.Vector3(side * 0.50, 1.54, zSign * 0.86),
        new THREE.Vector3(side * 0.94, 1.16, zSign * 0.855),
      ]);
      cottage.add(new THREE.Mesh(new THREE.TubeGeometry(fCurve, 16, 0.008, 5, false), goldMat));
      for (let fi = 0; fi < 5; fi += 1) {
        const t = 0.14 + fi * 0.18;
        const pt = fCurve.getPoint(t);
        const fl = makeBuntingFlag(0.115, 0.145);
        fl.position.set(pt.x, pt.y, pt.z);
        fl.rotation.z = side > 0 ? -0.32 : 0.32;
        cottage.add(fl);
      }

      // Резная планка под скатом
      cottage.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bargePts), 12, 0.024, 5, false), darkWoodMat));
    }

    // Золотой кулон-подвеска под вершиной крыши
    const gableFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
    gableFinial.scale.set(0.75, 1.45, 0.75); gableFinial.position.set(0, 1.98, zSign * 0.855); cottage.add(gableFinial);
  }

  // Боковые карнизы со светящимися огоньками
  for (const side of [-1, 1]) {
    const sideWire = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.99, 1.19, 0.72),
      new THREE.Vector3(side * 0.99, 1.13, 0.0),
      new THREE.Vector3(side * 0.99, 1.19, -0.72),
    ]);
    cottage.add(new THREE.Mesh(new THREE.TubeGeometry(sideWire, 14, 0.008, 4, false), ironMat));
    for (let si = 0; si < 5; si += 1) {
      const pt = sideWire.getPoint(0.12 + si * 0.19);
      const sb = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 6, 5),
        new THREE.MeshStandardMaterial({ color: si % 2 === 0 ? '#ffd85e' : '#ff6b6b', emissive: si % 2 === 0 ? '#ffb824' : '#ff3838', emissiveIntensity: 2.0, roughness: 0.25 })
      );
      sb.position.set(pt.x + side * 0.015, pt.y - 0.03, pt.z);
      cottage.add(sb);
    }
  }

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.32), wallMat); chimney.position.set(0.34, 1.98, -0.22); chimney.castShadow = true; cottage.add(chimney);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), snowMat); chimCap.position.set(0.34, 2.36, -0.22); cottage.add(chimCap);
  const flue = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: '#1b1a19', roughness: 1 })); flue.position.set(0.34, 2.4, -0.22); cottage.add(flue);

  // Лестница к двери + аккуратные балясины и золотые навершия перил + дорожка в мировых координатах
  const porchStairs = new THREE.Group();
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), woodMat); s1.position.set(0, 0.09, 0.7); porchStairs.add(s1);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.22), darkWoodMat); s2.position.set(0, -0.02, 0.88); porchStairs.add(s2);
  const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.22), woodMat); s3.position.set(0, -0.12, 1.04); porchStairs.add(s3);
  for (const sx of [-0.3, 0.3]) {
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.44), darkWoodMat);
    rl.position.set(sx, 0.18, 0.86); rl.rotation.x = 0.48; porchStairs.add(rl);
    const newel = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.24, 0.052), darkWoodMat);
    newel.position.set(sx, 0.02, 1.05); porchStairs.add(newel);
    const nCap = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 6), goldMat);
    nCap.position.set(sx, 0.155, 1.05); porchStairs.add(nCap);
  }
  cottage.add(porchStairs);

  const cCos = Math.cos(cottage.rotation.y), cSin = Math.sin(cottage.rotation.y);
  for (let s = 0; s < 3; s += 1) {
    const lx = s * 0.06, lz = 1.24 + s * 0.27;
    const wx = cottage.position.x + (lx * cCos + lz * cSin) * COTTAGE_SCALE;
    const wz = cottage.position.z + (-lx * cSin + lz * cCos) * COTTAGE_SCALE;
    const gy = snowHeightAt(wx, wz), sh2 = Math.max(0.06, gy - FELT_Y + 0.045);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.14 - s * 0.014, 0.155 - s * 0.014, sh2, 8), quoinMat);
    slab.scale.set(1.25, 1, 0.74); slab.position.set(wx, gy + 0.02 - sh2 / 2, wz);
    slab.rotation.y = cottage.rotation.y; slab.receiveShadow = true; tableGroup.add(slab);
  }

  // Дверь, окошко, венок, петли, симметричные фонарики и нарядный козырёк
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.66, 0.09), darkWoodMat); doorFrame.position.set(0, 0.45, 0.59); cottage.add(doorFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.6, 0.07), woodMat); door.position.set(0, 0.44, 0.61); cottage.add(door);
  const dWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.16, 0.025), darkWoodMat); dWinFrame.position.set(0, 0.62, 0.646); cottage.add(dWinFrame);
  const dWinGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.12), glowGlassMat); dWinGlass.position.set(0, 0.62, 0.66); cottage.add(dWinGlass);
  const dWinCross = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.01), darkWoodMat); dWinCross.position.set(0, 0.62, 0.662); cottage.add(dWinCross);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.025, 7, 7), goldMat); knob.position.set(0.12, 0.37, 0.655); cottage.add(knob);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.021, 6, 14), pineMidMat); wreath.position.set(0, 0.4, 0.655); cottage.add(wreath);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.032, 0.026), redMat); bow.position.set(0, 0.325, 0.664); cottage.add(bow);
  for (const hy of [0.24, 0.46]) {
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.018), ironMat); hinge.position.set(-0.125, hy, 0.65); cottage.add(hinge);
  }
  const porch = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.34), darkWoodMat); porch.position.set(0, 0.78, 0.72); porch.rotation.x = 0.24; cottage.add(porch);
  const porchSnow = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.055, 0.36), snowMat); porchSnow.position.set(0, 0.82, 0.73); porchSnow.rotation.x = 0.24; cottage.add(porchSnow);
  // Резная планка на переднем крае козырька + 3 мини-флажка сверху!
  const porchTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.065, 0.032), darkWoodMat); porchTrim.position.set(0, 0.775, 0.90); cottage.add(porchTrim);
  for (const px of [-0.29, 0.29]) {
    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.62, 0.052), darkWoodMat); pCol.position.set(px, 0.44, 0.84); cottage.add(pCol);
  }
  const bulbColors = ['#ff5a5f', '#ffd166', '#4ade80', '#60a5fa', '#ff9f43'];
  const bulbMats = bulbColors.map((col) => new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, roughness: 0.25 }));
  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.32, 0.75, 0.89), new THREE.Vector3(-0.16, 0.7, 0.915),
    new THREE.Vector3(0.0, 0.68, 0.92), new THREE.Vector3(0.16, 0.7, 0.915), new THREE.Vector3(0.32, 0.75, 0.89),
  ]);
  cottage.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 18, 0.009, 5, false), ironMat));
  for (let li = 0; li < 5; li += 1) {
    const pt = wireCurve.getPoint(0.12 + li * 0.19);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.045, 4), ironMat); cord.position.set(pt.x, pt.y - 0.022, pt.z); cottage.add(cord);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.018, 5), ironMat); cap.position.set(pt.x, pt.y - 0.048, pt.z); cottage.add(cap);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 7, 7), bulbMats[li % bulbMats.length]);
    bulb.scale.set(0.95, 1.15, 0.95); bulb.position.set(pt.x, pt.y - 0.072, pt.z); cottage.add(bulb);
  }
  // Два симметричных тёплых настенных фонарика по бокам крыльца
  for (const lx of [-0.23, 0.23]) {
    const pCap = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.04, 6), ironMat); pCap.position.set(lx, 0.69, 0.68); cottage.add(pCap);
    const pLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.095, 6), glowGlassMat); pLamp.position.set(lx, 0.625, 0.68); cottage.add(pLamp);
    addGlowSprite(cottage, lx, 0.625, 0.72, 0.40, 0.62);
  }
  addSnowPoolLight(cottage, 0, 0.06, 0.98, 1.5, 1.1, 0.34);

  function addLitWindow(x, y, z, rotY = 0, s = 1, withBox = false, withShutters = false) {
    const wg = new THREE.Group();
    wg.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.065), darkWoodMat));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), glowGlassMat); glass.position.z = 0.035; wg.add(glass);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.02), darkWoodMat); barH.position.z = 0.042; wg.add(barH);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.28, 0.02), darkWoodMat); barV.position.z = 0.042; wg.add(barV);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.09), darkWoodMat); lintel.position.set(0, 0.185, 0.035); wg.add(lintel);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.12), snowMat); sill.position.set(0, -0.18, 0.048); wg.add(sill);
    if (withShutters) {
      for (const sx of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.32, 0.028), shutterGreenMat);
        sh.position.set(sx * 0.205, 0, 0.024); wg.add(sh);
        const latch = new THREE.Mesh(new THREE.SphereGeometry(0.012, 5, 5), goldMat);
        latch.position.set(sx * 0.18, -0.02, 0.042); wg.add(latch);
      }
    }
    if (withBox) {
      const wbox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.11), weatheredWoodMat); wbox.position.set(0, -0.22, 0.08); wg.add(wbox);
      for (let b = -1; b <= 1; b += 1) {
        const spr = new THREE.Mesh(new THREE.SphereGeometry(0.042, 5, 4), pineMidMat); spr.position.set(b * 0.09, -0.16, 0.09); wg.add(spr);
        const br = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 4), berryMat); br.position.set(b * 0.09 + 0.02, -0.14, 0.128); wg.add(br);
      }
    }
    addGlowSprite(wg, 0, 0, 0.13, 0.72 * s, 0.34);
    wg.position.set(x, y, z); wg.rotation.y = rotY; wg.scale.setScalar(s); cottage.add(wg);
  }
  addLitWindow(-0.5, 0.5, 0.59, 0, 1.0, true, true);
  addLitWindow(0.5, 0.5, 0.59, 0, 1.0, true, true);
  // Увеличенное верхнее окно на фронтоне — опущено чуть ниже (чисто, без «каши» из досок!)
  addLitWindow(0, 1.44, 0.635, 0, 1.18, true, true);
  // Симметричное окно на заднем фронтоне
  addLitWindow(0, 1.44, -0.635, Math.PI, 1.05, false, true);
  // Правое боковое окно над дровником убрано по просьбе пользователя!
  addLitWindow(-0.81, 0.5, 0.0, -Math.PI / 2, 1.0, false, true);
  addLitWindow(0, 0.5, -0.59, Math.PI, 1.0, false, true);

  // Сюрприз сзади дома для тех, кто повертит стол — весёлый 3D-снеговик (сдвинут в сторону от окна)!
  const smLX = -0.58, smLZ = -0.92;
  const smWX = cottage.position.x + (smLX * cCos + smLZ * cSin) * COTTAGE_SCALE;
  const smWZ = cottage.position.z + (-smLX * cSin + smLZ * cCos) * COTTAGE_SCALE;
  const smGY = snowHeightAt(smWX, smWZ);
  const snowman = new THREE.Group();
  const smSnowMat = new THREE.MeshStandardMaterial({ color: '#f4f8fc', roughness: 0.88 });
  const smBottom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), smSnowMat);
  smBottom.position.y = 0.14; smBottom.castShadow = true; snowman.add(smBottom);
  const smMid = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), smSnowMat);
  smMid.position.y = 0.37; smMid.castShadow = true; snowman.add(smMid);
  const smHead = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), smSnowMat);
  smHead.position.y = 0.555; smHead.castShadow = true; snowman.add(smHead);
  // Глазки, улыбка и пуговки из угольков
  for (const sx of [-0.036, 0.036]) {
    const se = new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 6), ironMat);
    se.position.set(sx, 0.58, 0.088); snowman.add(se);
  }
  for (let mi = -2; mi <= 2; mi += 1) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 5), ironMat);
    dot.position.set(mi * 0.018, 0.525 + Math.abs(mi) * 0.005, 0.092); snowman.add(dot);
  }
  for (const by of [0.33, 0.39, 0.44]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), ironMat);
    btn.position.set(0, by, 0.13); snowman.add(btn);
  }
  // Морковка-нос
  const carrot = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.125, 8),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6 })
  );
  carrot.rotation.x = Math.PI / 2; carrot.position.set(0, 0.555, 0.145); snowman.add(carrot);
  // Уютный красный шарфик с хвостиком
  const smScarf = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.026, 7, 16), redMat);
  smScarf.rotation.x = Math.PI / 2; smScarf.position.y = 0.468; snowman.add(smScarf);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.15, 0.02), redMat);
  scarfTail.position.set(0.068, 0.40, 0.098); scarfTail.rotation.z = 0.24; snowman.add(scarfTail);
  // Чёрный цилиндр с красной лентой
  const hatBrimS = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.02, 14), ironMat);
  hatBrimS.position.y = 0.635; snowman.add(hatBrimS);
  const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 14), redMat);
  hatRibbon.position.y = 0.658; snowman.add(hatRibbon);
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.086, 0.155, 14), ironMat);
  hatTop.position.y = 0.728; hatTop.castShadow = true; snowman.add(hatTop);
  // Ручки-веточки (машет тем, кто заглянул за дом!)
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.22, 6), darkWoodMat);
    arm.position.set(side * 0.18, 0.415, 0.0); arm.rotation.z = side > 0 ? -0.95 : 1.15; snowman.add(arm);
  }
  snowman.scale.setScalar(0.86);
  snowman.position.set(smWX, smGY - 0.015, smWZ);
  snowman.rotation.y = Math.PI - 0.58;
  tableGroup.add(snowman);

  // Крытый дровник в мировых координатах
  const shLX = 1.04, shLZ = 0.08;
  const shedWX = cottage.position.x + (shLX * cCos + shLZ * cSin) * COTTAGE_SCALE;
  const shedWZ = cottage.position.z + (-shLX * cSin + shLZ * cCos) * COTTAGE_SCALE;
  const shedGY = snowHeightAt(shedWX, shedWZ);
  const shed = new THREE.Group();
  shed.scale.setScalar(COTTAGE_SCALE); shed.position.set(shedWX, shedGY - 0.01, shedWZ); shed.rotation.y = cottage.rotation.y;
  const plinthH = Math.max(0.08, (shedGY - FELT_Y) / COTTAGE_SCALE + 0.05);
  const shedFloor = new THREE.Mesh(new THREE.BoxGeometry(0.48, plinthH, 0.74), darkWoodMat); shedFloor.position.y = -plinthH / 2 + 0.04; shed.add(shedFloor);
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.78), darkWoodMat); shedRoof.position.set(0, 0.56, 0); shedRoof.rotation.z = -0.32; shed.add(shedRoof);
  const shedSnow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.8), snowMat); shedSnow.position.set(0, 0.6, 0); shedSnow.rotation.z = -0.32; shed.add(shedSnow);
  for (const sz of [-0.32, 0.32]) {
    const spCol = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.05), darkWoodMat); spCol.position.set(0.19, 0.28, sz); shed.add(spCol);
  }
  for (let row = 0; row < 3; row += 1) for (let k = 0; k < 4; k += 1) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.34, 7), [darkWoodMat, logEndMat, logEndMat]);
    lg.rotation.z = Math.PI / 2; lg.position.set(0, 0.085 + row * 0.086, -0.18 + k * 0.12); shed.add(lg);
  }
  tableGroup.add(shed);

  const cottageLight = new THREE.PointLight('#ffaa44', 2.2, 4.4, 1.7);
  cottageLight.position.set(0, 0.82, 1.32); cottage.add(cottageLight);

  // Детализированный Санта-Клаус с мешком на крыше
  const santa = new THREE.Group();
  for (const bx of [-0.08, 0.08]) {
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.125, 0.185), ironMat); boot.position.set(bx, 0.062, 0.032); santa.add(boot);
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.068, 0.045, 8), whiteFurMat); bootCuff.position.set(bx, 0.13, 0); santa.add(bootCuff);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.17, 8), redMat); leg.position.set(bx, 0.21, 0); santa.add(leg);
  }
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.085, 12), whiteFurMat); coatHem.position.y = 0.285; santa.add(coatHem);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.215, 12, 10), redMat); torso.scale.set(1.04, 1.16, 0.96); torso.position.y = 0.49; torso.castShadow = true; santa.add(torso);
  // Мягкая изогнутая меховая полоска строго по форме живота (не торчит плоской палкой!)
  const trimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.66, 0.145),
    new THREE.Vector3(0, 0.56, 0.194),
    new THREE.Vector3(0, 0.46, 0.212),
    new THREE.Vector3(0, 0.36, 0.192),
    new THREE.Vector3(0, 0.285, 0.162),
  ]);
  const frontTrim = new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 16, 0.03, 8, false), whiteFurMat);
  santa.add(frontTrim);
  for (const [by, bz] of [[0.565, 0.225], [0.345, 0.22]]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 7, 6), goldMat);
    btn.position.set(0, by, bz);
    santa.add(btn);
  }
  const collarFur = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 7, 14), whiteFurMat); collarFur.rotation.x = Math.PI / 2; collarFur.position.y = 0.675; santa.add(collarFur);
  const beltS = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.03, 7, 16), ironMat); beltS.rotation.x = Math.PI / 2; beltS.position.y = 0.44; santa.add(beltS);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.088, 0.038), goldMat); buckle.position.set(0, 0.44, 0.218); santa.add(buckle);
  const bHole = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.042), ironMat); bHole.position.set(0, 0.44, 0.22); santa.add(bHole);
  const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 5, 7), redMat); lArm.position.set(-0.22, 0.56, 0.04); lArm.rotation.z = 0.72; santa.add(lArm);
  const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 5, 7), redMat); rArm.position.set(0.24, 0.62, 0.06); rArm.rotation.z = -1.1; santa.add(rArm);
  for (const [mx, my, mz] of [[-0.285, 0.65, 0.085], [0.34, 0.705, 0.085]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 6), redMat); m.position.set(mx, my, mz); santa.add(m);
  }
  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat); sHead.position.y = 0.805; santa.add(sHead);
  for (const sx of [-0.052, 0.052]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), ironMat); eye.position.set(sx, 0.835, 0.132); santa.add(eye);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.008, 5, 5), eyeSparkMat); gl.position.set(sx + 0.008, 0.844, 0.15); santa.add(gl);
    const brw = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.04, 4, 5), whiteFurMat); brw.rotation.z = sx > 0 ? Math.PI / 2 - 0.18 : Math.PI / 2 + 0.18; brw.position.set(sx, 0.878, 0.128); santa.add(brw);
    const chk = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), cheekMat); chk.scale.set(1.2, 0.85, 0.55); chk.position.set(sx * 1.48, 0.79, 0.118); santa.add(chk);
    const mst = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.068, 4, 6), whiteFurMat); mst.rotation.z = sx > 0 ? Math.PI / 2 - 0.34 : Math.PI / 2 + 0.34; mst.position.set(sx * 0.88, 0.755, 0.145); santa.add(mst);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0055, 5, 12), goldMat); rim.position.set(sx, 0.835, 0.138); santa.add(rim);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.006, 0.006), goldMat); bridge.position.set(0, 0.836, 0.142); santa.add(bridge);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 10, Math.PI), new THREE.MeshBasicMaterial({ color: '#7a2520' })); smile.rotation.z = Math.PI; smile.position.set(0, 0.738, 0.146); santa.add(smile);
  const beardMain = new THREE.Mesh(new THREE.SphereGeometry(0.142, 10, 8), whiteFurMat); beardMain.scale.set(1.06, 1.18, 0.82); beardMain.position.set(0, 0.675, 0.088); santa.add(beardMain);
  const sNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), cheekMat); sNose.position.set(0, 0.795, 0.155); santa.add(sNose);
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.042, 7, 14), whiteFurMat); hatBrim.rotation.x = Math.PI / 2 - 0.1; hatBrim.position.set(0, 0.915, 0); santa.add(hatBrim);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.142, 0.36, 10), redMat); hatCone.position.set(0, 1.075, -0.055); hatCone.rotation.x = -0.38; santa.add(hatCone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 6), whiteFurMat); pom.position.set(0, 1.21, -0.15); santa.add(pom);
  santa.scale.setScalar(0.92); santa.position.set(-0.22, 2.04, 0.16); santa.rotation.y = 0.28;
  cottage.add(santa);

  // Отдельно стоящий на заснеженной крыше бархатный красный мешок Деда Мороза с белым мехом (НЕ влипает в Санту!)
  const sackVelvetMat = new THREE.MeshStandardMaterial({ color: '#b51d24', roughness: 0.88, metalness: 0.02 });
  const santaSackGrp = new THREE.Group();
  // Силуэт мягкого перетянутого мешка (LatheGeometry): устойчивое донышко → пышный живот → перехват → рюш!
  const sackProfile = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.18, 0.00),
    new THREE.Vector2(0.27, 0.07),
    new THREE.Vector2(0.30, 0.22),
    new THREE.Vector2(0.27, 0.39),
    new THREE.Vector2(0.18, 0.54),
    new THREE.Vector2(0.115, 0.63),
    new THREE.Vector2(0.165, 0.72),
    new THREE.Vector2(0.145, 0.74),
    new THREE.Vector2(0.095, 0.65),
  ];
  const sackGeo = new THREE.LatheGeometry(sackProfile, 20);
  const sackBody = new THREE.Mesh(sackGeo, sackVelvetMat);
  sackBody.castShadow = true;
  sackBody.receiveShadow = true;
  santaSackGrp.add(sackBody);

  // Пушистая белая меховая опушка ровно вокруг горловины мешка (без клиппинга!)
  const sackFurRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.042, 8, 18), whiteFurMat);
  sackFurRing.rotation.x = Math.PI / 2; sackFurRing.position.y = 0.72; santaSackGrp.add(sackFurRing);
  for (let fi = 0; fi < 10; fi += 1) {
    const fa = (fi / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 6), whiteFurMat);
    puff.position.set(Math.cos(fa) * 0.155, 0.725 + (fi % 2) * 0.015, Math.sin(fa) * 0.155);
    santaSackGrp.add(puff);
  }
  // Золотой шнур-завязка ровно на перехвате горловины
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.022, 7, 16), goldMat);
  sackTie.rotation.x = Math.PI / 2; sackTie.position.y = 0.63; santaSackGrp.add(sackTie);

  // Два нарядных подарка и полосатая карамельная трость, аккуратно выглядывающие сверху
  const gBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), emeraldBaubleMat);
  gBox1.position.set(-0.04, 0.77, 0.0); gBox1.rotation.set(0.18, 0.42, 0.25); santaSackGrp.add(gBox1);
  const gRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.026), goldMat);
  gRib1.position.set(-0.04, 0.77, 0.0); gRib1.rotation.set(0.18, 0.42, 0.25); santaSackGrp.add(gRib1);

  const gBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), blueBaubleMat);
  gBox2.position.set(0.06, 0.74, 0.05); gBox2.rotation.set(-0.15, -0.35, -0.2); santaSackGrp.add(gBox2);
  const gRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.022), silverBaubleMat);
  gRib2.position.set(0.06, 0.74, 0.05); gRib2.rotation.set(-0.15, -0.35, -0.2); santaSackGrp.add(gRib2);

  // Красно-белый полосатый леденец-трость
  const caneTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#cc1e28';
    for (let i = -64; i < 128; i += 22) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 11, 0); ctx.lineTo(i - 20, 64); ctx.lineTo(i - 31, 64); ctx.closePath(); ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3);
    return t;
  })();
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.68, -0.02),
    new THREE.Vector3(0.09, 0.89, -0.01),
    new THREE.Vector3(0.125, 0.94, 0.0),
    new THREE.Vector3(0.16, 0.91, 0.01),
  ]);
  santaSackGrp.add(new THREE.Mesh(
    new THREE.TubeGeometry(caneCurve, 14, 0.019, 7, false),
    new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.35 })
  ));

  // Ставим мешок отдельно на заснеженный скат крыши рядом с Сантой (с лёгким наклоном к нему)
  santaSackGrp.position.set(-0.68, 1.48, 0.06);
  santaSackGrp.rotation.set(0.04, 0.25, 0.14);
  santaSackGrp.scale.setScalar(1.06);
  cottage.add(santaSackGrp);

  // Нарядная ёлка возле домика
  const cottagePine = createLushPine(1.48, 0.42);
  cottagePine.position.set(1.48, snowHeightAt(1.48, -1.78) - 0.04, -1.78);
  const tinselPts = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40, r = 0.41 * (1 - t * 0.78), a = t * Math.PI * 6.5;
    tinselPts.push(new THREE.Vector3(Math.cos(a) * r, 0.34 + t * 1.0, Math.sin(a) * r));
  }
  cottagePine.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tinselPts), 48, 0.014, 5, false), goldMat));
  const baubleMats = [redBaubleMat, goldMat, blueBaubleMat, silverBaubleMat, emeraldBaubleMat];
  for (let bi = 0; bi < 16; bi += 1) {
    const t = 0.1 + (bi / 16) * 0.74, r = 0.39 * (1 - t * 0.74), a = bi * 2.35;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), baubleMats[bi % baubleMats.length]);
    b.position.set(Math.cos(a) * r, 0.34 + t * 1.0, Math.sin(a) * r); cottagePine.add(b);
  }
  for (let i = 0; i < 14; i += 1) {
    const t = i / 13, r = 0.42 * (1 - t * 0.78), a = t * Math.PI * 6.5 + 0.35;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 5, 5), bulbMats[i % bulbMats.length]);
    bulb.position.set(Math.cos(a) * r, 0.34 + t * 1.0, Math.sin(a) * r); cottagePine.add(bulb);
  }
  // Яркая сияющая пятиконечная рождественская звезда на макушке ёлки
  function makeYellowStarGlowTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0, 'rgba(255, 252, 195, 1)');
    g.addColorStop(0.22, 'rgba(255, 224, 72, 0.88)');
    g.addColorStop(0.48, 'rgba(255, 190, 28, 0.34)');
    g.addColorStop(0.76, 'rgba(255, 165, 15, 0.08)');
    g.addColorStop(1, 'rgba(255, 150, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Мягкие лучи сияния (4 главных + 4 тонких диагональных)
    ctx.save();
    ctx.translate(128, 128);
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const isMain = i % 2 === 0;
      const len = isMain ? 118 : 74;
      const halfW = isMain ? 8 : 4.5;
      const rg = ctx.createLinearGradient(0, 0, len, 0);
      rg.addColorStop(0, isMain ? 'rgba(255, 248, 175, 0.85)' : 'rgba(255, 225, 95, 0.52)');
      rg.addColorStop(0.55, isMain ? 'rgba(255, 212, 58, 0.25)' : 'rgba(255, 200, 48, 0.12)');
      rg.addColorStop(1, 'rgba(255, 195, 30, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, -halfW);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, halfW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeFivePointStarShape(outerR, innerR) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const ang = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    return s;
  }

  const starGrp = new THREE.Group();
  starGrp.position.y = 1.61;
  // Крепление-конус на макушке ёлки
  const starHolder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.042, 0.16, 10),
    new THREE.MeshStandardMaterial({ color: '#ffd94a', emissive: '#ffae00', emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.45 })
  );
  starHolder.position.y = -0.11;
  starGrp.add(starHolder);

  // Объёмная пятиконечная звезда с мягким свечением (не темнеет под любым углом!)
  const starOuterGeo = new THREE.ExtrudeGeometry(makeFivePointStarShape(0.145, 0.062), {
    depth: 0.036, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.01, bevelSegments: 2,
  });
  starOuterGeo.center();
  const starOuterMat = new THREE.MeshStandardMaterial({
    color: '#ffe866',
    emissive: '#ffcb1a',
    emissiveIntensity: 1.9,
    roughness: 0.18,
    metalness: 0.15,
  });
  const starOuter = new THREE.Mesh(starOuterGeo, starOuterMat);
  starGrp.add(starOuter);

  // Ярко-жёлтая сердцевина для живого эффекта лампы
  const starInnerGeo = new THREE.ExtrudeGeometry(makeFivePointStarShape(0.095, 0.041), {
    depth: 0.064, bevelEnabled: false,
  });
  starInnerGeo.center();
  const starInner = new THREE.Mesh(starInnerGeo, new THREE.MeshBasicMaterial({ color: '#fff7ad' }));
  starGrp.add(starInner);

  // Лучистое жёлтое сияние и локальная подсветка верхних веток
  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeYellowStarGlowTexture(),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  starHalo.scale.setScalar(0.82);
  starGrp.add(starHalo);

  const starLight = new THREE.PointLight('#ffd84d', 1.5, 2.5, 1.8);
  starLight.castShadow = false;
  starGrp.add(starLight);

  cottagePine.add(starGrp);
  tableGroup.add(cottagePine);

  function addGiftBox(x, z, w, h, d, bMat, rMat, rot = 0) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat); box.position.y = h / 2; box.castShadow = true; g.add(box);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.015, h + 0.01, 0.032), rMat).translateY(h / 2));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.032, h + 0.01, d + 0.015), rMat).translateY(h / 2));
    g.position.set(x, snowHeightAt(x, z), z); g.rotation.y = rot; tableGroup.add(g);
  }
  addGiftBox(1.36, -1.32, 0.22, 0.15, 0.2, redMat, goldMat, 0.3);
  addGiftBox(1.66, -1.36, 0.17, 0.2, 0.17, pineMidMat, goldMat, -0.4);
  addGiftBox(1.22, -1.52, 0.15, 0.11, 0.15, blueBaubleMat, silverBaubleMat, 0.15);

  const smokeSprites = [];
  for (let i = 0; i < 9; i += 1) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    sp.userData.phase = i / 9; scene.add(sp); smokeSprites.push(sp);
  }

  // =========================================================
  // Левый низ: фонарь, лавочка, санки на бархате и маленькие шишки
  // =========================================================
  const blPine = createLushPine(1.2, 0.35); blPine.position.set(-3.58, snowHeightAt(-3.58, 1.48) - 0.04, 1.48); tableGroup.add(blPine);

  const lamp = new THREE.Group();
  lamp.position.set(-2.98, snowHeightAt(-2.98, 1.42) - 0.02, 1.42);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.14, 0.2, 7), ironMat); lBase.position.y = 0.1;
  const lRing = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 5, 12), ironMat); lRing.rotation.x = Math.PI / 2; lRing.position.y = 0.22;
  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 1.24, 7), ironMat); lPole.position.y = 0.78; lPole.castShadow = true;
  const lCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.08, 6), ironMat); lCollar.position.y = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const ang = (i / 4) * Math.PI * 2;
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.035, 1.18, Math.sin(ang) * 0.035),
      new THREE.Vector3(Math.cos(ang) * 0.11, 1.25, Math.sin(ang) * 0.11),
      new THREE.Vector3(Math.cos(ang) * 0.095, 1.38, Math.sin(ang) * 0.095),
    ]);
    lamp.add(new THREE.Mesh(new THREE.TubeGeometry(bc, 10, 0.014, 5, false), ironMat));
  }
  const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.088, 0.25, 6), glowGlassMat); lGlass.position.y = 1.56;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.27, 4), ironMat);
    bar.position.set(Math.cos(a) * 0.108, 1.56, Math.sin(a) * 0.108); lamp.add(bar);
  }
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.15, 6), ironMat); lCap.position.y = 1.755;
  const lFinial = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 5), ironMat); lFinial.position.y = 1.84;
  const lampLight = new THREE.PointLight('#ffb854', 2.4, 4.6, 1.8); lampLight.position.y = 1.56; lampLight.castShadow = false;
  const lampHalo = addGlowSprite(lamp, 0, 1.56, 0, 0.92, 0.62);
  addSnowPoolLight(lamp, 0, 0.04, 0, 1.65, 1.65, 0.28);
  lamp.add(lBase, lRing, lPole, lCollar, lGlass, lCap, lFinial, lampLight);
  tableGroup.add(lamp);

  const bench = new THREE.Group();
  bench.position.set(-2.56, snowHeightAt(-2.56, 1.78) - 0.02, 1.78); bench.rotation.y = 0.42;
  for (let i = 0; i < 3; i += 1) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 0.08), woodMat); seat.position.set(0, 0.25, -0.09 + i * 0.095); seat.castShadow = true; bench.add(seat);
  }
  for (let i = 0; i < 2; i += 1) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.085, 0.036), woodMat); back.position.set(0, 0.36 + i * 0.11, -0.145 - i * 0.025); back.rotation.x = -0.2; bench.add(back);
  }
  for (const sx of [-0.34, 0.34]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.28), ironMat); leg.position.set(sx, 0.14, 0); bench.add(leg);
    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 5, 12, Math.PI), ironMat); arm.rotation.y = Math.PI / 2; arm.position.set(sx, 0.29, 0.02); bench.add(arm);
  }
  tableGroup.add(bench);

  const sled = new THREE.Group();
  sled.position.set(-1.38, 0.125, 1.98); sled.rotation.y = 0.56;
  for (const rx of [-0.145, 0.145]) {
    const rc = new THREE.CatmullRomCurve3([new THREE.Vector3(rx, 0.025, -0.28), new THREE.Vector3(rx, 0.02, 0.18), new THREE.Vector3(rx, 0.06, 0.28), new THREE.Vector3(rx, 0.14, 0.31)]);
    const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 12, 0.018, 5, false), goldMat); rm.castShadow = true; sled.add(rm);
  }
  for (let i = 0; i < 4; i += 1) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.028, 0.085), woodMat); sl.position.set(0, 0.095, -0.17 + i * 0.105); sl.castShadow = true; sled.add(sl);
  }
  sled.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.14, 0.13, 0.3), new THREE.Vector3(0.0, 0.04, 0.44), new THREE.Vector3(0.14, 0.13, 0.3)]), 10, 0.01, 5, false), plasterMat));
  tableGroup.add(sled);

  function addPineCone(x, z, scale = 1, rotY = 0, tilt = 1.15) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 7), coneCoreMat); core.position.y = 0.17; g.add(core);
    for (let r = 0; r < 5; r += 1) {
      const t = r / 4, count = 7 - Math.floor(t * 2), rad = 0.092 * (1 - t * 0.58), y = 0.06 + r * 0.056;
      for (let k = 0; k < count; k += 1) {
        const a = (k / count) * Math.PI * 2 + r * 0.45;
        const sc = new THREE.Mesh(new THREE.SphereGeometry(0.044 * (1 - t * 0.25), 5, 4), coneScaleMat);
        sc.scale.set(1.15, 0.52, 1.45); sc.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); sc.rotation.set(0.32, -a + Math.PI / 2, 0); g.add(sc);
        if (r >= 2 && k % 2 === 0) {
          const fr = new THREE.Mesh(new THREE.SphereGeometry(0.022, 4, 4), snowMat);
          fr.scale.set(1.2, 0.45, 1.2); fr.position.set(Math.cos(a) * (rad + 0.024), y + 0.016, Math.sin(a) * (rad + 0.024)); g.add(fr);
        }
      }
    }
    g.scale.setScalar(scale); g.rotation.set(tilt, rotY, 0.15);
    g.position.set(x, snowHeightAt(x, z) + 0.028 * scale, z); tableGroup.add(g);
  }
  addPineCone(-3.34, 1.9, 0.56, 0.6, 1.25);
  addPineCone(-2.98, 2.08, 0.44, 2.1, 1.18);

  // =========================================================
  // Правый низ: сани Санта-Клауса в снегу + фонарь + ёлочка + шишка
  // =========================================================
  const brPine = createLushPine(1.22, 0.36); brPine.position.set(3.62, snowHeightAt(3.62, 1.54) - 0.04, 1.54); tableGroup.add(brPine);

  const santaSleigh = new THREE.Group();
  const slX = 2.28, slZ = 1.78;
  const sleighBaseY = Math.min(snowHeightAt(slX, slZ), snowHeightAt(slX - 0.42, slZ + 0.14), snowHeightAt(slX + 0.42, slZ - 0.14));
  santaSleigh.position.set(slX, sleighBaseY - 0.042, slZ);
  santaSleigh.rotation.y = 2.66;
  for (const rz of [-0.34, 0.34]) {
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.74, 0.04, rz), new THREE.Vector3(-0.1, 0.03, rz), new THREE.Vector3(0.46, 0.04, rz),
      new THREE.Vector3(0.76, 0.18, rz), new THREE.Vector3(0.88, 0.38, rz), new THREE.Vector3(0.74, 0.46, rz),
    ]);
    const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 22, 0.034, 7, false), goldMat); rm.castShadow = true; santaSleigh.add(rm);
    for (const sx of [-0.42, 0.24]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 6), goldMat); st.position.set(sx, 0.13, rz); santaSleigh.add(st);
    }
  }
  const slFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.1, 0.68), redMat); slFloor.position.set(-0.08, 0.24, 0); slFloor.castShadow = true; santaSleigh.add(slFloor);
  const slBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.72), redMat); slBack.position.set(-0.6, 0.52, 0); slBack.rotation.z = 0.24; slBack.castShadow = true; santaSleigh.add(slBack);
  const slBackGold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.76), goldMat); slBackGold.position.set(-0.66, 0.79, 0); slBackGold.rotation.z = 0.24; santaSleigh.add(slBackGold);
  const slFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.68), redMat); slFront.position.set(0.49, 0.39, 0); slFront.rotation.z = -0.22; santaSleigh.add(slFront);
  const slFrontGold = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.72), goldMat); slFrontGold.position.set(0.52, 0.55, 0); slFrontGold.rotation.z = -0.22; santaSleigh.add(slFrontGold);
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-0.58, 0); sideShape.lineTo(0.42, 0); sideShape.quadraticCurveTo(0.58, 0.08, 0.54, 0.28);
  sideShape.quadraticCurveTo(0.32, 0.34, 0.08, 0.26); sideShape.quadraticCurveTo(-0.28, 0.24, -0.58, 0.54); sideShape.closePath();
  const sideGeo = new THREE.ExtrudeGeometry(sideShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  for (const sz of [-0.36, 0.3]) {
    const pn = new THREE.Mesh(sideGeo, redMat); pn.position.set(-0.02, 0.24, sz); pn.castShadow = true; santaSleigh.add(pn);
  }
  const railL = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.6, 0.76, 0.34), new THREE.Vector3(-0.18, 0.5, 0.34), new THREE.Vector3(0.28, 0.54, 0.34), new THREE.Vector3(0.52, 0.52, 0.34)]);
  santaSleigh.add(new THREE.Mesh(new THREE.TubeGeometry(railL, 16, 0.022, 6, false), goldMat));
  santaSleigh.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railL.points.map((p) => new THREE.Vector3(p.x, p.y, -0.34))), 16, 0.022, 6, false), goldMat));
  [
    [-0.28, 0.42, -0.1, 0.3, 0.26, 0.28, emeraldBaubleMat, goldMat, 0.2],
    [-0.18, 0.42, 0.16, 0.26, 0.24, 0.24, blueBaubleMat, silverBaubleMat, -0.3],
    [0.12, 0.4, -0.06, 0.32, 0.22, 0.28, goldMat, redMat, 0.45],
    [-0.08, 0.62, 0.02, 0.24, 0.22, 0.22, redBaubleMat, goldMat, -0.2],
    [0.24, 0.52, 0.14, 0.18, 0.18, 0.18, silverBaubleMat, redMat, 0.5],
  ].forEach(([gx, gy, gz, w, h, d, bMat, rMat, rot]) => {
    const gb = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat); box.castShadow = true; gb.add(box);
    gb.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.015, h + 0.01, 0.035), rMat));
    gb.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, h + 0.01, d + 0.015), rMat));
    gb.position.set(gx, gy, gz); gb.rotation.y = rot; santaSleigh.add(gb);
  });
  santaSleigh.scale.setScalar(0.85);
  tableGroup.add(santaSleigh);

  const post = new THREE.Group();
  post.position.set(3.1, snowHeightAt(3.1, 1.48) - 0.02, 1.48);
  const pShaft = new THREE.Mesh(new THREE.BoxGeometry(0.095, 1.02, 0.095), weatheredWoodMat); pShaft.position.y = 0.51; pShaft.castShadow = true;
  const pArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.065, 0.065), weatheredWoodMat); pArm.position.set(-0.15, 0.94, 0);
  const pBrace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.045), weatheredWoodMat); pBrace.position.set(-0.1, 0.84, 0); pBrace.rotation.z = 0.78;
  const pChain = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.11, 5), ironMat); pChain.position.set(-0.28, 0.85, 0);
  const pLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 0.18, 6), glowGlassMat); pLantern.position.set(-0.28, 0.72, 0);
  const pRoof = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.09, 6), ironMat); pRoof.position.set(-0.28, 0.83, 0);
  const pLight = new THREE.PointLight('#ffa63a', 2.3, 4.2, 1.75); pLight.position.set(-0.28, 0.72, 0); pLight.castShadow = false;
  const postHalo = addGlowSprite(post, -0.28, 0.72, 0, 0.78, 0.6);
  addSnowPoolLight(post, -0.28, 0.04, 0, 1.5, 1.5, 0.28);
  post.add(pShaft, pArm, pBrace, pChain, pLantern, pRoof, pLight);
  tableGroup.add(post);

  addPineCone(3.48, 2.02, 0.5, -0.8, 1.22);

  // =========================================================
  // ЖИВЫЕ 3D-КАРТЫ (скруглённые углы, переливающееся золото, чёткая подсветка!)
  // =========================================================
  const CARD_W = 1.66;
  const CARD_H = 2.20;
  const CARD_R = 0.14;

  function makeNormalizedRoundedShapeGeo(w, h, r, segments = 16) {
    const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), segments);
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
    }
    uv.needsUpdate = true;
    return geo;
  }

  // Настоящая макро-фотография 24k золотой фольги (без швов!) + живой блик-перелив
  const goldTexLoader = new THREE.TextureLoader();
  const goldFoilTex = goldTexLoader.load('assets/scene/gold-foil.jpg');
  goldFoilTex.colorSpace = THREE.SRGBColorSpace;
  goldFoilTex.wrapS = THREE.MirroredRepeatWrapping;
  goldFoilTex.wrapT = THREE.MirroredRepeatWrapping;
  goldFoilTex.repeat.set(0.85, 0.85);
  goldFoilTex.anisotropy = 4;

  const cardRimMat = new THREE.MeshStandardMaterial({
    map: goldFoilTex,
    bumpMap: goldFoilTex,
    bumpScale: 0.014,
    emissiveMap: goldFoilTex,
    emissive: '#ffdf78',
    emissiveIntensity: 0.56,
    roughness: 0.18,
    metalness: 0.72,
  });

  // Полая скруглённая рамка для анимированного зеркального блика ТОЛЬКО по золотому канту
  function roundedRectPath(w, h, r) {
    const p = new THREE.Path();
    const x = -w / 2, y = -h / 2;
    p.moveTo(x + r, y); p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r);
    p.quadraticCurveTo(x, y, x + r, y);
    return p;
  }

  const cardGleamShape = roundedRectShape(CARD_W + 0.006, CARD_H + 0.006, CARD_R + 0.004);
  cardGleamShape.holes.push(roundedRectPath(CARD_W - 0.112, CARD_H - 0.112, CARD_R - 0.04));
  const cardGleamGeo = new THREE.ShapeGeometry(cardGleamShape, 16);
  cardGleamGeo.rotateX(-Math.PI / 2);

  const cardGleamUniforms = { uTime: { value: 0 } };
  const cardGleamMat = new THREE.ShaderMaterial({
    uniforms: cardGleamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vLocalPos;
      void main() {
        vLocalPos = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vLocalPos;
      uniform float uTime;
      void main() {
        float diag = vLocalPos.x * 0.72 + vLocalPos.y * 0.52;
        float sweep1 = sin(diag * 2.15 - uTime * 2.05);
        float glint1 = pow(max(0.0, sweep1), 9.0) * 0.92;

        float sweep2 = sin((vLocalPos.x * -0.58 + vLocalPos.y * 0.8) * 1.9 - uTime * 1.3 + 1.8);
        float glint2 = pow(max(0.0, sweep2), 6.0) * 0.36;

        float spark = pow(max(0.0, sin(vLocalPos.x * 6.8 + uTime * 3.0) * cos(vLocalPos.y * 5.6 - uTime * 2.4)), 12.0) * 0.62;

        float intensity = glint1 + glint2 + spark;
        vec3 col = mix(vec3(1.0, 0.84, 0.34), vec3(1.0, 0.98, 0.86), clamp(glint1 + spark, 0.0, 1.0));
        gl_FragColor = vec4(col, clamp(intensity, 0.0, 0.92));
      }
    `,
  });

  const cardRimGeo = new THREE.ExtrudeGeometry(roundedRectShape(CARD_W, CARD_H, CARD_R), {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 16,
  });
  cardRimGeo.center();
  cardRimGeo.rotateX(-Math.PI / 2);

  // Нормализуем UV у ободка, чтобы золотая фольга переливалась непрерывно по всему контуру
  (() => {
    const pos = cardRimGeo.attributes.position;
    const uv = cardRimGeo.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, (pos.getX(i) + CARD_W / 2) / CARD_W, (pos.getZ(i) + CARD_H / 2) / CARD_H);
    }
    uv.needsUpdate = true;
  })();

  const cardFaceGeo = makeNormalizedRoundedShapeGeo(CARD_W - 0.11, CARD_H - 0.11, CARD_R - 0.04, 16);
  cardFaceGeo.rotateX(-Math.PI / 2);
  const cardBackGeo = makeNormalizedRoundedShapeGeo(CARD_W - 0.11, CARD_H - 0.11, CARD_R - 0.04, 16);
  cardBackGeo.rotateX(Math.PI / 2);

  const backCardTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 340;
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(128, 170, 20, 128, 170, 220);
    bg.addColorStop(0, '#961e24');
    bg.addColorStop(1, '#580d12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 340);
    ctx.strokeStyle = 'rgba(255,214,132,0.12)'; ctx.lineWidth = 8;
    for (let i = -300; i < 600; i += 28) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - 220, 340); ctx.stroke(); }
    ctx.strokeStyle = '#f2ce74'; ctx.lineWidth = 9;
    drawRoundRect(ctx, 14, 14, 228, 312, 22); ctx.stroke();
    ctx.strokeStyle = 'rgba(248,226,163,0.45)'; ctx.lineWidth = 2.5;
    drawRoundRect(ctx, 26, 26, 204, 288, 16); ctx.stroke();

    // Изящная 6-лучевая кристаллическая снежинка по центру рубашки
    ctx.save();
    ctx.translate(128, 170);
    ctx.strokeStyle = '#f8e2a3';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -56); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, -36); ctx.lineTo(0, -24); ctx.lineTo(12, -36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, -48); ctx.lineTo(0, -40); ctx.lineTo(8, -48); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff5cf';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  const backCardMat = new THREE.MeshStandardMaterial({
    map: backCardTex,
    emissiveMap: backCardTex,
    emissive: '#ffffff',
    emissiveIntensity: 0.22,
    roughness: 0.45,
  });

  function drawRoundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFestiveEmblem(ctx, cx, cy, radius, isHP) {
    ctx.save();
    ctx.fillStyle = isHP ? 'rgba(233,196,106,0.12)' : 'rgba(130,210,170,0.12)';
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(233,196,106,0.68)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(248,226,163,0.38)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, radius - 10, 0, Math.PI * 2); ctx.stroke();

    // Восьмиконечная рождественская звезда внутри медальона
    ctx.fillStyle = '#f8e2a3';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? radius * 0.56 : radius * 0.22;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function makeCardCanvasTexture(card, settings, imgEl = null) {
    const c = document.createElement('canvas');
    c.width = 384; c.height = 512;
    const ctx = c.getContext('2d');
    const isHP = card.packId === 'harry-potter';
    const isPureImg = settings.format === 'fun' || (settings.cardView === 'combined' && card.cardType === 'image');
    const isMixed = settings.format === 'study' && settings.cardView === 'word-image';

    if (isPureImg) {
      const bg = ctx.createRadialGradient(192, 236, 20, 192, 256, 300);
      bg.addColorStop(0, isHP ? '#291c22' : '#184434');
      bg.addColorStop(1, '#091b14');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 384, 512);
      if (imgEl) {
        const ir = imgEl.width / imgEl.height, cr = 384 / 512;
        let dw = 384, dh = 512, dx = 0, dy = 0;
        if (ir > cr) { dw = 512 * ir; dx = (384 - dw) / 2; }
        else { dh = 384 / ir; dy = (512 - dh) / 2; }
        ctx.drawImage(imgEl, dx, dy, dw, dh);
      } else {
        drawFestiveEmblem(ctx, 192, 226, 72, isHP);
        ctx.fillStyle = '#f8e2a3'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
        ctx.fillText(card.en, 192, 360, 320);
        ctx.fillStyle = 'rgba(248,226,163,0.62)'; ctx.font = 'bold 15px sans-serif';
        ctx.fillText('ILLUSTRATION COMING SOON', 192, 396, 300);
      }
      // Бейдж вселенной (без лишней внутренней квадратной рамки — теперь контур 3D переливающийся золотой!)
      ctx.fillStyle = 'rgba(8,22,18,0.82)';
      drawRoundRect(ctx, 22, 22, 160, 38, 19); ctx.fill();
      ctx.fillStyle = '#f8e2a3'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isHP ? 'HOGWARTS' : 'HOME ALONE', 102, 47);
    } else if (isMixed) {
      const bg = ctx.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0, '#fffdf8'); bg.addColorStop(1, isHP ? '#f3e7ce' : '#e7f2ea');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 384, 512);
      ctx.fillStyle = isHP ? '#6f1d1d' : '#164736';
      ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isHP ? 'HOGWARTS' : 'HOME ALONE', 192, 46);
      ctx.save();
      drawRoundRect(ctx, 24, 64, 336, 364, 22); ctx.clip();
      ctx.fillStyle = '#102a20'; ctx.fillRect(24, 64, 336, 364);
      if (imgEl) {
        const ir = imgEl.width / imgEl.height, cr = 336 / 364;
        let dw = 336, dh = 364, dx = 24, dy = 64;
        if (ir > cr) { dw = 364 * ir; dx = 24 + (336 - dw) / 2; }
        else { dh = 336 / ir; dy = 64 + (364 - dh) / 2; }
        ctx.drawImage(imgEl, dx, dy, dw, dh);
      } else {
        drawFestiveEmblem(ctx, 192, 246, 62, isHP);
      }
      ctx.restore();
      ctx.fillStyle = '#18271f'; ctx.font = 'bold 31px Georgia'; ctx.textAlign = 'center';
      ctx.fillText(card.en, 192, 472, 330);
    } else {
      const bg = ctx.createRadialGradient(192, 256, 30, 192, 256, 310);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, isHP ? '#f2e5c5' : '#e2efe6');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 384, 512);
      ctx.strokeStyle = 'rgba(196,150,52,0.48)'; ctx.lineWidth = 3;
      drawRoundRect(ctx, 20, 20, 344, 472, 24); ctx.stroke();

      ctx.fillStyle = isHP ? 'rgba(127,29,29,0.12)' : 'rgba(29,78,62,0.14)';
      drawRoundRect(ctx, 102, 44, 180, 36, 18); ctx.fill();
      ctx.fillStyle = isHP ? '#6f1d1d' : '#164736';
      ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(isHP ? 'HOGWARTS' : 'HOME ALONE', 192, 68);

      // Перенос длинного слова/фразы
      ctx.fillStyle = '#16241d'; ctx.font = 'bold 46px Georgia';
      const words = card.en.split(' ');
      const lines = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(test).width > 290 && cur) { lines.push(cur); cur = w; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      const lineH = 56;
      const startY = 256 - ((lines.length - 1) * lineH) / 2;
      lines.forEach((ln, i) => ctx.fillText(ln, 192, startY + i * lineH, 310));

      ctx.fillStyle = 'rgba(184,140,50,0.22)';
      drawRoundRect(ctx, 112, 412, 160, 38, 19); ctx.fill();
      ctx.fillStyle = '#795712'; ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`${card.level} • WORD`, 192, 437);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makePlaceholderSlot(x, z) {
    const g = new THREE.Group();
    const pts2d = roundedRectShape(CARD_W + 0.04, CARD_H + 0.04, CARD_R + 0.02).getPoints(24);
    const pts3d = pts2d.map((p) => new THREE.Vector3(p.x, 0.138, p.y));
    const border = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts3d),
      new THREE.LineDashedMaterial({ color: '#e9c46a', opacity: 0.5, transparent: true, dashSize: 0.12, gapSize: 0.08 })
    );
    border.computeLineDistances();
    g.add(border);
    g.position.set(x, 0, z);
    tableGroup.add(g);
  }
  makePlaceholderSlot(-1.04, 0.04);
  makePlaceholderSlot(1.04, 0.04);

  // Физические 3D-стопки закрытых колод прямо на зелёном бархате!
  const deckEdgeTex = (() => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe5cf'; ctx.fillRect(0, 0, 16, 128);
    for (let y = 0; y < 128; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(130, 96, 40, 0.42)' : 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(0, y, 16, 1.5);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const deckEdgeMat = new THREE.MeshStandardMaterial({ map: deckEdgeTex, roughness: 0.65, metalness: 0.08 });
  const DECK_SCALE = 0.58;
  const closedStackUnitGeo = new THREE.ExtrudeGeometry(roundedRectShape(CARD_W * DECK_SCALE, CARD_H * DECK_SCALE, CARD_R * DECK_SCALE), {
    depth: 1,
    bevelEnabled: false,
    curveSegments: 12,
  });
  closedStackUnitGeo.rotateX(-Math.PI / 2);

  const deckFaceGeo = makeNormalizedRoundedShapeGeo((CARD_W - 0.08) * DECK_SCALE, (CARD_H - 0.08) * DECK_SCALE, (CARD_R - 0.02) * DECK_SCALE, 12);
  deckFaceGeo.rotateX(-Math.PI / 2);
  const deckTopRimGeo = new THREE.ExtrudeGeometry(roundedRectShape(CARD_W * DECK_SCALE, CARD_H * DECK_SCALE, CARD_R * DECK_SCALE), {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 12,
  });
  deckTopRimGeo.center();
  deckTopRimGeo.rotateX(-Math.PI / 2);
  (() => {
    const pos = deckTopRimGeo.attributes.position;
    const uv = deckTopRimGeo.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      uv.setXY(i, (pos.getX(i) + (CARD_W * DECK_SCALE) / 2) / (CARD_W * DECK_SCALE), (pos.getZ(i) + (CARD_H * DECK_SCALE) / 2) / (CARD_H * DECK_SCALE));
    }
    uv.needsUpdate = true;
  })();

  function createClosedDeckProp(x, z, rotY) {
    const grp = new THREE.Group();
    grp.position.set(x, FELT_Y, z);
    grp.rotation.y = rotY;

    const pts2d = roundedRectShape(CARD_W * DECK_SCALE + 0.04, CARD_H * DECK_SCALE + 0.04, CARD_R * DECK_SCALE + 0.02).getPoints(18);
    const outline = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts2d.map((p) => new THREE.Vector3(p.x, 0.015, p.y))),
      new THREE.LineDashedMaterial({ color: '#e9c46a', opacity: 0.36, transparent: true, dashSize: 0.08, gapSize: 0.06 })
    );
    outline.computeLineDistances();
    grp.add(outline);

    const body = new THREE.Mesh(closedStackUnitGeo, deckEdgeMat);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const topCap = new THREE.Group();
    const topRim = new THREE.Mesh(deckTopRimGeo, cardRimMat);
    topRim.castShadow = true;
    const topBack = new THREE.Mesh(deckFaceGeo, backCardMat);
    topBack.position.y = 0.014;
    topCap.add(topRim, topBack);
    grp.add(topCap);

    tableGroup.add(grp);
    return {
      setCount(n) {
        if (n <= 0) {
          body.visible = false;
          topCap.visible = false;
          return;
        }
        body.visible = true;
        topCap.visible = true;
        const h = Math.max(0.03, Math.min(26, n) * 0.019);
        body.scale.y = h;
        topCap.position.y = h + 0.008;
      },
    };
  }

  const oppClosedDeck = createClosedDeckProp(-2.54, 0.08, 0.14);
  const meClosedDeck = createClosedDeckProp(2.84, 0.28, -0.18);

  const cardSlotState = {
    opp: { mesh: null, uid: null, flipProg: 1, x: -1.04, z: 0.04, rotY: -0.05 },
    me: { mesh: null, uid: null, flipProg: 1, x: 1.04, z: 0.03, rotY: 0.045 },
  };
  const imgCache = new Map();

  function disposeCardMesh(grp) {
    if (!grp) return;
    tableGroup.remove(grp);
    const faceMesh = grp.userData?.faceMesh;
    if (faceMesh?.material) {
      if (faceMesh.material.map) faceMesh.material.map.dispose();
      faceMesh.material.dispose();
    }
  }

  function setCardVisual(side, card, settings) {
    const info = cardSlotState[side];
    if (!card) {
      if (info.mesh) { disposeCardMesh(info.mesh); info.mesh = null; }
      info.uid = null;
      return;
    }
    const key = `${card.uid || card.id}_${settings.format}_${settings.cardView}`;
    if (info.uid === key && info.mesh) return;

    const needsImg = Boolean(card.hasImage) && card.cardType === 'image' && (settings.format === 'fun' || settings.cardView === 'combined' || settings.cardView === 'word-image');
    const cachedImg = needsImg ? imgCache.get(card.image) : null;
    const frontTex = makeCardCanvasTexture(card, settings, cachedImg || null);
    // Мягкая внутренняя подсветка карты: остаётся яркой и чёткой даже в тенях стола!
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      emissiveMap: frontTex,
      emissive: '#fff9ec',
      emissiveIntensity: 0.44,
      roughness: 0.45,
      metalness: 0.0,
    });

    if (info.mesh) disposeCardMesh(info.mesh);

    const cardGrp = new THREE.Group();
    const rimMesh = new THREE.Mesh(cardRimGeo, cardRimMat);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = false;
    const gleamMesh = new THREE.Mesh(cardGleamGeo, cardGleamMat);
    gleamMesh.position.y = 0.0235;
    const faceMesh = new THREE.Mesh(cardFaceGeo, frontMat);
    faceMesh.position.y = 0.022;
    faceMesh.receiveShadow = false;
    const backMesh = new THREE.Mesh(cardBackGeo, backCardMat);
    backMesh.position.y = -0.022;
    cardGrp.add(rimMesh, gleamMesh, faceMesh, backMesh);
    cardGrp.userData.faceMesh = faceMesh;

    cardGrp.position.set(info.x, 0.165, info.z);
    cardGrp.rotation.y = info.rotY;
    tableGroup.add(cardGrp);
    info.mesh = cardGrp;
    info.uid = key;
    info.flipProg = 0;

    if (needsImg && !imgCache.has(card.image)) {
      const im = new Image();
      im.src = card.image;
      im.onload = () => {
        imgCache.set(card.image, im);
        if (info.uid === key && info.mesh) {
          const updated = makeCardCanvasTexture(card, settings, im);
          const fm = info.mesh.userData.faceMesh;
          if (fm?.material) {
            if (fm.material.map) fm.material.map.dispose();
            fm.material.map = updated;
            fm.material.emissiveMap = updated;
            fm.material.needsUpdate = true;
          }
        }
      };
    }
  }

  function syncGameState(state, mySlot) {
    if (!state) return;
    const opp = mySlot === 'p1' ? 'p2' : 'p1';
    const oppDeck = state.decks?.[opp] || [];
    const meDeck = state.decks?.[mySlot] || [];
    const oppPile = state.piles?.[opp] || [];
    const mePile = state.piles?.[mySlot] || [];
    const oppTop = oppPile.length ? oppPile[oppPile.length - 1] : null;
    const meTop = mePile.length ? mePile[mePile.length - 1] : null;
    oppClosedDeck.setCount(oppDeck.length);
    meClosedDeck.setCount(meDeck.length);
    setCardVisual('opp', oppTop, state.settings);
    setCardVisual('me', meTop, state.settings);
  }

  // Падающие круглые 3D-снежинки
  const snowCount = 160;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i += 1) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 14;
    snowPositions[i * 3 + 1] = Math.random() * 8 + 0.4;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    map: snowflakeTex, size: 0.16, transparent: true, opacity: 0.82, depthWrite: false,
  }));
  scene.add(snowPts);

  function onResize() {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    LOCKED_TARGET.z = computeTargetZ();
    const nextDist = computeDefaultDist();
    controls.maxDistance = Math.max(22.0, nextDist + 4.0);
    if (!isDragging) {
      userZoomDist = nextDist;
    }
  }
  window.addEventListener('resize', onResize);

  let active = false;
  let rafId = null;
  const smokeOrigin = new THREE.Vector3();
  const clock = new THREE.Clock();

  function animate() {
    if (!active) return;
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (!isDragging) {
      camera.position.lerp(lockedPosFromDist(userZoomDist), 0.085);
      controls.target.lerp(LOCKED_TARGET, 0.085);
    }

    const fl1 = 1 + Math.sin(t * 5.2) * 0.06;
    const fl2 = 1 + Math.sin(t * 4.4 + 1.3) * 0.055;
    lampLight.intensity = 2.4 * fl1; lampHalo.material.opacity = 0.62 * fl1;
    pLight.intensity = 2.3 * fl2; postHalo.material.opacity = 0.6 * fl2;
    cottageLight.intensity = 2.2 + Math.sin(t * 3.1) * 0.14;
    const starPulse = 1 + Math.sin(t * 3.6) * 0.09;
    starHalo.scale.setScalar(0.82 * starPulse);
    starHalo.material.opacity = 0.86 + Math.sin(t * 3.6) * 0.12;
    starLight.intensity = 1.45 * starPulse;
    starOuterMat.emissiveIntensity = 1.75 + Math.sin(t * 3.6) * 0.35;

    chimCap.getWorldPosition(smokeOrigin);
    smokeSprites.forEach((sp) => {
      const prog = (t * 0.22 + sp.userData.phase) % 1;
      sp.position.set(
        smokeOrigin.x + Math.sin(prog * 5 + sp.userData.phase * 7) * 0.12 + prog * 0.45,
        smokeOrigin.y + 0.14 + prog * 1.4,
        smokeOrigin.z - prog * 0.18
      );
      sp.scale.setScalar(0.28 + prog * 0.8);
      sp.material.opacity = Math.sin(prog * Math.PI) * 0.46;
    });

    const pos = snowGeo.attributes.position;
    for (let i = 0; i < snowCount; i += 1) {
      let y = pos.getY(i) - 0.014;
      let x = pos.getX(i) + Math.sin(t * 0.55 + i) * 0.0025;
      if (y < -0.6) { y = 7.8; x = (Math.random() - 0.5) * 14; }
      pos.setY(i, y); pos.setX(i, x);
    }
    pos.needsUpdate = true;

    // Анимация переворота открывающихся 3D-карт + живой блик настоящей золотой фольги
    cardGleamUniforms.uTime.value = t;
    goldFoilTex.offset.x = Math.sin(t * 0.42) * 0.08;
    goldFoilTex.offset.y = Math.cos(t * 0.31) * 0.06;
    cardRimMat.emissiveIntensity = 0.56 + Math.sin(t * 2.4) * 0.14;

    for (const side of ['opp', 'me']) {
      const info = cardSlotState[side];
      if (!info.mesh) continue;
      if (info.flipProg < 1) {
        info.flipProg = Math.min(1, info.flipProg + 0.075);
        const ease = 1 - Math.pow(1 - info.flipProg, 3);
        info.mesh.rotation.z = (1 - ease) * Math.PI;
        info.mesh.position.y = 0.165 + Math.sin(ease * Math.PI) * 0.72;
      } else {
        info.mesh.rotation.z = 0;
        info.mesh.position.y = 0.165;
      }
    }

    controls.update();
    if (typeof options.onFrame === 'function') {
      options.onFrame(t, camera, controls, scene);
    }
    renderer.render(scene, camera);
  }

  function setActive(flag) {
    active = Boolean(flag);
    if (active) {
      onResize();
      if (!rafId) animate();
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  let shakeTimer = null;
  const baseTableX = tableGroup.position.x;
  function shake() {
    clearInterval(shakeTimer);
    let shakes = 0;
    shakeTimer = setInterval(() => {
      shakes += 1;
      tableGroup.position.x = baseTableX + (shakes % 2 === 0 ? 0.12 : -0.12) * Math.max(0, 1 - shakes / 8);
      if (shakes >= 8) {
        clearInterval(shakeTimer);
        shakeTimer = null;
        tableGroup.position.x = baseTableX;
      }
    }, 36);
  }

  return { setActive, syncGameState, shake, scene, camera, controls, renderer };
}
