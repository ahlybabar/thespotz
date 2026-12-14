/**
 * High-Detail 3D Architectural Context & Maquette Model of "D SPOT by MAGAHIS"
 * Features: Balanced ArchViz PBR lighting, ExtrudeGeometry roof & parapets (zero Z-fighting),
 * depth-sorted glazing (zero furniture flicker), rich 1F & 2F café interiors,
 * instanced wind-swaying grass, botanical multi-branch trees, and responsive touch support.
 */
(function initDSpot3D() {
  const viewport = document.getElementById('dspot-3d-viewport');
  const canvas = document.getElementById('dspot-3d-canvas');
  const loaderEl = document.getElementById('dspot-3d-loader');
  const loaderText = document.getElementById('dspot-3d-loader-text');

  if (!viewport || !canvas) return;

  function showLoadError(msg) {
    if (loaderText) loaderText.textContent = msg;
    const spinner = loaderEl ? loaderEl.querySelector('.building-3d__spinner') : null;
    if (spinner) spinner.style.display = 'none';
  }

  if (typeof window.THREE === 'undefined' || typeof window.THREE.OrbitControls === 'undefined') {
    showLoadError('3D engine failed to load. Please refresh the page.');
    return;
  }

  const THREE = window.THREE;

  try {
    // ===== SCENE, CAMERA & RENDERER =====
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e7e1d3');
    scene.fog = new THREE.FogExp2('#e7e1d3', 0.0055);

    const initW = canvas.clientWidth || viewport.clientWidth || 800;
    const initH = Math.max(1, canvas.clientHeight || viewport.clientHeight || 540);
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.25, 160);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.outputEncoding = THREE.sRGBEncoding;

    // ===== SUBTLE IMAGE-BASED LIGHTING (PMREM RoomEnvironment) =====
    if (typeof THREE.RoomEnvironment === 'function') {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envRT = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    }

    // ===== ORBIT CONTROLS (Desktop + Tablet/Mobile Touch) =====
    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 34;
    controls.maxPolarAngle = Math.PI * 0.478;
    controls.minPolarAngle = 0.14;
    controls.zoomSpeed = 0.95;
    controls.rotateSpeed = 0.78;
    controls.panSpeed = 0.7;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.58;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    // Camera Presets
    const PRESETS = {
      hero: {
        pos: new THREE.Vector3(10.6, 8.6, 15.6),
        target: new THREE.Vector3(0.0, 2.85, 0.45),
      },
      front: {
        pos: new THREE.Vector3(0.0, 3.85, 16.2),
        target: new THREE.Vector3(0.0, 3.45, 1.1),
      },
      secondfloor: {
        pos: new THREE.Vector3(-0.3, 5.35, 7.4),
        target: new THREE.Vector3(-0.2, 4.75, 0.8),
      },
      interior: {
        pos: new THREE.Vector3(-0.3, 1.85, 7.2),
        target: new THREE.Vector3(-0.15, 1.45, 0.95),
      },
      aerial: {
        pos: new THREE.Vector3(-10.8, 15.0, 13.8),
        target: new THREE.Vector3(0.0, 2.35, 0.35),
      },
    };

    function getResponsivePresetPos(preset) {
      const w = canvas.clientWidth || viewport.clientWidth || 800;
      const h = Math.max(1, canvas.clientHeight || viewport.clientHeight || 540);
      const aspect = w / h;
      if (aspect >= 1.1) return preset.pos.clone();
      const pullFactor = Math.min(1.58, 1.18 / Math.max(0.58, aspect));
      const offset = preset.pos.clone().sub(preset.target).multiplyScalar(pullFactor);
      return preset.target.clone().add(offset);
    }

    camera.position.copy(getResponsivePresetPos(PRESETS.hero));
    controls.target.copy(PRESETS.hero.target);
    controls.update();

    // ===== PROCEDURAL PBR TEXTURES =====
    function setTexSRGB(tex) {
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function createStuccoTexture() {
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ddd2bf';
      ctx.fillRect(0, 0, size, size);

      const imgData = ctx.getImageData(0, 0, size, size);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * 14;
        d[i] = Math.min(255, Math.max(0, d[i] + n));
        d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
        d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n * 0.9));
      }
      ctx.putImageData(imgData, 0, 0);

      ctx.strokeStyle = 'rgba(110, 98, 78, 0.12)';
      ctx.lineWidth = 2;
      for (let y = 128; y < size; y += 128) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      return setTexSRGB(tex);
    }

    function createWoodTexture(baseHex, darkHex, planks) {
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);

      const plankH = size / planks;
      for (let p = 0; p < planks; p++) {
        const y0 = p * plankH;
        const shade = (Math.random() - 0.5) * 18;
        ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0}, ${shade > 0 ? 220 : 0}, ${shade > 0 ? 180 : 0}, ${Math.abs(shade) / 140})`;
        ctx.fillRect(0, y0, size, plankH);

        for (let g = 0; g < 18; g++) {
          ctx.strokeStyle = `rgba(34, 14, 5, ${0.08 + Math.random() * 0.12})`;
          ctx.lineWidth = 1 + Math.random() * 1.5;
          ctx.beginPath();
          const gy = y0 + Math.random() * plankH;
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(
            size * 0.33,
            gy + (Math.random() - 0.5) * 6,
            size * 0.66,
            gy + (Math.random() - 0.5) * 6,
            size,
            gy
          );
          ctx.stroke();
        }

        ctx.fillStyle = darkHex;
        ctx.fillRect(0, y0, size, 2.5);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return setTexSRGB(tex);
    }

    function createPaverTexture() {
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#7c6d5e';
      ctx.fillRect(0, 0, size, size);

      const rows = 16;
      const cols = 8;
      const bh = size / rows;
      const bw = size / cols;
      const tones = ['#aa8169', '#99725c', '#b48b72', '#8f6953', '#a37b63'];

      for (let r = 0; r < rows; r++) {
        const offset = r % 2 === 0 ? 0 : bw * 0.5;
        for (let col = -1; col <= cols; col++) {
          ctx.fillStyle = tones[(r * 7 + col * 3 + 10) % tones.length];
          ctx.fillRect(col * bw + offset + 1.5, r * bh + 1.5, bw - 3, bh - 3);
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 4);
      return setTexSRGB(tex);
    }

    function createRoadTexture() {
      const w = 1024;
      const h = 256;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');

      ctx.fillStyle = '#3d3f42';
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 5500; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, 2, 2);
      }

      ctx.fillStyle = 'rgba(235, 229, 214, 0.72)';
      for (let x = 24; x < w; x += 92) {
        ctx.fillRect(x, h * 0.48, 50, 7);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(2, 1);
      return setTexSRGB(tex);
    }

    function createDLogoTexture() {
      const size = 1024;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      ctx.fillStyle = '#f5ede0';
      ctx.save();
      ctx.font = '700 840px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('D', size * 0.49, size * 0.53);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(size * 0.39, size * 0.27);
      ctx.lineTo(size * 0.53, size * 0.27);
      ctx.bezierCurveTo(size * 0.72, size * 0.27, size * 0.74, size * 0.75, size * 0.53, size * 0.75);
      ctx.lineTo(size * 0.39, size * 0.75);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#f5ede0';
      ctx.strokeStyle = '#f5ede0';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(size * 0.43, size * 0.51);
      ctx.lineTo(size * 0.60, size * 0.51);
      ctx.quadraticCurveTo(size * 0.59, size * 0.65, size * 0.515, size * 0.65);
      ctx.quadraticCurveTo(size * 0.44, size * 0.65, size * 0.43, size * 0.51);
      ctx.closePath();
      ctx.fill();

      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(size * 0.615, size * 0.565, 28, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(size * 0.40, size * 0.68);
      ctx.quadraticCurveTo(size * 0.515, size * 0.705, size * 0.63, size * 0.68);
      ctx.stroke();

      ctx.lineWidth = 13;
      [-0.04, 0, 0.04].forEach((dx, idx) => {
        const x = size * (0.515 + dx);
        const topY = size * (idx === 1 ? 0.36 : 0.385);
        ctx.beginPath();
        ctx.moveTo(x, size * 0.475);
        ctx.quadraticCurveTo(x - 14, size * 0.435, x + 6, topY);
        ctx.stroke();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return setTexSRGB(tex);
    }

    function createSignageTexture() {
      const w = 2048;
      const h = 768;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      ctx.shadowColor = 'rgba(38, 25, 14, 0.38)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 9;

      ctx.fillStyle = '#533f2d';
      ctx.font = '700 296px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('D SPOT', w * 0.5, h * 0.43);

      ctx.shadowBlur = 9;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = '#473626';
      ctx.font = '600 68px "Instrument Sans", "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('by MAGAHIS', w * 0.635, h * 0.71);

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return setTexSRGB(tex);
    }

    function createLeafClusterTexture() {
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      const leafShades = ['#c6c6c6', '#dadada', '#eaeaea', '#b4b4b4', '#f7f7f7'];
      for (let i = 0; i < 160; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.pow(Math.random(), 0.55) * (size * 0.36);
        const cx = size * 0.5 + Math.cos(angle) * dist;
        const cy = size * 0.5 + Math.sin(angle) * dist;
        const rx = 18 + Math.random() * 20;
        const ry = 10 + Math.random() * 11;
        const rot = angle + (Math.random() - 0.5) * 1.1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = leafShades[i % leafShades.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return setTexSRGB(tex);
    }

    // ===== BALANCED PBR MATERIALS (Low envMapIntensity prevents white blowout!) =====
    const stuccoTex = createStuccoTexture();
    const woodSoffitTex = createWoodTexture('#7c4c2b', '#4d2b15', 10);
    woodSoffitTex.repeat.set(0.28, 0.28);
    const woodTrimTex = createWoodTexture('#683b1e', '#40210e', 4);
    const paverTex = createPaverTexture();
    const roadTex = createRoadTexture();
    const dLogoTex = createDLogoTexture();
    const leafClusterTex = createLeafClusterTexture();

    const matStucco = new THREE.MeshStandardMaterial({
      map: stuccoTex,
      bumpMap: stuccoTex,
      bumpScale: 0.014,
      color: '#ded3c0',
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.18,
    });
    const matStuccoShade = new THREE.MeshStandardMaterial({
      map: stuccoTex,
      bumpMap: stuccoTex,
      bumpScale: 0.014,
      color: '#cfc3ae',
      roughness: 0.9,
      metalness: 0.01,
      envMapIntensity: 0.16,
    });
    const matWoodDark = new THREE.MeshStandardMaterial({
      map: woodTrimTex,
      bumpMap: woodTrimTex,
      bumpScale: 0.018,
      color: '#6b3d20',
      roughness: 0.65,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });
    const matWoodWarm = new THREE.MeshStandardMaterial({
      map: woodSoffitTex,
      bumpMap: woodSoffitTex,
      bumpScale: 0.018,
      color: '#8e5833',
      roughness: 0.62,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });
    const matOakFurniture = new THREE.MeshStandardMaterial({
      map: woodTrimTex,
      color: '#9c663e',
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.3,
    });
    const matMullion = new THREE.MeshStandardMaterial({
      color: '#7d4a28',
      roughness: 0.54,
      metalness: 0.06,
      envMapIntensity: 0.3,
    });
    const matRoofTrim = new THREE.MeshStandardMaterial({
      color: '#34302c',
      roughness: 0.5,
      metalness: 0.3,
      envMapIntensity: 0.45,
    });
    const matChrome = new THREE.MeshStandardMaterial({
      color: '#cfd4d8',
      roughness: 0.22,
      metalness: 0.85,
      envMapIntensity: 0.8,
    });
    const matGlass = new THREE.MeshPhysicalMaterial({
      color: '#bad2de',
      roughness: 0.08,
      metalness: 0.06,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      reflectivity: 0.85,
      envMapIntensity: 0.85,
    });
    const matPaver = new THREE.MeshStandardMaterial({
      map: paverTex,
      bumpMap: paverTex,
      bumpScale: 0.022,
      color: '#d4c3b4',
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.14,
    });
    const matCurb = new THREE.MeshStandardMaterial({
      color: '#c9c0b0',
      roughness: 0.86,
      envMapIntensity: 0.14,
    });
    const matAsphalt = new THREE.MeshStandardMaterial({
      map: roadTex,
      roughness: 0.9,
      envMapIntensity: 0.12,
    });
    const matPlinth = new THREE.MeshStandardMaterial({
      color: '#d8cfbf',
      roughness: 0.84,
      envMapIntensity: 0.16,
    });
    const matPlinthGroove = new THREE.MeshStandardMaterial({
      color: '#b4a997',
      roughness: 0.88,
      envMapIntensity: 0.14,
    });
    const matGrass = new THREE.MeshStandardMaterial({
      color: '#516c2d',
      roughness: 0.94,
      envMapIntensity: 0.12,
    });
    const matContextMass = new THREE.MeshStandardMaterial({
      color: '#e5dfd3',
      roughness: 0.88,
      envMapIntensity: 0.14,
    });
    const matInteriorWall = new THREE.MeshStandardMaterial({
      color: '#e8decb',
      roughness: 0.86,
      envMapIntensity: 0.15,
    });
    const matInteriorFloor = new THREE.MeshStandardMaterial({
      color: '#cbbda8',
      roughness: 0.75,
      envMapIntensity: 0.18,
    });
    const matSofa = new THREE.MeshStandardMaterial({
      color: '#dbd0bc',
      roughness: 0.9,
      envMapIntensity: 0.14,
    });
    const matCushionOlive = new THREE.MeshStandardMaterial({
      color: '#464f25',
      roughness: 0.88,
      envMapIntensity: 0.14,
    });
    const matCeramic = new THREE.MeshStandardMaterial({
      color: '#f2ece0',
      roughness: 0.3,
      envMapIntensity: 0.35,
    });
    const matEmissiveLamp = new THREE.MeshStandardMaterial({
      color: '#fff6df',
      emissive: new THREE.Color('#ffd08a'),
      emissiveIntensity: 0.8,
      roughness: 0.25,
    });
    const matDLogo = new THREE.MeshStandardMaterial({
      map: dLogoTex,
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.35,
      emissive: new THREE.Color('#ffebc4'),
      emissiveMap: dLogoTex,
      emissiveIntensity: 0.28,
      envMapIntensity: 0.2,
    });
    const matSignage = new THREE.MeshStandardMaterial({
      map: createSignageTexture(),
      transparent: true,
      alphaTest: 0.15,
      roughness: 0.36,
      metalness: 0.32,
      envMapIntensity: 0.3,
    });
    const matLeafCluster = new THREE.MeshStandardMaterial({
      map: leafClusterTex,
      color: '#4f732e',
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.01,
      envMapIntensity: 0.12,
    });
    const matLeaf1 = new THREE.MeshStandardMaterial({ color: '#456727', roughness: 0.88, envMapIntensity: 0.12 });
    const matLeaf2 = new THREE.MeshStandardMaterial({ color: '#587c34', roughness: 0.88, envMapIntensity: 0.12 });
    const matLeaf3 = new THREE.MeshStandardMaterial({ color: '#37521f', roughness: 0.9, envMapIntensity: 0.12 });
    const matTrunk = new THREE.MeshStandardMaterial({ color: '#543e2e', roughness: 0.92, envMapIntensity: 0.12 });
    const matBacking = new THREE.MeshStandardMaterial({ color: '#2b1a0f', roughness: 0.82, envMapIntensity: 0.1 });

    // Clay Maquette Materials
    const clayPrimary = new THREE.MeshStandardMaterial({ color: '#ebe7df', roughness: 0.88, metalness: 0.02, envMapIntensity: 0.15 });
    const claySecondary = new THREE.MeshStandardMaterial({ color: '#dbd6cc', roughness: 0.9, metalness: 0.02, envMapIntensity: 0.14 });
    const clayTrim = new THREE.MeshStandardMaterial({ color: '#c8c2b6', roughness: 0.84, metalness: 0.04, envMapIntensity: 0.15 });
    const clayDark = new THREE.MeshStandardMaterial({ color: '#a8a296', roughness: 0.84, envMapIntensity: 0.15 });
    const clayGlass = new THREE.MeshStandardMaterial({ color: '#bcc0c4', roughness: 0.25, transparent: true, opacity: 0.38, depthWrite: false });
    const clayFoliage = new THREE.MeshStandardMaterial({ color: '#e2ded6', roughness: 0.9, envMapIntensity: 0.14 });
    const clayLeafCluster = new THREE.MeshStandardMaterial({
      map: leafClusterTex,
      alphaTest: 0.38,
      color: '#dfdbd2',
      side: THREE.DoubleSide,
      roughness: 0.9,
      envMapIntensity: 0.14,
    });

    const CLAY_MAP = new Map([
      [matStucco, clayPrimary],
      [matStuccoShade, claySecondary],
      [matWoodDark, clayTrim],
      [matWoodWarm, clayTrim],
      [matOakFurniture, clayTrim],
      [matMullion, clayDark],
      [matRoofTrim, clayDark],
      [matChrome, clayTrim],
      [matGlass, clayGlass],
      [matPaver, claySecondary],
      [matCurb, clayPrimary],
      [matAsphalt, clayDark],
      [matPlinth, clayPrimary],
      [matPlinthGroove, clayTrim],
      [matGrass, claySecondary],
      [matContextMass, clayPrimary],
      [matInteriorWall, clayPrimary],
      [matInteriorFloor, claySecondary],
      [matSofa, clayPrimary],
      [matCushionOlive, clayTrim],
      [matCeramic, clayPrimary],
      [matLeaf1, clayFoliage],
      [matLeaf2, clayPrimary],
      [matLeaf3, claySecondary],
      [matTrunk, clayTrim],
      [matBacking, clayDark],
    ]);

    const swappableMeshes = [];
    function registerMesh(mesh) {
      swappableMeshes.push({ mesh, realisticMat: mesh.material });
      return mesh;
    }

    function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      if (mat && mat.transparent && mat.depthWrite === false) {
        mesh.renderOrder = 2;
      }
      return registerMesh(mesh);
    }

    function createRoundedPlinth(width, depth, radius, thickness, mat) {
      const hw = width / 2;
      const hd = depth / 2;
      const s = new THREE.Shape();
      s.moveTo(-hw + radius, -hd);
      s.lineTo(hw - radius, -hd);
      s.quadraticCurveTo(hw, -hd, hw, -hd + radius);
      s.lineTo(hw, hd - radius);
      s.quadraticCurveTo(hw, hd, hw - radius, hd);
      s.lineTo(-hw + radius, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - radius);
      s.lineTo(-hw, -hd + radius);
      s.quadraticCurveTo(-hw, -hd, -hw + radius, -hd);

      const geo = new THREE.ExtrudeGeometry(s, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 3,
      });
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return registerMesh(mesh);
    }

    // Closed ExtrudeGeometry for sloped slabs/parapets: 100% outward-facing normals, zero inside-out faces!
    function createSlopedExtrusion(xCenter, width, zStart, zEnd, yBackBottom, yFrontBottom, yBackTop, yFrontTop, mat) {
      const shape = new THREE.Shape();
      shape.moveTo(zStart, yBackBottom);
      shape.lineTo(zEnd, yFrontBottom);
      shape.lineTo(zEnd, yFrontTop);
      shape.lineTo(zStart, yBackTop);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: false,
      });
      geo.rotateY(-Math.PI / 2);
      geo.translate(xCenter + width / 2, 0, 0);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return registerMesh(mesh);
    }

    // ===== FURNITURE & INTERIOR BUILDER HELPERS =====
    function createChair(x, y, z, rotY, parent) {
      const c = new THREE.Group();
      c.position.set(x, y, z);
      c.rotation.y = rotY;
      [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ].forEach(([lx, lz]) => {
        c.add(makeBox(0.035, 0.43, 0.035, matWoodDark, lx, 0.215, lz));
      });
      c.add(makeBox(0.36, 0.04, 0.36, matOakFurniture, 0, 0.45, 0));
      c.add(makeBox(0.32, 0.035, 0.32, matCushionOlive, 0, 0.488, 0));
      c.add(makeBox(0.035, 0.36, 0.035, matWoodDark, -0.14, 0.65, -0.14));
      c.add(makeBox(0.035, 0.36, 0.035, matWoodDark, 0.14, 0.65, -0.14));
      c.add(makeBox(0.35, 0.13, 0.04, matOakFurniture, 0, 0.77, -0.14));
      parent.add(c);
    }

    function createCafeTableSet(x, y, z, chairsCount, isRound, parent) {
      const t = new THREE.Group();
      t.position.set(x, y, z);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.035, 16), matRoofTrim);
      base.position.y = 0.018;
      base.castShadow = true;
      t.add(registerMesh(base));

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.70, 10), matRoofTrim);
      pole.position.y = 0.385;
      pole.castShadow = true;
      t.add(registerMesh(pole));

      if (isRound) {
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 20), matOakFurniture);
        top.position.y = 0.758;
        top.castShadow = true;
        top.receiveShadow = true;
        t.add(registerMesh(top));
      } else {
        t.add(makeBox(0.84, 0.045, 0.74, matOakFurniture, 0, 0.758, 0));
      }

      // Ceramic coffee cups & centerpiece mini-vase sitting cleanly on tabletop (top = 0.78)
      const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.065, 10), matCeramic);
      cup1.position.set(-0.14, 0.815, 0.08);
      t.add(registerMesh(cup1));

      const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.065, 10), matCeramic);
      cup2.position.set(0.15, 0.815, -0.07);
      t.add(registerMesh(cup2));

      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, 0.11, 10), matCeramic);
      vase.position.set(0, 0.835, 0);
      t.add(registerMesh(vase));
      const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), matLeaf2);
      bud.position.set(0, 0.92, 0);
      t.add(registerMesh(bud));

      if (chairsCount === 2) {
        createChair(-0.54, 0, 0, Math.PI / 2, t);
        createChair(0.54, 0, 0, -Math.PI / 2, t);
      } else if (chairsCount === 3) {
        createChair(-0.56, 0, 0.05, Math.PI / 2, t);
        createChair(0.56, 0, 0.05, -Math.PI / 2, t);
        createChair(0, 0, -0.54, 0, t);
      } else if (chairsCount >= 4) {
        createChair(-0.56, 0, 0, Math.PI / 2, t);
        createChair(0.56, 0, 0, -Math.PI / 2, t);
        createChair(0, 0, -0.54, 0, t);
        createChair(0, 0, 0.54, Math.PI, t);
      }

      parent.add(t);
    }

    function createBarStool(x, y, z, parent) {
      const s = new THREE.Group();
      s.position.set(x, y, z);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.025, 12), matRoofTrim);
      foot.position.y = 0.013;
      s.add(registerMesh(foot));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.64, 8), matRoofTrim);
      stem.position.y = 0.345;
      s.add(registerMesh(stem));
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.05, 14), matOakFurniture);
      seat.position.y = 0.69;
      seat.castShadow = true;
      s.add(registerMesh(seat));
      parent.add(s);
    }

    function createLoungeSofa(x, y, z, rotY, parent) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.y = rotY;
      [-0.68, 0.68].forEach((lx) => {
        [-0.28, 0.28].forEach((lz) => {
          g.add(makeBox(0.06, 0.1, 0.06, matWoodDark, lx, 0.05, lz));
        });
      });
      g.add(makeBox(1.55, 0.13, 0.72, matOakFurniture, 0, 0.165, 0));
      g.add(makeBox(1.42, 0.15, 0.64, matSofa, 0, 0.305, 0.02));
      g.add(makeBox(1.44, 0.42, 0.16, matSofa, 0, 0.56, -0.26));
      g.add(makeBox(0.13, 0.28, 0.66, matSofa, -0.71, 0.43, 0));
      g.add(makeBox(0.13, 0.28, 0.66, matSofa, 0.71, 0.43, 0));
      g.add(makeBox(0.28, 0.25, 0.1, matCushionOlive, -0.45, 0.49, -0.1));
      g.add(makeBox(0.28, 0.25, 0.1, matOakFurniture, 0.45, 0.49, -0.1));
      parent.add(g);
    }

    function createPottedPlant(x, y, z, scale, parent) {
      const p = new THREE.Group();
      p.position.set(x, y, z);
      p.scale.setScalar(scale);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 14), matCeramic);
      pot.position.y = 0.16;
      pot.castShadow = true;
      p.add(registerMesh(pot));

      [
        [0, 0.52, 0, 0.18, 0.25],
        [-0.12, 0.46, 0.08, 0.14, -0.35],
        [0.13, 0.48, -0.07, 0.15, 0.4],
        [0.04, 0.62, 0.1, 0.14, 0.15],
      ].forEach(([lx, ly, lz, r, rz], idx) => {
        const leaf = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 1),
          idx % 2 === 0 ? matLeaf1 : matLeaf2
        );
        leaf.position.set(lx, ly, lz);
        leaf.rotation.z = rz;
        leaf.scale.set(1.2, 0.65, 1.0);
        leaf.castShadow = true;
        p.add(registerMesh(leaf));
      });
      parent.add(p);
    }

    // ===== STUDIO SHADOW CATCHER PLANE =====
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(75, 75),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.98;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // ===== BUILDING & DIORAMA ROOT =====
    const buildingRoot = new THREE.Group();
    scene.add(buildingRoot);

    // ===== 1. ROUNDED DIORAMA CONTEXT PLINTH, ROAD & TERRAIN (Clean non-overlapping heights) =====
    const siteGroup = new THREE.Group();
    buildingRoot.add(siteGroup);

    // Base plinth: y = -0.94 to -0.08 (depth 0.80 + 0.06 bevel)
    const plinthBase = createRoundedPlinth(20.6, 19.0, 1.15, 0.80, matPlinth);
    plinthBase.position.set(0.0, -0.94, 1.3);
    siteGroup.add(plinthBase);

    // Reveal collar: y = -0.10 to -0.01
    const plinthGroove = createRoundedPlinth(20.2, 18.6, 1.08, 0.04, matPlinthGroove);
    plinthGroove.position.set(0.0, -0.10, 1.3);
    siteGroup.add(plinthGroove);

    // Brick paver driveway (z = +1.46 to +6.52) & Carport floor (z = -4.00 to +1.45) — zero overlap!
    siteGroup.add(makeBox(11.3, 0.04, 5.06, matPaver, 0.1, 0.02, 3.99, false, true));
    siteGroup.add(makeBox(2.76, 0.04, 5.45, matPaver, 3.72, 0.02, -1.275, false, true));

    // Sidewalk curb (z = +6.54 to +7.64) & Street Asphalt (z = +7.66 to +9.96)
    siteGroup.add(makeBox(19.8, 0.12, 1.1, matCurb, 0.0, 0.06, 7.09, false, true));
    siteGroup.add(makeBox(19.8, 0.04, 2.3, matAsphalt, 0.0, 0.02, 8.81, false, true));

    // Landscaped grass beds (strictly outside pavers)
    siteGroup.add(makeBox(4.15, 0.04, 14.1, matGrass, -7.75, 0.02, -0.55, false, true));
    siteGroup.add(makeBox(4.05, 0.04, 14.1, matGrass, 7.82, 0.02, -0.55, false, true));
    siteGroup.add(makeBox(11.3, 0.04, 3.55, matGrass, 0.1, 0.02, -5.85, false, true));

    // ===== INSTANCED 3D WIND-SWAYING GRASS BLADES =====
    const grassUniforms = { uTime: { value: 0 } };
    const bladeGeo = new THREE.ConeGeometry(0.032, 0.18, 3);
    bladeGeo.translate(0, 0.09, 0);

    const matGrassBlade = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.12,
    });
    matGrassBlade.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = grassUniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float hFactor = clamp(position.y / 0.18, 0.0, 1.0);
        float phase = 0.0;
        #ifdef USE_INSTANCING
          phase = instanceMatrix[3][0] * 0.9 + instanceMatrix[3][2] * 0.7;
        #endif
        float sway = sin(uTime * 1.9 + phase) * 0.032;
        transformed.x += sway * hFactor * hFactor;
        `
      );
    };

    const grassTotal = 2600;
    const grassMesh = new THREE.InstancedMesh(bladeGeo, matGrassBlade, grassTotal);
    grassMesh.receiveShadow = true;
    grassMesh.castShadow = false;
    swappableMeshes.push({ mesh: grassMesh, realisticMat: matGrassBlade });

    const dummy = new THREE.Object3D();
    const gColor = new THREE.Color();
    const grassTones = ['#486624', '#56782e', '#648938', '#3c571d'];

    for (let i = 0; i < grassTotal; i++) {
      let gx, gz;
      const zone = i % 3;
      if (zone === 0) {
        gx = -5.75 - Math.random() * 3.85;
        gz = -7.5 + Math.random() * 13.7;
      } else if (zone === 1) {
        gx = 5.85 + Math.random() * 3.85;
        gz = -7.5 + Math.random() * 13.7;
      } else {
        gx = -5.4 + Math.random() * 11.0;
        gz = -4.18 - Math.random() * 3.32;
      }
      dummy.position.set(gx, 0.042, gz);
      dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.25);
      const sc = 0.72 + Math.random() * 0.68;
      dummy.scale.set(sc, sc * (0.8 + Math.random() * 0.5), sc);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);

      gColor.set(grassTones[i % grassTones.length]);
      grassMesh.setColorAt(i, gColor);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    siteGroup.add(grassMesh);

    // ===== 2. MAIN TWO-STORY VOLUME (Zero Coplanar Overlap) =====
    const mainVol = new THREE.Group();
    buildingRoot.add(mainVol);

    // Left wall (-5.00 to -4.68), Rear wall (-4.00 to -3.68), Dividing wall (+2.12 to +2.40, stops at z=+2.60)
    mainVol.add(makeBox(0.32, 7.06, 6.64, matStucco, -4.84, 3.57, -0.68));
    mainVol.add(makeBox(6.92, 7.06, 0.32, matStucco, -1.21, 3.57, -3.84));
    mainVol.add(makeBox(0.28, 7.06, 6.60, matStuccoShade, 2.26, 3.57, -0.70));

    // Left Side Staircase Window
    mainVol.add(makeBox(0.08, 2.4, 1.05, matMullion, -5.01, 4.3, -1.2));
    mainVol.add(makeBox(0.04, 2.2, 0.88, matGlass, -5.02, 4.3, -1.2, false, false));

    // Rear service door & upper staff windows
    mainVol.add(makeBox(1.15, 2.25, 0.1, matMullion, -0.8, 1.16, -4.01));
    mainVol.add(makeBox(0.95, 2.05, 0.06, matGlass, -0.8, 1.16, -4.02, false, false));
    mainVol.add(makeBox(1.6, 0.1, 0.75, matRoofTrim, -0.8, 2.42, -4.32));
    mainVol.add(makeBox(3.4, 1.25, 0.1, matMullion, -1.2, 4.95, -4.01));
    mainVol.add(makeBox(3.2, 1.08, 0.06, matGlass, -1.2, 4.95, -4.02, false, false));

    // Left Wood-Louver Bay (x = -5.00 to -2.49)
    mainVol.add(makeBox(2.50, 7.16, 0.10, matBacking, -3.74, 3.62, 2.68));
    for (let i = 0; i < 36; i++) {
      mainVol.add(makeBox(2.40, 0.095, 0.09, matWoodDark, -3.74, 0.14 + i * 0.195, 2.77));
    }
    mainVol.add(makeBox(0.07, 7.16, 0.11, matWoodDark, -4.97, 3.62, 2.77));
    mainVol.add(makeBox(0.07, 7.16, 0.11, matWoodDark, -2.51, 3.62, 2.77));

    // Raised 3D D-Cup Emblem
    const dLogoGroup = new THREE.Group();
    dLogoGroup.position.set(-3.75, 5.42, 2.86);
    const dLogoPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), matDLogo);
    dLogoPlane.position.z = 0.025;
    dLogoGroup.add(dLogoPlane);
    const dLogoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: dLogoTex, color: '#24150b', transparent: true, alphaTest: 0.25, opacity: 0.75 })
    );
    dLogoShadow.position.set(0.025, -0.025, 0.0);
    dLogoGroup.add(dLogoShadow);
    mainVol.add(dLogoGroup);

    const dLogoGlow = new THREE.PointLight('#ffdfaa', 0.25, 4.5);
    dLogoGlow.position.set(-3.75, 5.42, 3.3);
    mainVol.add(dLogoGlow);

    // ===== 3. RICHLY FURNISHED 1F & 2F INTERIORS (Clean floor clearance, zero flicker!) =====
    const interior = new THREE.Group();
    mainVol.add(interior);

    // 1F floor top = 0.16; 2F floor top = 3.11
    interior.add(makeBox(6.72, 0.12, 6.18, matInteriorFloor, -1.26, 0.10, -0.58, false, true));
    interior.add(makeBox(6.72, 0.22, 6.18, matInteriorFloor, -1.26, 3.00, -0.58, true, true));

    // --- Ground Floor Café (y = 0.165) ---
    interior.add(makeBox(2.9, 1.04, 0.75, matWoodWarm, -1.75, 0.685, -0.15));
    interior.add(makeBox(3.0, 0.07, 0.85, matStucco, -1.75, 1.24, -0.15));
    interior.add(makeBox(0.68, 0.42, 0.44, matChrome, -2.15, 1.49, -0.18));
    interior.add(makeBox(0.2, 0.36, 0.2, matRoofTrim, -1.55, 1.455, -0.18));
    interior.add(makeBox(0.85, 0.42, 0.46, matGlass, -0.82, 1.49, -0.14, false, false));
    [-2.5, -1.75, -1.0].forEach((sx) => createBarStool(sx, 0.165, 0.48, interior));
    interior.add(makeBox(2.2, 0.95, 0.06, matRoofTrim, -1.75, 2.08, -2.0));

    createCafeTableSet(-1.65, 0.165, 1.52, 2, true, interior);
    createCafeTableSet(0.02, 0.165, 1.52, 3, true, interior);
    createCafeTableSet(1.42, 0.165, 1.40, 2, false, interior);
    createPottedPlant(-2.22, 0.165, 1.98, 1.05, interior);
    createPottedPlant(1.88, 0.165, 1.98, 0.95, interior);

    [-1.65, -0.1, 1.35].forEach((px) => {
      interior.add(makeBox(0.025, 0.65, 0.025, matRoofTrim, px, 2.55, 1.45, false, false));
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), matEmissiveLamp);
      globe.position.set(px, 2.2, 1.45);
      interior.add(globe);
    });

    // --- Second Floor Café (y = 3.115: 4 Window Tables + 2 Deeper Tables + Sofa Nook + Plants) ---
    createCafeTableSet(-1.92, 3.115, 1.52, 2, true, interior);
    createCafeTableSet(-0.68, 3.115, 1.52, 3, false, interior);
    createCafeTableSet(0.58, 3.115, 1.52, 3, false, interior);
    createCafeTableSet(1.64, 3.115, 1.45, 2, true, interior);

    createCafeTableSet(-0.68, 3.115, -0.25, 4, false, interior);
    createCafeTableSet(0.92, 3.115, -0.25, 4, true, interior);
    createLoungeSofa(-3.25, 3.115, 0.35, Math.PI / 2, interior);
    createCafeTableSet(-2.45, 3.115, 0.35, 0, true, interior);

    createPottedPlant(-2.35, 3.115, 2.08, 1.05, interior);
    createPottedPlant(1.92, 3.115, 2.08, 0.95, interior);
    createPottedPlant(-4.2, 3.115, -1.5, 1.15, interior);
    interior.add(makeBox(6.72, 0.08, 4.4, matWoodWarm, -1.26, 6.46, 0.25));

    [-1.92, -0.68, 0.58, 1.64].forEach((px) => {
      interior.add(makeBox(0.024, 0.72, 0.024, matRoofTrim, px, 6.08, 1.52, false, false));
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), matEmissiveLamp);
      globe.position.set(px, 5.7, 1.52);
      interior.add(globe);
    });

    const light1F = new THREE.PointLight('#ffd28c', 0.9, 10.5);
    light1F.position.set(-0.2, 2.25, 1.25);
    interior.add(light1F);

    const light2F = new THREE.PointLight('#ffd99f', 1.0, 11.5);
    light2F.position.set(-0.2, 5.75, 1.15);
    interior.add(light2F);

    // ===== 4. CENTER FACADE: GLAZING, CANOPIES & SIGNAGE =====
    const gfX0 = -2.46;
    const gfW = 4.56;
    const gfZ = 2.38;
    mainVol.add(makeBox(gfW - 0.14, 2.74, 0.04, matGlass, gfX0 + gfW / 2, 1.50, gfZ, false, false));
    mainVol.add(makeBox(gfW, 0.09, 0.14, matMullion, gfX0 + gfW / 2, 2.86, gfZ));
    mainVol.add(makeBox(gfW, 0.08, 0.14, matMullion, gfX0 + gfW / 2, 0.08, gfZ));
    for (let i = 0; i <= 4; i++) {
      mainVol.add(makeBox(0.085, 2.82, 0.14, matMullion, gfX0 + (gfW / 4) * i, 1.48, gfZ));
    }
    mainVol.add(makeBox(gfW, 0.08, 0.14, matMullion, gfX0 + gfW / 2, 2.08, gfZ));
    mainVol.add(makeBox(0.04, 0.58, 0.08, matWoodWarm, gfX0 + gfW * 0.56, 1.12, gfZ + 0.09));
    mainVol.add(makeBox(0.04, 0.58, 0.08, matWoodWarm, gfX0 + gfW * 0.69, 1.12, gfZ + 0.09));

    // 1F Eyebrow Canopy
    mainVol.add(makeBox(4.68, 0.16, 1.24, matStucco, -0.18, 2.98, 2.94));
    mainVol.add(makeBox(4.70, 0.17, 0.12, matWoodWarm, -0.18, 2.98, 3.54));
    mainVol.add(makeBox(0.12, 0.17, 1.24, matWoodWarm, 2.18, 2.98, 2.94));

    // Signage Band & "D SPOT by MAGAHIS"
    mainVol.add(makeBox(4.62, 1.56, 0.32, matStucco, -0.18, 3.84, 2.66));
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.65, 1.36), matSignage);
    signMesh.position.set(-0.18, 3.85, 2.845);
    mainVol.add(signMesh);

    const signWashLight = new THREE.PointLight('#ffe7c2', 0.15, 5.5);
    signWashLight.position.set(-0.18, 4.3, 3.6);
    mainVol.add(signWashLight);

    // 2F Window Bank
    const sfZ = 2.52;
    mainVol.add(makeBox(gfW - 0.14, 1.72, 0.04, matGlass, gfX0 + gfW / 2, 5.51, sfZ, false, false));
    mainVol.add(makeBox(gfW, 0.09, 0.14, matMullion, gfX0 + gfW / 2, 6.38, sfZ));
    mainVol.add(makeBox(gfW, 0.09, 0.14, matMullion, gfX0 + gfW / 2, 4.64, sfZ));
    mainVol.add(makeBox(gfW, 0.08, 0.14, matMullion, gfX0 + gfW / 2, 5.55, sfZ));
    for (let i = 0; i <= 4; i++) {
      mainVol.add(makeBox(0.085, 1.78, 0.14, matMullion, gfX0 + (gfW / 4) * i, 5.51, sfZ));
    }

    // 2F Eyebrow Ledge
    mainVol.add(makeBox(7.38, 0.15, 1.05, matStucco, -1.32, 6.48, 3.06));
    mainVol.add(makeBox(7.40, 0.16, 0.12, matWoodWarm, -1.32, 6.48, 3.56));
    mainVol.add(makeBox(0.12, 0.16, 1.05, matWoodWarm, 2.38, 6.48, 3.06));

    // Upper Wood Frieze Band (strictly z=2.62..2.84, x=-4.99..+2.37 -> zero overlap!)
    mainVol.add(makeBox(7.36, 0.62, 0.22, matWoodDark, -1.31, 6.96, 2.73));

    // ===== 5. MAIN SLOPED ROOF (ExtrudeGeometry -> Proper Outward Normals, Zero Z-Fighting) =====
    const roofZStart = -4.15;
    const roofZEnd = 4.45;
    const roofDepth = roofZEnd - roofZStart;
    const roofYBack = 7.12;
    const roofYFront = 7.88;
    const roofSlopeAngle = Math.atan2(roofYFront - roofYBack, roofDepth);
    const getMainSoffitY = (z) => roofYBack + ((z - roofZStart) / roofDepth) * (roofYFront - roofYBack);

    // Charcoal roof slab (top & fascia edges)
    mainVol.add(
      createSlopedExtrusion(-1.30, 7.44, roofZStart, roofZEnd, roofYBack + 0.04, roofYFront + 0.04, roofYBack + 0.34, roofYFront + 0.34, matRoofTrim)
    );
    // Warm cedar wood soffit plate strictly underneath overhang
    mainVol.add(
      createSlopedExtrusion(-1.30, 7.36, roofZStart + 0.05, roofZEnd - 0.04, roofYBack, roofYFront, roofYBack + 0.038, roofYFront + 0.038, matWoodWarm)
    );

    // Left raised parapet wall (x = -5.14, width = 0.22 -> -5.25 to -5.03, zero overlap with roof!)
    mainVol.add(createSlopedExtrusion(-5.14, 0.22, roofZStart, roofZEnd, 6.80, 6.80, 7.56, 8.32, matStucco));
    // Dark metal coping cap cleanly on top of parapet
    mainVol.add(createSlopedExtrusion(-5.14, 0.25, roofZStart, roofZEnd, 7.56, 8.32, 7.63, 8.39, matRoofTrim));

    // Flush soffit downlights
    [
      [-3.7, 3.95],
      [-1.3, 3.95],
      [1.1, 3.95],
      [1.95, 3.45],
      [1.95, 2.85],
    ].forEach(([lx, lz]) => {
      const fixture = new THREE.Group();
      fixture.position.set(lx, getMainSoffitY(lz), lz);
      fixture.rotation.x = -roofSlopeAngle;
      fixture.add(registerMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 16), matRoofTrim)));
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.035, 16), matEmissiveLamp);
      bulb.position.y = -0.005;
      fixture.add(bulb);
      mainVol.add(fixture);
    });

    const overhangGlow = new THREE.PointLight('#ffd292', 0.0, 10.0);
    overhangGlow.position.set(-1.1, 7.25, 3.85);
    mainVol.add(overhangGlow);

    // ===== 6. RIGHT WING (Covered Carport Below + Clean 2F Window Wall Above — No Balcony Wing) =====
    const rightWing = new THREE.Group();
    buildingRoot.add(rightWing);

    // Right outer wall (x = 4.94, width 0.28) & rear wall
    rightWing.add(makeBox(0.28, 5.96, 5.45, matStucco, 4.94, 2.98, -1.275));
    rightWing.add(makeBox(2.40, 5.96, 0.30, matStucco, 3.60, 2.98, -3.85));
    // 2F floor slab over carport
    rightWing.add(makeBox(2.42, 0.24, 5.45, matStuccoShade, 3.61, 3.00, -1.275));

    const carportLamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), matEmissiveLamp);
    carportLamp.position.set(2.43, 2.15, 0.35);
    rightWing.add(carportLamp);

    const carportLight = new THREE.PointLight('#ffce84', 0.35, 5.5);
    carportLight.position.set(2.75, 2.1, 0.35);
    rightWing.add(carportLight);

    // Clean 2F Window Wall flush at front of right wing (z = +1.30, matching "just window")
    rightWing.add(makeBox(2.42, 0.92, 0.24, matStucco, 3.61, 3.58, 1.30)); // lower window apron wall
    rightWing.add(makeBox(2.42, 0.08, 0.28, matWoodWarm, 3.61, 4.06, 1.30)); // window sill trim
    rightWing.add(makeBox(2.42, 0.42, 0.24, matStucco, 3.61, 5.75, 1.30)); // header wall above window

    // 2F Right Window (3-column x 2-row teak-framed glass window, x = 2.52 to 4.70, y = 4.10 to 5.54)
    const rwZ = 1.30;
    rightWing.add(makeBox(2.14, 1.38, 0.04, matGlass, 3.61, 4.82, rwZ, false, false));
    rightWing.add(makeBox(2.22, 0.08, 0.14, matMullion, 3.61, 5.52, rwZ));
    rightWing.add(makeBox(2.22, 0.08, 0.14, matMullion, 3.61, 4.12, rwZ));
    rightWing.add(makeBox(2.22, 0.07, 0.14, matMullion, 3.61, 4.92, rwZ));
    [-1.07, -0.36, 0.36, 1.07].forEach((dx) => {
      rightWing.add(makeBox(0.08, 1.44, 0.14, matMullion, 3.61 + dx, 4.82, rwZ));
    });
    // Subtle warm window eyebrow trim
    rightWing.add(makeBox(2.44, 0.11, 0.55, matWoodWarm, 3.61, 5.72, 1.56));

    // Right Wing Sloped Roof & Cedar Soffit (ExtrudeGeometry)
    rightWing.add(
      createSlopedExtrusion(3.66, 2.50, -4.05, 2.15, 5.98, 6.48, 6.24, 6.74, matRoofTrim)
    );
    rightWing.add(
      createSlopedExtrusion(3.66, 2.44, -4.00, 2.11, 5.94, 6.44, 5.978, 6.478, matWoodWarm)
    );
    rightWing.add(createSlopedExtrusion(5.05, 0.20, -4.05, 2.15, 5.85, 5.85, 6.32, 6.82, matStucco));
    rightWing.add(createSlopedExtrusion(5.05, 0.22, -4.05, 2.15, 6.32, 6.82, 6.38, 6.88, matRoofTrim));

    // Rooftop mechanical screen (strictly above roof top slope)
    mainVol.add(makeBox(1.8, 0.48, 1.2, matRoofTrim, -2.8, 7.68, -2.5));

    // ===== 7. PERIMETER WALLS, SHRUBS & BOTANICAL TREES =====
    siteGroup.add(makeBox(0.24, 1.65, 3.2, matStucco, -5.36, 0.825, 4.15));
    siteGroup.add(makeBox(0.3, 0.08, 3.26, matStuccoShade, -5.36, 1.69, 4.15));

    const rightWallGroup = new THREE.Group();
    rightWallGroup.position.set(5.45, 0, 3.4);
    rightWallGroup.rotation.y = 0.16;
    rightWallGroup.add(makeBox(0.24, 1.75, 4.6, matStucco, 0, 0.875, 0));
    rightWallGroup.add(makeBox(0.3, 0.08, 4.66, matStuccoShade, 0, 1.79, 0));
    [-1.3, 0.1, 1.5].forEach((wz) => {
      rightWallGroup.add(makeBox(0.08, 0.14, 0.14, matRoofTrim, -0.14, 1.08, wz));
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.07), matEmissiveLamp);
      glow.position.set(-0.16, 1.04, wz);
      rightWallGroup.add(glow);
    });
    siteGroup.add(rightWallGroup);

    function addShrub(x, y, z, scale, parent) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const dist = (0.1 + (i % 2) * 0.12) * scale;
        const r = (0.16 + (i % 3) * 0.04) * scale;
        const m = [matLeaf1, matLeaf2, matLeaf3][i % 3];
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
        s.position.set(Math.cos(ang) * dist, (0.18 + (i % 3) * 0.06) * scale, Math.sin(ang) * dist);
        s.scale.set(1.15, 0.88, 1.05);
        s.castShadow = true;
        s.receiveShadow = true;
        g.add(registerMesh(s));
      }
      for (let c = 0; c < 3; c++) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(0.65 * scale, 0.65 * scale), matLeafCluster);
        card.position.set(0, 0.25 * scale, 0);
        card.rotation.set((Math.random() - 0.5) * 0.6, (c / 3) * Math.PI, 0);
        card.castShadow = true;
        swappableMeshes.push({ mesh: card, realisticMat: matLeafCluster, isLeafCluster: true });
        g.add(card);
      }
      parent.add(g);
    }

    addShrub(-0.32, 0.04, 2.9, 1.05, siteGroup);
    addShrub(1.55, 0.04, 2.9, 1.05, siteGroup);
    addShrub(-4.95, 0.04, 3.2, 0.95, siteGroup);
    for (let i = 0; i < 6; i++) {
      addShrub(4.92 + i * 0.13, 0.04, 1.55 + i * 0.72, 0.95, siteGroup);
    }

    const contextGroup = new THREE.Group();
    buildingRoot.add(contextGroup);

    function addFoliageBunch(cx, cy, cz, radius, parent) {
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.58, 1), matLeaf3);
      core.position.set(cx, cy, cz);
      core.castShadow = true;
      core.receiveShadow = true;
      parent.add(registerMesh(core));

      const cardSize = radius * 2.15;
      for (let i = 0; i < 5; i++) {
        const card = new THREE.Mesh(new THREE.PlaneGeometry(cardSize, cardSize), matLeafCluster);
        card.position.set(
          cx + (Math.random() - 0.5) * radius * 0.35,
          cy + (Math.random() - 0.5) * radius * 0.3,
          cz + (Math.random() - 0.5) * radius * 0.35
        );
        card.rotation.set(
          (Math.random() - 0.5) * 1.15,
          (i / 5) * Math.PI * 2 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.85
        );
        card.castShadow = true;
        card.receiveShadow = true;
        swappableMeshes.push({ mesh: card, realisticMat: matLeafCluster, isLeafCluster: true });
        parent.add(card);
      }
    }

    function createBotanicalTree(x, z, scale) {
      const t = new THREE.Group();
      t.position.set(x, 0, z);

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 * scale, 0.22 * scale, 2.5 * scale, 10),
        matTrunk
      );
      trunk.position.y = 1.25 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      t.add(registerMesh(trunk));

      [
        { rx: 0.42, rz: 0.35, h: 1.55, px: -0.28, py: 2.55, pz: 0.22 },
        { rx: -0.38, rz: -0.44, h: 1.65, px: 0.32, py: 2.65, pz: -0.2 },
        { rx: 0.18, rz: -0.35, h: 1.45, px: 0.22, py: 2.45, pz: 0.14 },
        { rx: -0.32, rz: 0.25, h: 1.4, px: -0.18, py: 2.5, pz: -0.24 },
      ].forEach((b) => {
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045 * scale, 0.085 * scale, b.h * scale, 7),
          matTrunk
        );
        limb.position.set(b.px * scale, b.py * scale, b.pz * scale);
        limb.rotation.set(b.rx, 0, b.rz);
        limb.castShadow = true;
        t.add(registerMesh(limb));
      });

      addFoliageBunch(0, 4.15 * scale, 0, 1.32 * scale, t);
      addFoliageBunch(-0.95 * scale, 3.35 * scale, 0.55 * scale, 1.05 * scale, t);
      addFoliageBunch(1.0 * scale, 3.45 * scale, -0.45 * scale, 1.08 * scale, t);
      addFoliageBunch(0.45 * scale, 3.25 * scale, 0.72 * scale, 0.96 * scale, t);
      addFoliageBunch(-0.55 * scale, 3.55 * scale, -0.75 * scale, 0.98 * scale, t);

      contextGroup.add(t);
    }

    createBotanicalTree(-7.1, 1.4, 1.15);
    createBotanicalTree(7.1, -0.5, 1.2);
    createBotanicalTree(7.3, 3.3, 0.92);

    contextGroup.add(makeBox(2.4, 3.2, 4.4, matContextMass, -7.8, 1.64, -3.6));
    contextGroup.add(makeBox(2.1, 2.4, 3.4, matContextMass, 7.8, 1.24, -4.5));

    // ===== 8. BALANCED LIGHTING RIG (Rich Contrast, Zero Overexposure!) =====
    const hemiLight = new THREE.HemisphereLight('#f5f2eb', '#7e735f', 0.36);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff2dc', 1.18);
    sunLight.position.set(11, 16, 13);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 52;
    sunLight.shadow.camera.left = -14;
    sunLight.shadow.camera.right = 14;
    sunLight.shadow.camera.top = 14;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#c6d6e6', 0.24);
    fillLight.position.set(-12, 9, -10);
    scene.add(fillLight);

    let currentStyle = 'realistic';
    let currentLightMode = 'day';

    const LIGHTING_MODES = {
      day: {
        bg: '#e7e1d3',
        clayBg: '#e2dfd7',
        sunColor: '#fff2dc',
        sunIntensity: 1.18,
        sunPos: [11, 16, 13],
        hemiSky: '#f5f2eb',
        hemiGround: '#7e735f',
        hemiIntensity: 0.36,
        fillIntensity: 0.24,
        exposure: 0.88,
        emissiveLamp: 0.65,
        emissiveLogo: 0.28,
        interiorIntensity: 0.85,
        overhangIntensity: 0.0,
        carportIntensity: 0.25,
        signWash: 0.15,
      },
      golden: {
        bg: '#e2d0b8',
        clayBg: '#dfd6c8',
        sunColor: '#ffb366',
        sunIntensity: 1.45,
        sunPos: [-13, 8, 14],
        hemiSky: '#ffe0b8',
        hemiGround: '#6f5c47',
        hemiIntensity: 0.34,
        fillIntensity: 0.22,
        exposure: 0.9,
        emissiveLamp: 1.25,
        emissiveLogo: 0.55,
        interiorIntensity: 1.45,
        overhangIntensity: 0.65,
        carportIntensity: 0.65,
        signWash: 0.38,
      },
      evening: {
        bg: '#161e29',
        clayBg: '#1e242c',
        sunColor: '#7f99c4',
        sunIntensity: 0.55,
        sunPos: [-8, 14, 12],
        hemiSky: '#3b4e6b',
        hemiGround: '#241f18',
        hemiIntensity: 0.34,
        fillIntensity: 0.24,
        exposure: 0.96,
        emissiveLamp: 2.2,
        emissiveLogo: 1.2,
        interiorIntensity: 2.4,
        overhangIntensity: 1.5,
        carportIntensity: 1.3,
        signWash: 0.85,
      },
    };

    function applyLighting(modeKey) {
      currentLightMode = modeKey;
      const cfg = LIGHTING_MODES[modeKey] || LIGHTING_MODES.day;
      const bgHex = currentStyle === 'clay' ? cfg.clayBg : cfg.bg;
      scene.background.set(bgHex);
      scene.fog.color.set(bgHex);

      sunLight.color.set(cfg.sunColor);
      sunLight.intensity = cfg.sunIntensity;
      sunLight.position.set(...cfg.sunPos);

      hemiLight.color.set(cfg.hemiSky);
      hemiLight.groundColor.set(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;

      fillLight.intensity = cfg.fillIntensity;
      renderer.toneMappingExposure = cfg.exposure;

      const isClay = currentStyle === 'clay';
      matEmissiveLamp.emissiveIntensity = isClay ? 0.1 : cfg.emissiveLamp;
      matDLogo.emissiveIntensity = isClay ? 0.0 : cfg.emissiveLogo;
      light1F.intensity = isClay ? 0.15 : cfg.interiorIntensity;
      light2F.intensity = isClay ? 0.2 : cfg.interiorIntensity * 1.05;
      overhangGlow.intensity = isClay ? 0.0 : cfg.overhangIntensity;
      dLogoGlow.intensity = isClay ? 0.0 : cfg.emissiveLogo * 0.7;
      carportLight.intensity = isClay ? 0.0 : cfg.carportIntensity;
      signWashLight.intensity = isClay ? 0.0 : cfg.signWash;
    }

    function applyStyleMode(styleKey) {
      currentStyle = styleKey;
      const isClay = styleKey === 'clay';

      swappableMeshes.forEach((entry) => {
        if (entry.isLeafCluster) {
          entry.mesh.material = isClay ? clayLeafCluster : entry.realisticMat;
        } else if (entry.mesh === grassMesh) {
          entry.mesh.material = isClay ? claySecondary : entry.realisticMat;
        } else {
          entry.mesh.material = isClay ? (CLAY_MAP.get(entry.realisticMat) || clayPrimary) : entry.realisticMat;
        }
      });

      dLogoGroup.visible = !isClay;
      signMesh.visible = !isClay;
      applyLighting(currentLightMode);
    }

    applyLighting('day');

    // ===== 9. SMOOTH CAMERA FLIGHT & ZOOM =====
    let flight = null;

    function flyCameraTo(targetPos, targetLookAt, durationMs = 760) {
      flight = {
        startPos: camera.position.clone(),
        endPos: targetPos.clone(),
        startTarget: controls.target.clone(),
        endTarget: targetLookAt.clone(),
        startTime: performance.now(),
        duration: durationMs,
      };
    }

    controls.addEventListener('start', () => {
      flight = null;
    });

    function zoomByFactor(factor) {
      flight = null;
      const offset = camera.position.clone().sub(controls.target);
      const nextDist = THREE.MathUtils.clamp(
        offset.length() * factor,
        controls.minDistance,
        controls.maxDistance
      );
      offset.setLength(nextDist);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    }

    // ===== 10. UI CONTROLS =====
    document.querySelectorAll('.b3d-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.preset;
        const preset = PRESETS[key];
        if (!preset) return;
        document.querySelectorAll('.b3d-preset').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        flyCameraTo(getResponsivePresetPos(preset), preset.target);
      });
    });

    document.querySelectorAll('[data-lighting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-lighting]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        applyLighting(btn.dataset.lighting);
      });
    });

    document.querySelectorAll('[data-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-style]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        applyStyleMode(btn.dataset.style);
      });
    });

    const btnRotate = document.getElementById('b3d-toggle-rotate');
    if (btnRotate) {
      btnRotate.addEventListener('click', () => {
        const next = btnRotate.getAttribute('aria-pressed') !== 'true';
        btnRotate.setAttribute('aria-pressed', String(next));
        controls.autoRotate = next;
      });
    }

    const btnTrees = document.getElementById('b3d-toggle-trees');
    if (btnTrees) {
      btnTrees.addEventListener('click', () => {
        const next = btnTrees.getAttribute('aria-pressed') !== 'true';
        btnTrees.setAttribute('aria-pressed', String(next));
        contextGroup.visible = next;
      });
    }

    const btnFullscreen = document.getElementById('b3d-fullscreen');
    if (btnFullscreen) {
      btnFullscreen.addEventListener('click', async () => {
        try {
          if (!document.fullscreenElement) {
            await viewport.requestFullscreen();
          } else {
            await document.exitFullscreen();
          }
        } catch (_) {}
      });
      document.addEventListener('fullscreenchange', () => {
        btnFullscreen.setAttribute('aria-pressed', String(document.fullscreenElement === viewport));
        handleResize();
      });
    }

    const btnZoomIn = document.getElementById('b3d-zoom-in');
    const btnZoomOut = document.getElementById('b3d-zoom-out');
    const btnReset = document.getElementById('b3d-reset');
    if (btnZoomIn) btnZoomIn.addEventListener('click', () => zoomByFactor(0.78));
    if (btnZoomOut) btnZoomOut.addEventListener('click', () => zoomByFactor(1.26));
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        document.querySelectorAll('.b3d-preset').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.preset === 'hero');
        });
        flyCameraTo(getResponsivePresetPos(PRESETS.hero), PRESETS.hero.target);
      });
    }

    // ===== 11. RESPONSIVE RESIZE HANDLING (Measures actual canvas area!) =====
    function handleResize() {
      const w = canvas.clientWidth || viewport.clientWidth;
      const h = Math.max(1, canvas.clientHeight || viewport.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    }

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(canvas);
    window.addEventListener('resize', handleResize);

    // ===== 12. RENDER LOOP =====
    let isVisible = true;
    let rafId = null;
    const clock = new THREE.Clock();

    const visObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !rafId) {
            clock.getDelta();
            animate();
          }
        });
      },
      { threshold: 0.02 }
    );
    visObserver.observe(viewport);

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function animate() {
      if (!isVisible) {
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(animate);

      grassUniforms.uTime.value = clock.getElapsedTime();

      if (flight) {
        const elapsed = performance.now() - flight.startTime;
        const rawT = Math.min(1, elapsed / flight.duration);
        const t = easeOutCubic(rawT);
        camera.position.lerpVectors(flight.startPos, flight.endPos, t);
        controls.target.lerpVectors(flight.startTarget, flight.endTarget, t);
        if (rawT >= 1) {
          flight = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    renderer.render(scene, camera);
    if (loaderEl) {
      loaderEl.classList.add('is-hidden');
    }
    animate();
  } catch (err) {
    console.error('D Spot 3D initialization error:', err);
    showLoadError('Unable to initialize WebGL 3D viewer in this browser.');
  }
})();
