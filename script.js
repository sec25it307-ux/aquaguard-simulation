import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// ============================================================================
// 1. PROCEDURAL TEXTURES FOR REALISTIC MATERIALS
// ============================================================================
function createGranularTexture(baseHex, speckColors, grainSize = 3, count = 2600) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < count; i++) {
        ctx.fillStyle = speckColors[i % speckColors.length];
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = Math.random() * grainSize + 0.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    return tex;
}

function createMeshTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.lineWidth = 2;

    for (let i = 0; i <= 128; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 128);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(128, i);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 4);
    return tex;
}

function createScaleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
    ctx.font = 'bold 14px monospace';

    for (let i = 1; i <= 9; i++) {
        const y = 256 - i * 24;
        const len = i % 2 === 0 ? 30 : 18;
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(10 + len, y);
        ctx.stroke();
        if (i % 2 === 0) {
            ctx.fillText(`${i * 10}%`, 46, y + 5);
        }
    }
    return new THREE.CanvasTexture(canvas);
}

function createEsp32BoardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Dark PCB
    ctx.fillStyle = '#0f291e';
    ctx.fillRect(0, 0, 512, 256);

    // Copper traces
    ctx.strokeStyle = '#1e563b';
    ctx.lineWidth = 2;
    for (let i = 20; i < 490; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, 30);
        ctx.lineTo(i + 15, 128);
        ctx.lineTo(i, 226);
        ctx.stroke();
    }

    // RF Shield
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(45, 52, 160, 152);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.strokeRect(45, 52, 160, 152);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ESP-WROOM-32', 58, 122);
    ctx.font = '12px monospace';
    ctx.fillText('WIFI / BLE MCU', 72, 146);

    // GPIO labels top and bottom
    const topPins = ['3V3', 'EN', 'VP', 'VN', 'IO34', 'IO35', 'IO32', 'IO33', 'IO25', 'IO26'];
    const botPins = ['GND', 'IO23', 'IO22', 'TXD0', 'RXD0', 'IO21', 'IO19', 'IO18', 'IO5', 'IO4'];
    ctx.font = 'bold 11px monospace';

    topPins.forEach((pin, idx) => {
        const x = 225 + idx * 26;
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, 12, 10, 14);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(pin, x - 4, 42);
    });

    botPins.forEach((pin, idx) => {
        const x = 225 + idx * 26;
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, 230, 10, 14);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(pin, x - 4, 222);
    });

    // Title
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ESP32 SMART CONTROLLER', 235, 134);

    return new THREE.CanvasTexture(canvas);
}

// ============================================================================
// 2. THREE.JS SCENE, CAMERA, RENDERERS & CONTROLS
// ============================================================================
const container = document.getElementById('scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090f1a);
scene.fog = new THREE.FogExp2(0x090f1a, 0.008);

const camera = new THREE.PerspectiveCamera(
    42,
    container.clientWidth / container.clientHeight,
    0.1,
    100
);
const DEFAULT_CAM_POS = new THREE.Vector3(0.2, 8.2, 14.8);
const DEFAULT_TARGET = new THREE.Vector3(0.2, 1.25, 0.25);
camera.position.copy(DEFAULT_CAM_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.left = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 5;
controls.maxDistance = 42;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.update();

// Lighting
scene.add(new THREE.AmbientLight(0xcbd5e1, 0.75));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
keyLight.position.set(8, 15, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 35;
keyLight.shadow.camera.left = -10;
keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 10;
keyLight.shadow.camera.bottom = -10;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
fillLight.position.set(-10, 6, -8);
scene.add(fillLight);

const rimLight = new THREE.PointLight(0x60a5fa, 0.7, 25);
rimLight.position.set(0, 7, -6);
scene.add(rimLight);

// ============================================================================
// 3. REUSABLE ENGINEERING MATERIALS & HELPERS
// ============================================================================
const MAT = {
    baseDeck: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 }),
    baseTrim: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.75 }),
    acrylic: new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.22,
        roughness: 0.08,
        metalness: 0.05,
        transmission: 0.55,
        depthWrite: false,
        side: THREE.DoubleSide
    }),
    pvc: new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.42, metalness: 0.1 }),
    pvcJoint: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.25 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.82 }),
    dirtyWater: new THREE.MeshPhysicalMaterial({
        color: 0x7c4a1d,
        transparent: true,
        opacity: 0.82,
        roughness: 0.25
    }),
    midWater: new THREE.MeshPhysicalMaterial({
        color: 0x647a6e,
        transparent: true,
        opacity: 0.58,
        roughness: 0.18
    }),
    cleanWater: new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
        roughness: 0.08
    }),
    sludge: new THREE.MeshStandardMaterial({ color: 0x3f2410, roughness: 0.9 })
};

const interactables = [];
const labelObjects = [];

function registerComponent(group, id, tag, title, desc, specsFn) {
    group.userData.componentInfo = { id, tag, title, desc, specsFn };
    group.traverse((child) => {
        if (child.isMesh) {
            child.userData.componentRoot = group;
            interactables.push(child);
        }
    });
}

function addLabel(parent, text, offset, extraClass = '') {
    const div = document.createElement('div');
    div.className = `label-3d ${extraClass}`.trim();
    div.textContent = text;
    div.addEventListener('click', (e) => {
        e.stopPropagation();
        if (parent.userData.componentInfo) {
            openInspector(parent.userData.componentInfo);
        }
    });
    const label = new CSS2DObject(div);
    label.position.copy(offset);
    parent.add(label);
    labelObjects.push(label);
    return label;
}

function createPipeSegment(points, radius = 0.075, material = MAT.pvc) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.08);
    const geom = new THREE.TubeGeometry(curve, Math.max(20, points.length * 10), radius, 14, false);
    const mesh = new THREE.Mesh(geom, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, curve };
}

function createFlange(pos, rotAxis = 'z', radius = 0.125, len = 0.08) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, len, 16),
        MAT.pvcJoint
    );
    mesh.position.copy(pos);
    if (rotAxis === 'x') mesh.rotation.z = Math.PI / 2;
    if (rotAxis === 'z') mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true;
    return mesh;
}

function createWire(points, colorHex) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geom = new THREE.TubeGeometry(curve, 24, 0.022, 8, false);
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
    const mesh = new THREE.Mesh(geom, mat);
    scene.add(mesh);
    return mesh;
}

// ============================================================================
// 4. BUILD COMPACT TABLETOP PROTOTYPE (SINGLE BASE PLATFORM)
// ============================================================================
const prototypeGroup = new THREE.Group();
scene.add(prototypeGroup);

// Base Platform (Compact 15.4 x 0.35 x 6.8)
const baseGroup = new THREE.Group();
const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.35, 6.8), MAT.baseDeck);
baseDeck.position.set(0.1, -0.175, 0.2);
baseDeck.receiveShadow = true;
baseGroup.add(baseDeck);

const baseRim = new THREE.Mesh(new THREE.BoxGeometry(15.56, 0.12, 6.96), MAT.baseTrim);
baseRim.position.set(0.1, -0.32, 0.2);
baseGroup.add(baseRim);

const gridHelper = new THREE.GridHelper(15, 30, 0x334155, 0x1e293b);
gridHelper.position.set(0.1, 0.004, 0.2);
gridHelper.scale.z = 6.6 / 15;
baseGroup.add(gridHelper);

// Rubber feet
[[-7.2, -2.9], [7.4, -2.9], [-7.2, 3.3], [7.4, 3.3]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.18, 16), MAT.darkMetal);
    foot.position.set(fx, -0.44, fz);
    baseGroup.add(foot);
});
prototypeGroup.add(baseGroup);

// ----------------------------------------------------------------------------
// B. DIRECT INLET PVC PIPE & T-JOINT (Inspection Chamber -> T-Joint -> Mesh Filter)
// ----------------------------------------------------------------------------
const tJointGroup = new THREE.Group();
tJointGroup.position.set(-3.45, 0.45, -0.4);
prototypeGroup.add(tJointGroup);

// Direct inlet pipe from Inspection Chamber riser to T-Joint and from T-Joint to Combined Filtration Chamber (top section)
const inletPipe1 = createPipeSegment([
    new THREE.Vector3(-7.25, 0.45, -0.4),
    new THREE.Vector3(-3.45, 0.45, -0.4)
], 0.08, MAT.pvc);
prototypeGroup.add(inletPipe1.mesh);

const inletPipe2Pts = [
    new THREE.Vector3(-3.45, 0.45, -0.4),
    new THREE.Vector3(-2.32, 0.45, -0.4),
    new THREE.Vector3(-2.32, 2.88, -0.4),
    new THREE.Vector3(-1.93, 2.88, -0.4)
];
const inletPipe2 = createPipeSegment(inletPipe2Pts, 0.08, MAT.pvc);
prototypeGroup.add(inletPipe2.mesh);

// T-Joint body & collars
const tBodyH = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.42, 18), MAT.pvcJoint);
tBodyH.rotation.z = Math.PI / 2;
tJointGroup.add(tBodyH);

const tBodyBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.34, 18), MAT.pvcJoint);
tBodyBranch.rotation.x = Math.PI / 2;
tBodyBranch.position.z = 0.16;
tJointGroup.add(tBodyBranch);

addLabel(tJointGroup, 'B. Inlet PVC & T-Joint', new THREE.Vector3(0, 0.65, -0.25));
registerComponent(
    tJointGroup,
    't_joint',
    'FLOW SPLITTER',
    'Inlet PVC Pipe & T-Joint',
    'Schedule-40 PVC T-junction splitting raw inlet flow between the main Aquaguard filtration line and the emergency bypass branch.',
    () => [
        { k: 'Main Branch', v: sim.bypassActive ? 'BLOCKED' : 'OPEN' },
        { k: 'Bypass Branch', v: sim.bypassActive ? 'ACTIVE' : 'CLOSED' }
    ]
);

// ----------------------------------------------------------------------------
// C. EMERGENCY BYPASS & HOLDING/RE-TREATMENT CONTAINER (x = -3.45, z = 2.45)
// ----------------------------------------------------------------------------
const bypassGroup = new THREE.Group();
prototypeGroup.add(bypassGroup);

// Motorized 3-way valve on the bypass branch
const bypassValveGroup = new THREE.Group();
bypassValveGroup.position.set(-3.45, 0.45, 0.72);
bypassGroup.add(bypassValveGroup);

const bvBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 16), MAT.darkMetal);
bvBody.rotation.x = Math.PI / 2;
bypassValveGroup.add(bvBody);

const bvActuator = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }));
bvActuator.position.y = 0.26;
bypassValveGroup.add(bvActuator);

const bvPointer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.24), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
bvPointer.position.y = 0.42;
bypassValveGroup.add(bvPointer);

// Direct PVC Waste Outlet Pipe from T-Joint 3-way valve -> Existing Soak Pit
const bypassPipePts = [
    new THREE.Vector3(-3.45, 0.45, -0.2),
    new THREE.Vector3(-3.45, 0.45, 0.72),
    new THREE.Vector3(-3.45, 0.45, 2.55),
    new THREE.Vector3(-4.25, -0.1, 3.35),
    new THREE.Vector3(-4.75, -0.35, 3.85)
];
const bypassPipe = createPipeSegment(bypassPipePts, 0.075, MAT.pvc);
bypassGroup.add(bypassPipe.mesh);
bypassGroup.add(createFlange(new THREE.Vector3(-3.45, 0.45, 0.25), 'z'));
bypassGroup.add(createFlange(new THREE.Vector3(-3.45, 0.45, 1.25), 'z'));
bypassGroup.add(createFlange(new THREE.Vector3(-4.72, -0.32, 3.82), 'z', 0.11, 0.08));

// ----------------------------------------------------------------------------
// D. COMBINED CYLINDRICAL FILTRATION CHAMBER (x = -1.05, z = -0.4)
//    Stages (top to bottom): 1. Mesh Filter, 2. Activated Carbon,
//    3. Coarse Sand, 4. Gravel, + Bottom Waste Collection Section
// ----------------------------------------------------------------------------
const filtrationGroup = new THREE.Group();
filtrationGroup.position.set(-1.05, 0, -0.4);
prototypeGroup.add(filtrationGroup);

const filtRadius = 0.88;
const filtTotalH = 3.24; // y = 0.16 .. 3.40

// Base pedestal
const filtBase = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius + 0.08, filtRadius + 0.1, 0.16, 32),
    MAT.darkMetal
);
filtBase.position.y = 0.08;
filtrationGroup.add(filtBase);

// --- BOTTOM WASTE COLLECTION SECTION (y = 0.16 .. 0.72) ---
const wasteShell = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius, filtRadius, 0.56, 32, 1, true),
    MAT.acrylic
);
wasteShell.position.y = 0.44;
filtrationGroup.add(wasteShell);

// Collected sludge layer inside bottom section
const sludgeSump = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.06, filtRadius - 0.1, 0.42, 26),
    MAT.sludge
);
sludgeSump.position.y = 0.24;
sludgeSump.scale.y = 0.15;
filtrationGroup.add(sludgeSump);

// Dirt, sludge & particle specks collecting in bottom waste section
const wasteParticleCount = 48;
const wastePositions = new Float32Array(wasteParticleCount * 3);
for (let i = 0; i < wasteParticleCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.12 + Math.random() * (filtRadius - 0.22);
    wastePositions[i * 3] = Math.cos(a) * r;
    wastePositions[i * 3 + 1] = 0.2 + Math.random() * 0.45;
    wastePositions[i * 3 + 2] = Math.sin(a) * r;
}
const wasteGeo = new THREE.BufferGeometry();
wasteGeo.setAttribute('position', new THREE.BufferAttribute(wastePositions, 3));
const wasteParticles = new THREE.Points(
    wasteGeo,
    new THREE.PointsMaterial({ color: 0x78350f, size: 0.065 })
);
filtrationGroup.add(wasteParticles);

// Perforated separator plate above bottom waste section (y = 0.72)
const separatorPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.02, filtRadius - 0.02, 0.04, 28),
    MAT.steel
);
separatorPlate.position.y = 0.72;
filtrationGroup.add(separatorPlate);

const separatorRing = new THREE.Mesh(
    new THREE.TorusGeometry(filtRadius, 0.032, 10, 32),
    MAT.darkMetal
);
separatorRing.rotation.x = Math.PI / 2;
separatorRing.position.y = 0.72;
filtrationGroup.add(separatorRing);

// Removable Cleaning / Access Point on front of bottom waste section
const cleanoutPort = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.14, 18),
    MAT.pvcJoint
);
cleanoutPort.rotation.x = Math.PI / 2;
cleanoutPort.position.set(0, 0.44, filtRadius + 0.04);
filtrationGroup.add(cleanoutPort);

const cleanoutCapGroup = new THREE.Group();
cleanoutCapGroup.position.set(0, 0.44, filtRadius + 0.13);
filtrationGroup.add(cleanoutCapGroup);

const cleanoutCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.07, 18),
    MAT.brass
);
cleanoutCap.rotation.x = Math.PI / 2;
cleanoutCapGroup.add(cleanoutCap);

const cleanoutHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.045, 0.045),
    MAT.steel
);
cleanoutHandle.position.z = 0.055;
cleanoutCapGroup.add(cleanoutHandle);

// --- 4 SEPARATE VISIBLE FILTRATION LAYERS (y = 0.74 .. 3.24) ---
// 4. Bottom Layer: Gravel (y = 0.74 .. 1.32)
const gravelTex = createGranularTexture('#64748b', ['#475569', '#94a3b8', '#334155', '#cbd5e1'], 6, 1200);
const gravelLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.05, filtRadius - 0.05, 0.56, 28),
    new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.9 })
);
gravelLayer.position.y = 1.03;
filtrationGroup.add(gravelLayer);

// 3. Lower-Middle Layer: Coarse Sand (y = 1.34 .. 1.92)
const coarseSandTex = createGranularTexture('#b48a5a', ['#92683d', '#caa374', '#78512a'], 3.2, 2400);
const coarseSandLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.05, filtRadius - 0.05, 0.56, 28),
    new THREE.MeshStandardMaterial({ map: coarseSandTex, roughness: 0.95 })
);
coarseSandLayer.position.y = 1.63;
filtrationGroup.add(coarseSandLayer);

// 2. Upper-Middle Layer: Activated Carbon (y = 1.94 .. 2.50)
const carbonTex = createGranularTexture('#18181b', ['#27272a', '#09090b', '#3f3f46', '#1e293b'], 2.5, 2800);
const carbonLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.05, filtRadius - 0.05, 0.54, 28),
    new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.85 })
);
carbonLayer.position.y = 2.22;
filtrationGroup.add(carbonLayer);

// Thin divider rings between media layers for crisp visual separation
[1.33, 1.93, 2.51].forEach((ly) => {
    const divRing = new THREE.Mesh(
        new THREE.TorusGeometry(filtRadius - 0.03, 0.018, 8, 32),
        MAT.darkMetal
    );
    divRing.rotation.x = Math.PI / 2;
    divRing.position.y = ly;
    filtrationGroup.add(divRing);
});

// 1. Top Section: Removable Mesh Filter Cartridge (y = 2.54 .. 3.16)
const meshCartridgeGroup = new THREE.Group();
filtrationGroup.add(meshCartridgeGroup);

const meshFilter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.58, 24, 1, true),
    new THREE.MeshStandardMaterial({
        map: createMeshTexture(),
        transparent: true,
        alphaTest: 0.2,
        side: THREE.DoubleSide,
        metalness: 0.5,
        roughness: 0.35
    })
);
meshFilter.position.y = 2.85;
meshCartridgeGroup.add(meshFilter);

[2.56, 3.14].forEach((ry) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 10, 24), MAT.steel);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    meshCartridgeGroup.add(ring);
});

// Trapped hair/debris specks on top mesh filter
const trappedDebris = [];
for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2;
    const h = 2.6 + Math.random() * 0.5;
    const speck = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.025, 0.03),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x29180b : 0x573b21 })
    );
    speck.position.set(Math.cos(angle) * 0.58, h, Math.sin(angle) * 0.58);
    speck.rotation.y = angle;
    speck.visible = false;
    meshCartridgeGroup.add(speck);
    trappedDebris.push(speck);
}

// Headspace water around top mesh filter
const filtHeadWater = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius - 0.04, filtRadius - 0.04, 0.72, 28),
    MAT.midWater
);
filtHeadWater.position.y = 2.88;
filtrationGroup.add(filtHeadWater);

// Outer transparent cylindrical wall for filtration stages (y = 0.72 .. 3.40)
const filtShell = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius, filtRadius, 2.68, 32, 1, true),
    MAT.acrylic
);
filtShell.position.y = 2.06;
filtrationGroup.add(filtShell);

// Top cap & removable pull handle
const filtCap = new THREE.Mesh(
    new THREE.CylinderGeometry(filtRadius + 0.06, filtRadius + 0.06, 0.16, 32),
    MAT.darkMetal
);
filtCap.position.y = 3.46;
filtrationGroup.add(filtCap);

const meshHandle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 16, Math.PI), MAT.steel);
meshHandle.position.y = 3.55;
meshCartridgeGroup.add(meshHandle);

// 4 external tie rods
for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, filtTotalH + 0.12, 8), MAT.steel);
    rod.position.set(Math.cos(ang) * (filtRadius + 0.04), 0.16 + filtTotalH / 2, Math.sin(ang) * (filtRadius + 0.04));
    filtrationGroup.add(rod);
}

// Inlet collar (top-left) & Filtered Outlet collar (lower-right)
filtrationGroup.add(createFlange(new THREE.Vector3(-filtRadius, 2.88, 0), 'x', 0.12, 0.1));
filtrationGroup.add(createFlange(new THREE.Vector3(filtRadius, 0.95, 0), 'x', 0.11, 0.1));

// Animated downward-flowing water droplets through all 4 filtration layers
const downParticleCount = 85;
const downPositions = new Float32Array(downParticleCount * 3);
for (let i = 0; i < downParticleCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * (filtRadius - 0.12);
    downPositions[i * 3] = Math.cos(a) * r;
    downPositions[i * 3 + 1] = 0.76 + Math.random() * 2.35;
    downPositions[i * 3 + 2] = Math.sin(a) * r;
}
const downGeo = new THREE.BufferGeometry();
downGeo.setAttribute('position', new THREE.BufferAttribute(downPositions, 3));
const downParticles = new THREE.Points(
    downGeo,
    new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.065 })
);
filtrationGroup.add(downParticles);

addLabel(filtrationGroup, 'D. Combined Cylindrical Filtration Chamber', new THREE.Vector3(0, 4.05, 0));
registerComponent(
    filtrationGroup,
    'filtration_chamber',
    'COMBINED 4-STAGE FILTER',
    'Combined Cylindrical Filtration Chamber',
    'Single transparent cylindrical chamber integrating 4 vertical stages (top to bottom): (1) Mesh Filter, (2) Activated Carbon, (3) Coarse Sand, and (4) Gravel, with a bottom waste collection section and removable maintenance cleanout.',
    () => [
        { k: 'Stage 1 (Top)', v: 'Removable Mesh Filter' },
        { k: 'Stage 2', v: 'Activated Carbon' },
        { k: 'Stage 3', v: 'Coarse Sand' },
        { k: 'Stage 4 (Bottom)', v: 'Gravel Bed' },
        { k: 'Bottom Waste Level', v: `${sim.sludgeLevel.toFixed(0)}%` },
        { k: 'Post-Filt Turbidity', v: `${sim.postFiltTurbidity.toFixed(1)} NTU` }
    ]
);

// ----------------------------------------------------------------------------
// F. PRE-UV SENSOR MONITORING (x = 1.25 .. 2.35, y = 2.05, z = -0.4)
// ----------------------------------------------------------------------------
const preUvPipePts = [
    new THREE.Vector3(-0.17, 0.95, -0.4),
    new THREE.Vector3(0.45, 0.95, -0.4),
    new THREE.Vector3(0.65, 2.05, -0.4),
    new THREE.Vector3(2.45, 2.05, -0.4)
];
const preUvPipe = createPipeSegment(preUvPipePts, 0.068, MAT.pvc);
prototypeGroup.add(preUvPipe.mesh);

const preSensorGroup = new THREE.Group();
preSensorGroup.position.set(1.85, 2.05, -0.4);
prototypeGroup.add(preSensorGroup);

const preSensorDefs = [
    { x: -0.45, color: 0xf59e0b, name: 'Turbidity' },
    { x: -0.15, color: 0x3b82f6, name: 'pH' },
    { x: 0.15, color: 0xa855f7, name: 'TDS' },
    { x: 0.45, color: 0x10b981, name: 'Flow' }
];

preSensorDefs.forEach((s) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14), MAT.darkMetal);
    housing.position.set(s.x, 0.14, 0);
    preSensorGroup.add(housing);

    const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.07, 14),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.35 })
    );
    cap.position.set(s.x, 0.29, 0);
    preSensorGroup.add(cap);
});

addLabel(preSensorGroup, 'F. Pre-UV Sensors (Turb/pH/TDS/Flow)', new THREE.Vector3(0, 0.72, 0));
registerComponent(
    preSensorGroup,
    'pre_uv',
    'SENSOR ARRAY 1',
    'Pre-UV Sensor Monitoring Manifold',
    'Inline instrumentation measuring Turbidity (NTU), pH, TDS (ppm), and Flow Rate (L/min) prior to the ESP32 automatic valve decision.',
    () => [
        { k: 'Turbidity', v: `${sim.postFiltTurbidity.toFixed(1)} NTU` },
        { k: 'pH', v: sim.ph.toFixed(2) },
        { k: 'TDS', v: `${sim.tds.toFixed(0)} ppm` },
        { k: 'Flow Rate', v: `${sim.flowRate.toFixed(2)} L/min` }
    ]
);

// ----------------------------------------------------------------------------
// G. ESP32 SMART CONTROLLER (x = 1.85, y = 0, z = 2.25)
// ----------------------------------------------------------------------------
const espGroup = new THREE.Group();
espGroup.position.set(1.85, 0, 2.25);
prototypeGroup.add(espGroup);

const espBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.35), MAT.darkMetal);
espBox.position.y = 0.21;
espBox.castShadow = true;
espGroup.add(espBox);

const espBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.05, 0.95),
    new THREE.MeshStandardMaterial({ map: createEsp32BoardTexture(), roughness: 0.4 })
);
espBoard.position.y = 0.44;
espGroup.add(espBoard);

// Power & WiFi status LEDs on ESP32
const espPowerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
);
espPowerLed.position.set(-0.7, 0.48, 0.35);
espGroup.add(espPowerLed);

const espTxLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
espTxLed.position.set(-0.55, 0.48, 0.35);
espGroup.add(espTxLed);

// Clear acrylic protective cover over ESP32
const espCover = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 1.28), MAT.acrylic);
espCover.position.y = 0.54;
espGroup.add(espCover);

// Physical wiring harnesses from ESP32 to Sensors, Auto-Valve, and UV Chamber
createWire([
    new THREE.Vector3(1.4, 0.35, 1.6),
    new THREE.Vector3(1.4, 0.12, 0.4),
    new THREE.Vector3(1.85, 2.34, -0.4)
], 0x38bdf8); // Pre-UV sensors wire

createWire([
    new THREE.Vector3(1.85, 0.35, 1.6),
    new THREE.Vector3(2.2, 0.12, 0.5),
    new THREE.Vector3(2.68, 2.28, -0.4)
], 0xf59e0b); // Auto-valve control wire

createWire([
    new THREE.Vector3(2.25, 0.35, 1.6),
    new THREE.Vector3(3.2, 0.12, 0.5),
    new THREE.Vector3(3.65, 1.6, -0.4)
], 0x3b82f6); // UV status wire

createWire([
    new THREE.Vector3(2.55, 0.35, 1.6),
    new THREE.Vector3(4.2, 0.12, 0.4),
    new THREE.Vector3(4.55, 1.62, -0.4)
], 0x22c55e); // Post-UV sensors wire

addLabel(espGroup, 'G. ESP32 SMART CONTROLLER', new THREE.Vector3(0, 1.05, 0), 'esp-label');
registerComponent(
    espGroup,
    'esp32',
    'MICROCONTROLLER',
    'ESP32 Smart Controller',
    'Central ESP-WROOM-32 controller receiving Pre-UV and Post-UV sensor telemetry via GPIO pins, driving the 3-way automatic valve decision logic, and monitoring UV-C chamber interlock status.',
    () => [
        { k: 'Board', v: 'ESP-WROOM-32 (3.3V)' },
        { k: 'Telemetry', v: 'ONLINE (Simulated)' },
        { k: 'Valve Output', v: sim.autoValveState }
    ]
);

// ----------------------------------------------------------------------------
// H. AUTOMATIC VALVE & ENCLOSED UV CHAMBER
// ----------------------------------------------------------------------------
const autoValveGroup = new THREE.Group();
autoValveGroup.position.set(2.68, 2.05, -0.4);
prototypeGroup.add(autoValveGroup);

const avBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 16), MAT.pvcJoint);
avBody.rotation.z = Math.PI / 2;
autoValveGroup.add(avBody);

const avActuator = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.28, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
);
avActuator.position.y = 0.24;
autoValveGroup.add(avActuator);

const avLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
);
avLed.position.set(0, 0.4, 0.1);
autoValveGroup.add(avLed);

// Diversion pipe from Auto-Valve joining the direct PVC waste outlet pipe to Soak Pit
const divertPipePts = [
    new THREE.Vector3(2.68, 1.92, -0.4),
    new THREE.Vector3(2.68, 0.65, -0.4),
    new THREE.Vector3(2.68, 0.65, 1.15),
    new THREE.Vector3(-3.45, 0.45, 2.55),
    new THREE.Vector3(-4.25, -0.1, 3.35),
    new THREE.Vector3(-4.75, -0.35, 3.85)
];
const divertPipe = createPipeSegment(divertPipePts, 0.055, MAT.pvc);
prototypeGroup.add(divertPipe.mesh);

addLabel(autoValveGroup, 'H1. Automatic Valve', new THREE.Vector3(0, 0.72, 0));
registerComponent(
    autoValveGroup,
    'auto_valve',
    'ESP32 ACTUATOR',
    'Automatic 3-Way Control Valve',
    'Routes filtered water to the Enclosed UV Chamber when Pre-UV turbidity, pH, and TDS satisfy ESP32 thresholds; diverts non-compliant water to the Holding Tank.',
    () => [
        { k: 'Position', v: sim.autoValveState },
        { k: 'Max Turbidity', v: `${getThresholds().maxTurb} NTU` }
    ]
);

// Enclosed UV Treatment Chamber (x = 3.65, y = 1.45, z = -0.4)
const pipeToUv = createPipeSegment([
    new THREE.Vector3(2.82, 2.05, -0.4),
    new THREE.Vector3(3.12, 2.05, -0.4),
    new THREE.Vector3(3.12, 1.45, -0.4)
], 0.068, MAT.pvc);
prototypeGroup.add(pipeToUv.mesh);

const uvGroup = new THREE.Group();
uvGroup.position.set(3.65, 1.45, -0.4);
prototypeGroup.add(uvGroup);

// Fully enclosed stainless steel UV chamber (never exposes bare UV-C lamp)
const uvBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.05, 24),
    MAT.steel
);
uvBody.rotation.z = Math.PI / 2;
uvBody.castShadow = true;
uvGroup.add(uvBody);

// Support cradle
const uvStand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.45), MAT.darkMetal);
uvStand.position.y = -0.8;
uvGroup.add(uvStand);

// Shielded UV status glow ring & interlock indicator (no exposed UV-C source)
const uvGlowMat = new THREE.MeshBasicMaterial({ color: 0x1e3a8a });
const uvStatusRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 10, 24), uvGlowMat);
uvStatusRing.rotation.y = Math.PI / 2;
uvGroup.add(uvStatusRing);

const uvInterlockLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
);
uvInterlockLed.position.set(0.22, 0.34, 0.16);
uvGroup.add(uvInterlockLed);

addLabel(uvGroup, 'H2. Enclosed UV Chamber', new THREE.Vector3(0, 0.68, 0));
registerComponent(
    uvGroup,
    'uv_chamber',
    'ENCLOSED DISINFECTION',
    'Enclosed UV-C Treatment Chamber',
    'Shielded stainless-steel UV-C chamber with safety interlock. Displays a shielded blue status glow when active; never exposes an operating UV-C lamp to the user.',
    () => [
        { k: 'UV-C Status', v: sim.uvActive ? 'ON (Shielded)' : 'OFF' },
        { k: 'Safety Interlock', v: 'CLOSED / SAFE' }
    ]
);

// ----------------------------------------------------------------------------
// I. POST-UV SENSOR MONITORING (x = 4.55, y = 1.45, z = -0.4)
// ----------------------------------------------------------------------------
const postUvPipe = createPipeSegment([
    new THREE.Vector3(4.18, 1.45, -0.4),
    new THREE.Vector3(4.95, 1.45, -0.4),
    new THREE.Vector3(5.05, 2.15, -0.4)
], 0.065, MAT.pvc);
prototypeGroup.add(postUvPipe.mesh);

const postSensorGroup = new THREE.Group();
postSensorGroup.position.set(4.55, 1.45, -0.4);
prototypeGroup.add(postSensorGroup);

[
    { x: -0.22, color: 0xf59e0b },
    { x: 0.0, color: 0x3b82f6 },
    { x: 0.22, color: 0xa855f7 }
].forEach((s) => {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.2, 12), MAT.darkMetal);
    body.position.set(s.x, 0.12, 0);
    postSensorGroup.add(body);
    const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12),
        new THREE.MeshStandardMaterial({ color: s.color })
    );
    cap.position.set(s.x, 0.24, 0);
    postSensorGroup.add(cap);
});

addLabel(postSensorGroup, 'I. Post-UV Sensors', new THREE.Vector3(0, 0.62, 0));
registerComponent(
    postSensorGroup,
    'post_uv',
    'SENSOR ARRAY 2',
    'Post-UV Sensor Monitoring',
    'Verifies Turbidity, pH, and TDS after UV treatment. Note: UV-C inactivates microorganisms only; it does not remove dissolved salts (TDS) or certify potability.',
    () => [
        { k: 'Post-UV Turbidity', v: `${sim.postUvTurbidity.toFixed(1)} NTU` },
        { k: 'pH', v: sim.ph.toFixed(2) },
        { k: 'TDS (Unchanged by UV)', v: `${sim.tds.toFixed(0)} ppm` }
    ]
);

// ----------------------------------------------------------------------------
// J. CLEAN WATER STORAGE TANK – BOX 2 & OUTLET TAP (x = 6.0, z = -0.4)
// ----------------------------------------------------------------------------
const cleanTankGroup = new THREE.Group();
cleanTankGroup.position.set(6.0, 0, -0.4);
prototypeGroup.add(cleanTankGroup);

const box2W = 2.1, box2H = 2.5, box2D = 2.25;
const box2Shell = new THREE.Mesh(new THREE.BoxGeometry(box2W, box2H, box2D), MAT.acrylic);
box2Shell.position.y = box2H / 2;
cleanTankGroup.add(box2Shell);

const box2Edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(box2W, box2H, box2D)),
    new THREE.LineBasicMaterial({ color: 0x38bdf8 })
);
box2Edges.position.y = box2H / 2;
cleanTankGroup.add(box2Edges);

const box2Rim = new THREE.Mesh(new THREE.BoxGeometry(box2W + 0.12, 0.1, box2D + 0.12), MAT.darkMetal);
box2Rim.position.y = box2H + 0.03;
cleanTankGroup.add(box2Rim);

// Water-level sensor indicator on Box 2
const levelSensor2 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 16), MAT.steel);
levelSensor2.position.set(-0.6, box2H + 0.16, 0);
cleanTankGroup.add(levelSensor2);
const levelLed2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
levelLed2.position.set(-0.6, box2H + 0.29, 0);
cleanTankGroup.add(levelLed2);

// Clean water volume inside Box 2
const cleanWaterMesh = new THREE.Mesh(
    new THREE.BoxGeometry(box2W - 0.12, 1, box2D - 0.12),
    MAT.cleanWater
);
cleanWaterMesh.position.y = 0.05;
cleanTankGroup.add(cleanWaterMesh);

// Outlet Tap on front of Box 2
const tapGroup = new THREE.Group();
tapGroup.position.set(0, 0.78, box2D / 2 + 0.02);
cleanTankGroup.add(tapGroup);

const tapStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 14), MAT.steel);
tapStem.rotation.x = Math.PI / 2;
tapStem.position.z = 0.16;
tapGroup.add(tapStem);

const tapSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.22, 14), MAT.steel);
tapSpout.position.set(0, -0.09, 0.3);
tapGroup.add(tapSpout);

const tapHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
tapHandle.position.set(0, 0.11, 0.2);
tapGroup.add(tapHandle);

// Animated stream from tap
const tapStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.65, 12),
    MAT.cleanWater
);
tapStream.position.set(0, -0.45, 0.3);
tapStream.visible = false;
tapGroup.add(tapStream);

// Small Collection Container / Beaker below the tap
const beakerGroup = new THREE.Group();
beakerGroup.position.set(6.0, 0, 1.38);
prototypeGroup.add(beakerGroup);

const beakerShell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.62, 24, 1, true), MAT.acrylic);
beakerShell.position.y = 0.31;
beakerGroup.add(beakerShell);
const beakerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24), MAT.darkMetal);
beakerBase.position.y = 0.02;
beakerGroup.add(beakerBase);

const beakerWater = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 22), MAT.cleanWater);
beakerWater.position.y = 0.05;
beakerWater.visible = false;
beakerGroup.add(beakerWater);

addLabel(cleanTankGroup, 'J. Clean Water Tank (Box 2) & Tap', new THREE.Vector3(0, 2.95, 0));
registerComponent(
    cleanTankGroup,
    'clean_tank',
    'BOX 2 • OUTPUT STORAGE',
    'Clean Water Storage Tank & Outlet Tap',
    'Stores post-UV filtered water with a level sensor and manual outlet tap that dispenses into the collection beaker. Click the tap or use dashboard controls to open/close.',
    () => [
        { k: 'Clean Tank Level', v: `${sim.cleanLevel.toFixed(0)}%` },
        { k: 'Outlet Tap', v: sim.tapOpen ? 'OPEN (Dispensing)' : 'CLOSED' },
        { k: 'Classification', v: 'Non-Potable Demo Output' }
    ]
);

// ----------------------------------------------------------------------------
// K. BOTTOM WASTE OUTLET PVC PIPE DIRECTLY TO EXISTING SOAK PIT & DRAIN VALVE
// ----------------------------------------------------------------------------
function createSmallDrainValve(pos) {
    const g = new THREE.Group();
    g.position.copy(pos);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12), MAT.brass);
    body.rotation.x = Math.PI / 2;
    g.add(body);
    const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.03, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 })
    );
    handle.position.y = 0.08;
    g.add(handle);
    prototypeGroup.add(g);
    return handle;
}

// Separate PVC waste outlet pipe from bottom waste collection section -> Existing Soak Pit
const wasteToSoakPts = [
    new THREE.Vector3(-1.45, 0.28, 0.38),
    new THREE.Vector3(-1.45, 0.28, 1.35),
    new THREE.Vector3(-2.35, 0.28, 2.55),
    new THREE.Vector3(-3.85, -0.05, 3.62),
    new THREE.Vector3(-4.65, -0.32, 3.98)
];
const wasteToSoakPipe = createPipeSegment(wasteToSoakPts, 0.065, MAT.pvc);
prototypeGroup.add(wasteToSoakPipe.mesh);
prototypeGroup.add(createFlange(new THREE.Vector3(-1.45, 0.28, 0.48), 'z', 0.1, 0.08));
prototypeGroup.add(createFlange(new THREE.Vector3(-4.62, -0.30, 3.95), 'z', 0.1, 0.08));

const wasteDrainValveHandle = createSmallDrainValve(new THREE.Vector3(-1.45, 0.28, 0.85));

// ============================================================================
// L. HOUSEHOLD GREYWATER SOURCES, UNDERGROUND DRAINAGE, CHAMBER & SOAK PIT
// ============================================================================
const householdGroup = new THREE.Group();
scene.add(householdGroup);

// Ground-level terrain & cutaway underground soil trench
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1e2923, roughness: 0.92, metalness: 0.05 });
const groundPlane = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.14, 13.5), groundMat);
groundPlane.position.set(-4.2, -0.52, 0.8);
groundPlane.receiveShadow = true;
householdGroup.add(groundPlane);

// Raised concrete platform under existing AQUAGUARD prototype (Ground-level outside installation)
const concretePad = new THREE.Mesh(
    new THREE.BoxGeometry(15.9, 0.16, 7.3),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.1 })
);
concretePad.position.set(0.1, -0.43, 0.2);
concretePad.receiveShadow = true;
householdGroup.add(concretePad);

// Cutaway underground trench along greywater pipe path (shows underground pipe clearly)
const soilCutaway = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.65, 3.2),
    new THREE.MeshPhysicalMaterial({ color: 0x4b3621, transparent: true, opacity: 0.32, roughness: 0.95, depthWrite: false })
);
soilCutaway.position.set(-11.8, -0.85, -0.2);
householdGroup.add(soilCutaway);

// Small Individual Village House (x = -16.0 .. -10.2, z = -2.4 .. 2.2)
const houseGroup = new THREE.Group();
houseGroup.position.set(-13.1, -0.45, -0.1);
householdGroup.add(houseGroup);

// House concrete plinth & tiled floor
const housePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 0.18, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
);
housePlinth.position.y = 0.09;
houseGroup.add(housePlinth);

// Cutaway semi-transparent walls so all 4 interior greywater sources are clearly visible
const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2d5c3,
    transparent: true,
    opacity: 0.34,
    roughness: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false
});
const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.3, 0.12), wallMat);
backWall.position.set(0, 1.33, -2.24);
houseGroup.add(backWall);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 4.48), wallMat);
leftWall.position.set(-2.74, 1.33, 0);
houseGroup.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.3, 4.48), wallMat);
rightWall.position.set(2.74, 1.33, 0);
houseGroup.add(rightWall);

// Interior room partition (separates Bathroom/Laundry from Kitchen/Washbasin)
const midPartition = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 4.2), wallMat);
midPartition.position.set(0, 1.08, 0);
houseGroup.add(midPartition);

// Village house sloped roof frame (wireframe/open ridge so interior stays visible)
const roofMat = new THREE.MeshPhysicalMaterial({
    color: 0x9a3412,
    transparent: true,
    opacity: 0.28,
    roughness: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false
});
const roofSlope1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 2.6), roofMat);
roofSlope1.position.set(0, 2.9, -1.15);
roofSlope1.rotation.x = -0.35;
houseGroup.add(roofSlope1);

const roofSlope2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 2.6), roofMat);
roofSlope2.position.set(0, 2.9, 1.15);
roofSlope2.rotation.x = 0.35;
houseGroup.add(roofSlope2);

// 1) Bathroom / Bathing Area (No toilet/blackwater)
const bathGroup = new THREE.Group();
bathGroup.position.set(-1.6, 0.18, -1.25);
houseGroup.add(bathGroup);
const bathTray = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.3), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3 }));
bathGroup.add(bathTray);
const showerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 10), MAT.steel);
showerPole.position.set(-0.55, 0.85, -0.5);
bathGroup.add(showerPole);
const showerHead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 14), MAT.steel);
showerHead.position.set(-0.35, 1.62, -0.5);
showerHead.rotation.z = -0.4;
bathGroup.add(showerHead);
addLabel(bathGroup, '1. Bathroom Greywater', new THREE.Vector3(0, 1.9, 0));

// 2) Laundry / Washing Machine Area
const laundryGroup = new THREE.Group();
laundryGroup.position.set(-1.6, 0.18, 1.15);
houseGroup.add(laundryGroup);
const washerBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.82), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }));
washerBody.position.y = 0.475;
laundryGroup.add(washerBody);
const washerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20), MAT.darkMetal);
washerDrum.rotation.x = Math.PI / 2;
washerDrum.position.set(0, 0.5, 0.42);
laundryGroup.add(washerDrum);
addLabel(laundryGroup, '3. Laundry Greywater', new THREE.Vector3(0, 1.3, 0));

// 3) Kitchen / Utensil-Washing Area
const kitchenGroup = new THREE.Group();
kitchenGroup.position.set(1.5, 0.18, -1.25);
houseGroup.add(kitchenGroup);
const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.9), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 }));
counter.position.y = 0.425;
kitchenGroup.add(counter);
const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.52), MAT.steel);
sinkBasin.position.set(0, 0.86, 0);
kitchenGroup.add(sinkBasin);
const kitchenTap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), MAT.steel);
kitchenTap.position.set(0, 1.02, -0.25);
kitchenGroup.add(kitchenTap);
addLabel(kitchenGroup, '2. Kitchen Greywater', new THREE.Vector3(0, 1.45, 0));

// 4) Washbasin Area
const basinGroup = new THREE.Group();
basinGroup.position.set(1.5, 0.18, 1.15);
houseGroup.add(basinGroup);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.78, 14), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 }));
pedestal.position.y = 0.39;
basinGroup.add(pedestal);
const basinBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.18, 0.22, 18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
basinBowl.position.y = 0.84;
basinGroup.add(basinBowl);
addLabel(basinGroup, '4. Washbasin Greywater', new THREE.Vector3(0, 1.32, 0));

registerComponent(
    houseGroup,
    'village_house',
    'UPSTREAM GREYWATER SOURCES',
    'Individual Village House (Greywater Only)',
    'Shows 4 household greywater sources (Bathroom, Kitchen, Laundry, Washbasin) joining via underground PVC T-joints into a common greywater pipe. Toilet/blackwater is strictly excluded.',
    () => [
        { k: 'Sources Connected', v: '4 Greywater Branches' },
        { k: 'Blackwater / Toilet', v: 'EXCLUDED' },
        { k: 'Outlet', v: 'Underground Common Pipe' }
    ]
);

// Underground Common Greywater Pipe & 4 Branch Pipes with Physical PVC T-Joints
// House origin is (-13.1, -0.45, -0.1) -> world coords of fixtures:
// Bath: (-14.7, -0.27, -1.35) | Laundry: (-14.7, -0.27, 1.05)
// Kitchen: (-11.6, 0.45, -1.35) | Washbasin: (-11.6, 0.45, 1.05)
// Common underground pipe runs along y = -0.82, z = -0.4 from x = -14.7 to x = -8.4 (Inspection Chamber)
const commonPipePts = [
    new THREE.Vector3(-14.7, -0.82, -0.4),
    new THREE.Vector3(-11.6, -0.82, -0.4),
    new THREE.Vector3(-8.4, -0.82, -0.4)
];
householdGroup.add(createPipeSegment(commonPipePts, 0.085, MAT.pvc).mesh);

const bathPipePts = [
    new THREE.Vector3(-14.7, -0.27, -1.35),
    new THREE.Vector3(-14.7, -0.82, -1.35),
    new THREE.Vector3(-14.7, -0.82, -0.4)
];
householdGroup.add(createPipeSegment(bathPipePts, 0.055, MAT.pvc).mesh);

const laundryPipePts = [
    new THREE.Vector3(-14.7, -0.1, 1.05),
    new THREE.Vector3(-14.7, -0.82, 1.05),
    new THREE.Vector3(-14.7, -0.82, -0.4)
];
householdGroup.add(createPipeSegment(laundryPipePts, 0.055, MAT.pvc).mesh);

const kitchenPipePts = [
    new THREE.Vector3(-11.6, 0.45, -1.35),
    new THREE.Vector3(-11.6, -0.82, -1.35),
    new THREE.Vector3(-11.6, -0.82, -0.4)
];
householdGroup.add(createPipeSegment(kitchenPipePts, 0.055, MAT.pvc).mesh);

const washbasinPipePts = [
    new THREE.Vector3(-11.6, 0.45, 1.05),
    new THREE.Vector3(-11.6, -0.82, 1.05),
    new THREE.Vector3(-11.6, -0.82, -0.4)
];
householdGroup.add(createPipeSegment(washbasinPipePts, 0.055, MAT.pvc).mesh);

// Physical PVC T-Joints on the underground Common Greywater Pipe
function createUndergroundTJoint(xPos) {
    const tg = new THREE.Group();
    tg.position.set(xPos, -0.82, -0.4);
    const mainSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 16), MAT.pvcJoint);
    mainSeg.rotation.z = Math.PI / 2;
    tg.add(mainSeg);
    const crossSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.46, 16), MAT.pvcJoint);
    crossSeg.rotation.x = Math.PI / 2;
    tg.add(crossSeg);
    householdGroup.add(tg);
    return tg;
}

const ugTJoint1 = createUndergroundTJoint(-14.7);
const ugTJoint2 = createUndergroundTJoint(-11.6);
addLabel(ugTJoint2, '5. T-Joint Connection', new THREE.Vector3(0, 0.38, 0.45));

const commonPipeAnchor = new THREE.Group();
commonPipeAnchor.position.set(-10.1, -0.82, -0.4);
householdGroup.add(commonPipeAnchor);
addLabel(commonPipeAnchor, '6. Common Greywater Pipe', new THREE.Vector3(0, 0.35, 0));

// Household Inspection Chamber (x = -8.4, z = -0.4) beside AQUAGUARD
const chamberGroup = new THREE.Group();
chamberGroup.position.set(-8.4, -0.45, -0.4);
householdGroup.add(chamberGroup);

const chamberBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 1.05, 1.05),
    new THREE.MeshPhysicalMaterial({ color: 0x64748b, transparent: true, opacity: 0.45, roughness: 0.8 })
);
chamberBox.position.y = -0.12;
chamberGroup.add(chamberBox);

const chamberEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.05, 1.05, 1.05)),
    new THREE.LineBasicMaterial({ color: 0x94a3b8 })
);
chamberEdges.position.y = -0.12;
chamberGroup.add(chamberEdges);

const chamberWater = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.42, 0.92),
    MAT.dirtyWater
);
chamberWater.position.y = -0.38;
chamberGroup.add(chamberWater);

const chamberRim = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.16), MAT.darkMetal);
chamberRim.position.y = 0.42;
chamberGroup.add(chamberRim);

addLabel(chamberGroup, '7. Inspection Chamber', new THREE.Vector3(0, 0.95, 0));
registerComponent(
    chamberGroup,
    'inspection_chamber',
    'GREYWATER INTAKE',
    'Household Inspection Chamber',
    'Collects combined household greywater from the underground common pipe and feeds it above ground into the AQUAGUARD installation point.',
    () => [
        { k: 'Location', v: 'Outside House (Ground Level)' },
        { k: 'Feed Source', v: '4 Greywater Branches' }
    ]
);

// Direct riser pipe from Inspection Chamber -> Inlet PVC Pipe (no intermediate tank)
const chamberToAqPts = [
    new THREE.Vector3(-7.88, -0.55, -0.4),
    new THREE.Vector3(-7.35, -0.55, -0.4),
    new THREE.Vector3(-7.25, 0.45, -0.4)
];
householdGroup.add(createPipeSegment(chamberToAqPts, 0.08, MAT.pvc).mesh);
householdGroup.add(createFlange(new THREE.Vector3(-7.25, 0.45, -0.4), 'x', 0.12, 0.1));

// Label 8: AQUAGUARD Installation Point (placed cleanly at front of raised platform)
const aqInstallAnchor = new THREE.Group();
aqInstallAnchor.position.set(-1.95, 0.05, 0.5);
householdGroup.add(aqInstallAnchor);
addLabel(aqInstallAnchor, '8. AQUAGUARD Installation Point', new THREE.Vector3(0, 0.2, 0.9));

// Existing Soak Pit (x = -5.1, z = 4.1) + Residual liquid pipe from Holding/Backwash outlet
const soakPitGroup = new THREE.Group();
soakPitGroup.position.set(-5.1, -0.45, 4.1);
householdGroup.add(soakPitGroup);

const soakWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 0.75, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9, side: THREE.DoubleSide })
);
soakWall.position.y = -0.2;
soakPitGroup.add(soakWall);

const soakGravel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 0.8, 0.25, 24),
    new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.95 })
);
soakGravel.position.y = -0.35;
soakPitGroup.add(soakGravel);

const soakRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.07, 10, 24), MAT.darkMetal);
soakRing.rotation.x = Math.PI / 2;
soakRing.position.y = 0.16;
soakPitGroup.add(soakRing);

addLabel(soakPitGroup, '9. Existing Soak Pit', new THREE.Vector3(0, 0.72, 0));
registerComponent(
    soakPitGroup,
    'soak_pit',
    'RESIDUAL DRAINAGE',
    'Existing Household Soak Pit',
    'Receives residual/overflow wastewater when suitable, keeping treated recycled water storage completely separate.',
    () => [
        { k: 'Connection', v: 'Residual / Holding Overflow' },
        { k: 'Media', v: 'Permeable Gravel Bed' }
    ]
);

// Label 10: Recycled Water Storage (anchored beside Clean Water Tank Box 2)
const recycledAnchor = new THREE.Group();
recycledAnchor.position.set(6.0, 0.05, 1.55);
householdGroup.add(recycledAnchor);
addLabel(recycledAnchor, '10. Recycled Water Storage', new THREE.Vector3(0, 0.75, 0.55));

// ============================================================================
// 5. ANIMATED WATER FLOW PARTICLES ALONG 3D PIPELINES
// ============================================================================
function createFlowStream(points, colorHex, count = 22) {
    const curve = new THREE.CatmullRomCurve3(points);
    const spheres = [];
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const geom = new THREE.SphereGeometry(0.042, 8, 8);
    for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geom, mat);
        m.visible = false;
        scene.add(m);
        spheres.push({ mesh: m, t: i / count });
    }
    return { curve, spheres };
}

const streams = {
    inlet: createFlowStream([
        new THREE.Vector3(-7.25, 0.45, -0.4),
        new THREE.Vector3(-3.45, 0.45, -0.4)
    ], 0xb45309, 18),
    mainToAq: createFlowStream(inletPipe2Pts, 0xb45309, 14),
    bypass: createFlowStream(bypassPipePts, 0xef4444, 22),
    preUv: createFlowStream(preUvPipePts, 0x38bdf8, 16),
    toUv: createFlowStream([
        new THREE.Vector3(2.82, 2.05, -0.4),
        new THREE.Vector3(3.12, 2.05, -0.4),
        new THREE.Vector3(3.12, 1.45, -0.4)
    ], 0x38bdf8, 8),
    divert: createFlowStream(divertPipePts, 0xf59e0b, 30),
    postUv: createFlowStream([
        new THREE.Vector3(4.18, 1.45, -0.4),
        new THREE.Vector3(4.95, 1.45, -0.4),
        new THREE.Vector3(5.05, 2.15, -0.4)
    ], 0x7dd3fc, 12),
    residualToSoak: createFlowStream(bypassPipePts, 0xf59e0b, 16),
    wasteToSoak: createFlowStream(wasteToSoakPts, 0x78350f, 18),
    houseBath: createFlowStream(bathPipePts, 0xa16207, 10),
    houseLaundry: createFlowStream(laundryPipePts, 0x94a3b8, 10),
    houseKitchen: createFlowStream(kitchenPipePts, 0xb45309, 10),
    houseWashbasin: createFlowStream(washbasinPipePts, 0x64748b, 10),
    houseCommon: createFlowStream(commonPipePts, 0x854d0e, 18),
    chamberToAq: createFlowStream(chamberToAqPts, 0xb45309, 12)
};

function updateStream(streamObj, active, speed, dt) {
    streamObj.spheres.forEach((s) => {
        s.mesh.visible = active;
        if (active) {
            s.t = (s.t + dt * speed) % 1;
            s.mesh.position.copy(streamObj.curve.getPointAt(s.t));
        }
    });
}

// ============================================================================
// 6. SIMULATION STATE MACHINE, ESP32 LOGIC & CHART.JS
// ============================================================================
const sim = {
    running: false,
    paused: false,
    bypassActive: false,
    tapOpen: false,
    inputLevel: 65,
    cleanLevel: 12,
    holdingLevel: 0,
    beakerLevel: 0,
    sludgeLevel: 8,
    preTurbidity: 142.0,
    postFiltTurbidity: 14.5,
    postUvTurbidity: 11.2,
    ph: 6.85,
    tds: 485,
    flowRate: 0.0,
    uvActive: false,
    autoValveState: 'STANDBY',
    activeStage: 'idle',
    stageTimer: 0,
    wasteRemoval: false,
    drainValveOpen: false,
    maintenanceMode: false,
    wasteLevel: 0,
    wasteFullWarned: false
};

function getThresholds() {
    return {
        maxTurb: parseFloat(document.getElementById('cfgMaxTurbidity').value) || 25,
        minPh: parseFloat(document.getElementById('cfgMinPh').value) || 6.0,
        maxPh: parseFloat(document.getElementById('cfgMaxPh').value) || 8.5,
        maxTds: parseFloat(document.getElementById('cfgMaxTds').value) || 800
    };
}

// Chart.js Initialization
const maxChartPoints = 24;
const chartLabels = Array.from({ length: maxChartPoints }, (_, i) => `${i - maxChartPoints + 1}s`);

const turbidityChart = new Chart(document.getElementById('turbidityChart'), {
    type: 'line',
    data: {
        labels: [...chartLabels],
        datasets: [
            { label: 'Pre-Treat', data: Array(maxChartPoints).fill(142), borderColor: '#d97706', borderWidth: 1.8, pointRadius: 0, tension: 0.3 },
            { label: 'Post-Filt', data: Array(maxChartPoints).fill(14.5), borderColor: '#38bdf8', borderWidth: 1.8, pointRadius: 0, tension: 0.3 },
            { label: 'Post-UV', data: Array(maxChartPoints).fill(11.2), borderColor: '#22c55e', borderWidth: 1.8, pointRadius: 0, tension: 0.3 }
        ]
    },
    options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 10 } } } },
        scales: {
            x: { display: false },
            y: { ticks: { color: '#94a3b8', font: { size: 9 } }, grid: { color: 'rgba(148,163,184,0.1)' } }
        }
    }
});

const qualityChart = new Chart(document.getElementById('qualityChart'), {
    type: 'line',
    data: {
        labels: [...chartLabels],
        datasets: [
            { label: 'pH', data: Array(maxChartPoints).fill(6.85), borderColor: '#3b82f6', borderWidth: 1.8, pointRadius: 0, tension: 0.3 },
            { label: 'TDS (x100)', data: Array(maxChartPoints).fill(4.85), borderColor: '#a855f7', borderWidth: 1.8, pointRadius: 0, tension: 0.3 },
            { label: 'Flow (L/m)', data: Array(maxChartPoints).fill(0), borderColor: '#10b981', borderWidth: 1.8, pointRadius: 0, tension: 0.3 }
        ]
    },
    options: {
        animation: false,
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#94a3b8', boxWidth: 10, font: { size: 10 } } } },
        scales: {
            x: { display: false },
            y: { ticks: { color: '#94a3b8', font: { size: 9 } }, grid: { color: 'rgba(148,163,184,0.1)' } }
        }
    }
});

function pushAlert(message, type = 'info') {
    const list = document.getElementById('alertList');
    const item = document.createElement('div');
    item.className = `alert-item ${type}`;
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    item.textContent = `[${time}] ${message}`;
    list.prepend(item);
    while (list.children.length > 12) {
        list.removeChild(list.lastChild);
    }
}

// ============================================================================
// 7. UI BUTTON HANDLERS (ALL 8 CONTROLS + CAMERA + INSPECTOR)
// ============================================================================
document.getElementById('btnAddDirty').addEventListener('click', () => {
    sim.inputLevel = Math.min(100, sim.inputLevel + 25);
    sim.preTurbidity = Math.min(240, sim.preTurbidity + 18);
    pushAlert(`Added simulated dirty water. Input Tank (Box 1) at ${sim.inputLevel.toFixed(0)}%.`, 'info');
    updateDashboardUI();
});

document.getElementById('btnStart').addEventListener('click', () => {
    if (sim.inputLevel <= 2) {
        pushAlert('Input Tank (Box 1) is empty! Click "Add Dirty Water" first.', 'warn');
        return;
    }
    sim.running = true;
    sim.paused = false;
    if (sim.bypassActive) {
        pushAlert('Emergency Bypass is active: routing untreated water directly to Existing Soak Pit.', 'danger');
    } else {
        pushAlert('Treatment started: Pumping through T-Joint → Combined Cylindrical Filtration Chamber → Sensors → UV.', 'success');
    }
});

document.getElementById('btnPause').addEventListener('click', () => {
    if (!sim.running) return;
    sim.paused = !sim.paused;
    document.getElementById('btnPause').textContent = sim.paused ? '3. Resume' : '3. Pause';
    pushAlert(sim.paused ? 'Simulation paused.' : 'Simulation resumed.', 'warn');
});

document.getElementById('btnReset').addEventListener('click', () => {
    sim.running = false;
    sim.paused = false;
    sim.bypassActive = false;
    sim.tapOpen = false;
    sim.inputLevel = 65;
    sim.cleanLevel = 12;
    sim.holdingLevel = 0;
    sim.beakerLevel = 0;
    sim.sludgeLevel = 8;
    sim.preTurbidity = 142.0;
    sim.postFiltTurbidity = 14.5;
    sim.postUvTurbidity = 11.2;
    sim.ph = 6.85;
    sim.tds = 485;
    sim.flowRate = 0.0;
    sim.uvActive = false;
    sim.autoValveState = 'STANDBY';
    sim.activeStage = 'idle';
    sim.stageTimer = 0;
    sim.wasteRemoval = false;
    sim.drainValveOpen = false;
    sim.maintenanceMode = false;
    sim.wasteLevel = 0;
    sim.wasteFullWarned = false;
    document.getElementById('btnPause').textContent = '3. Pause';
    trappedDebris.forEach((d) => { d.visible = false; });
    pushAlert('System reset to initial tabletop demonstration state.', 'info');
    updateDashboardUI();
});

// Waste Removal Control Panel Handlers
document.getElementById('btnWasteToggle').addEventListener('click', () => {
    if (!sim.wasteRemoval && sim.wasteLevel >= 100) {
        pushAlert('WARNING: Waste Collection Tank is full! Empty it before resuming waste removal.', 'danger');
        return;
    }
    sim.wasteRemoval = !sim.wasteRemoval;
    if (sim.wasteRemoval && !sim.drainValveOpen) {
        sim.drainValveOpen = true;
        pushAlert('Waste Removal ON & Drain Valve OPENED: Draining bottom waste directly to Existing Soak Pit.', 'warn');
    } else {
        pushAlert(sim.wasteRemoval ? 'Waste Removal activated.' : 'Waste Removal turned OFF.', 'info');
    }
    updateDashboardUI();
});

document.getElementById('btnDrainValveToggle').addEventListener('click', () => {
    sim.drainValveOpen = !sim.drainValveOpen;
    pushAlert(sim.drainValveOpen ? 'Waste Drain Valves OPENED.' : 'Waste Drain Valves CLOSED.', 'info');
    updateDashboardUI();
});

document.getElementById('btnMaintToggle').addEventListener('click', () => {
    sim.maintenanceMode = !sim.maintenanceMode;
    if (sim.maintenanceMode) {
        sim.paused = true;
        pushAlert('Maintenance Mode ON: Mesh filter lifted & bottom cleanout access cap opened for maintenance.', 'warn');
    } else {
        pushAlert('Maintenance Mode OFF: Mesh filter & bottom cleanout access cap sealed.', 'success');
    }
    updateDashboardUI();
});

document.getElementById('btnEmptyWaste').addEventListener('click', () => {
    sim.sludgeLevel = 0;
    sim.wasteLevel = 0;
    sim.wasteFullWarned = false;
    trappedDebris.forEach((d) => { d.visible = false; });
    pushAlert('Bottom waste collection section & mesh filter manually cleaned of collected solids.', 'success');
    updateDashboardUI();
});

document.getElementById('btnBypassOn').addEventListener('click', () => {
    sim.bypassActive = true;
    sim.uvActive = false;
    sim.autoValveState = 'BYPASSED';
    pushAlert('EMERGENCY BYPASS ACTIVATED: Main treatment stopped. Untreated water routed directly to Existing Soak Pit.', 'danger');
    updateDashboardUI();
});

document.getElementById('btnBypassOff').addEventListener('click', () => {
    if (!sim.bypassActive) return;
    sim.bypassActive = false;
    sim.autoValveState = 'STANDBY';
    pushAlert('Emergency Bypass deactivated. Main treatment path restored.', 'success');
    updateDashboardUI();
});

function setTapState(open) {
    if (open && sim.cleanLevel <= 1) {
        pushAlert('Clean Water Tank (Box 2) is empty — cannot dispense from tap.', 'warn');
        sim.tapOpen = false;
        return;
    }
    sim.tapOpen = open;
    pushAlert(open ? 'Outlet tap OPENED: Dispensing simulated filtered water into collection container.' : 'Outlet tap CLOSED.', open ? 'info' : 'info');
    updateDashboardUI();
}

document.getElementById('btnTapOpen').addEventListener('click', () => setTapState(true));
document.getElementById('btnTapClose').addEventListener('click', () => setTapState(false));

// Camera Toolbar
function moveCamera(pos, target) {
    camera.position.set(...pos);
    controls.target.set(...target);
    controls.update();
}
document.getElementById('resetCamBtn').addEventListener('click', () => moveCamera([0.2, 8.2, 14.8], [0.2, 1.25, 0.25]));
document.getElementById('isoViewBtn').addEventListener('click', () => moveCamera([8.5, 7.2, 11.5], [0.2, 1.2, 0.2]));
document.getElementById('topViewBtn').addEventListener('click', () => moveCamera([0.2, 15.5, 0.6], [0.2, 0.5, 0.4]));
document.getElementById('frontViewBtn').addEventListener('click', () => moveCamera([0.2, 2.8, 14.8], [0.2, 1.3, 0]));

let labelsVisible = true;
document.getElementById('toggleLabelsBtn').addEventListener('click', (e) => {
    labelsVisible = !labelsVisible;
    labelObjects.forEach((lbl) => { lbl.visible = labelsVisible; });
    e.target.textContent = `Labels: ${labelsVisible ? 'ON' : 'OFF'}`;
    e.target.classList.toggle('active', labelsVisible);
});

// Raycasting Component Inspector + Direct 3D Tap Click
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let activeInspector = null;

function openInspector(info) {
    activeInspector = info;
    document.getElementById('inspTag').textContent = info.tag;
    document.getElementById('inspTitle').textContent = info.title;
    document.getElementById('inspDesc').textContent = info.desc;
    renderInspectorSpecs();
    document.getElementById('inspectorCard').classList.remove('hidden');
}

function renderInspectorSpecs() {
    if (!activeInspector) return;
    const containerEl = document.getElementById('inspSpecs');
    containerEl.innerHTML = '';
    activeInspector.specsFn().forEach((row) => {
        const div = document.createElement('div');
        div.className = 'insp-spec-row';
        div.innerHTML = `<span>${row.k}</span><strong>${row.v}</strong>`;
        containerEl.appendChild(div);
    });
}

document.getElementById('closeInspectorBtn').addEventListener('click', () => {
    activeInspector = null;
    document.getElementById('inspectorCard').classList.add('hidden');
});

renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(interactables, false);
    if (hits.length > 0) {
        const hitObj = hits[0].object;
        // Direct tap click toggle
        if (hitObj === tapStem || hitObj === tapSpout || hitObj === tapHandle) {
            setTapState(!sim.tapOpen);
            return;
        }
        const root = hitObj.userData.componentRoot;
        if (root && root.userData.componentInfo) {
            openInspector(root.userData.componentInfo);
        }
    }
});

// ============================================================================
// 8. DASHBOARD & PROCESS FLOW UI SYNC
// ============================================================================
const MAIN_STAGES = [
    'dirty_tank', 'inlet_pipe', 't_joint', 'filtration_chamber',
    'pre_uv', 'auto_valve', 'uv_chamber',
    'post_uv', 'clean_tank', 'outlet_tap'
];

function updateDashboardUI() {
    document.getElementById('valPreTurbidity').innerHTML = `${sim.preTurbidity.toFixed(1)} <small>NTU</small>`;
    document.getElementById('valPostFiltTurbidity').innerHTML = sim.running || sim.cleanLevel > 12
        ? `${sim.postFiltTurbidity.toFixed(1)} <small>NTU</small>` : `-- <small>NTU</small>`;
    document.getElementById('valPostUvTurbidity').innerHTML = sim.uvActive || sim.cleanLevel > 12
        ? `${sim.postUvTurbidity.toFixed(1)} <small>NTU</small>` : `-- <small>NTU</small>`;
    document.getElementById('valPh').innerHTML = `${sim.ph.toFixed(2)} <small>pH</small>`;
    document.getElementById('valTds').innerHTML = `${sim.tds.toFixed(0)} <small>ppm</small>`;
    document.getElementById('valFlowRate').innerHTML = `${sim.flowRate.toFixed(2)} <small>L/min</small>`;

    document.getElementById('valInputLevel').innerHTML = `${sim.inputLevel.toFixed(0)} <small>%</small>`;
    document.getElementById('barInputLevel').style.width = `${sim.inputLevel}%`;

    document.getElementById('valCleanLevel').innerHTML = `${sim.cleanLevel.toFixed(0)} <small>%</small>`;
    document.getElementById('barCleanLevel').style.width = `${sim.cleanLevel}%`;
    document.getElementById('valHoldingLevel').textContent = (sim.wasteRemoval && sim.drainValveOpen) || sim.bypassActive ? 'ACTIVE' : 'IDLE';

    // Status pills
    const flowPill = document.getElementById('flowStatusPill');
    const hdrFlow = document.getElementById('hdrFlowStatus');
    flowPill.className = 'status-pill';
    if (sim.bypassActive && sim.running) {
        hdrFlow.textContent = 'BYPASSING';
        flowPill.classList.add('danger');
    } else if (sim.running && !sim.paused) {
        hdrFlow.textContent = 'TREATING';
        flowPill.classList.add('active');
    } else if (sim.paused) {
        hdrFlow.textContent = 'PAUSED';
        flowPill.classList.add('warn');
    } else {
        hdrFlow.textContent = 'IDLE';
    }

    const valvePill = document.getElementById('valveStatusPill');
    const hdrValve = document.getElementById('hdrValveStatus');
    document.getElementById('valValvePos').textContent = sim.autoValveState;
    hdrValve.textContent = sim.autoValveState;
    valvePill.className = 'status-pill';
    if (sim.autoValveState === 'UV ROUTE') valvePill.classList.add('ok');
    else if (sim.autoValveState === 'DIVERTED' || sim.autoValveState === 'BYPASSED') valvePill.classList.add('danger');

    const uvPill = document.getElementById('uvStatusPill');
    const hdrUv = document.getElementById('hdrUvStatus');
    hdrUv.textContent = sim.uvActive ? 'ON (INTERLOCK SAFE)' : 'OFF (INTERLOCKED)';
    document.getElementById('valUvStatus').textContent = sim.uvActive ? 'ON (Shielded Enclosure)' : 'OFF (Interlock Safe)';
    uvPill.className = 'status-pill';
    if (sim.uvActive) uvPill.classList.add('active');

    document.getElementById('stageCounter').textContent = `STAGE: ${sim.activeStage.toUpperCase()}`;

    // Highlight Bottom Flow Nodes
    const activeIdx = MAIN_STAGES.indexOf(sim.activeStage);
    document.querySelectorAll('.flow-node').forEach((node) => {
        const st = node.dataset.stage;
        node.classList.remove('active', 'done', 'bypass-active');

        if (sim.bypassActive || sim.autoValveState === 'DIVERTED' || (sim.wasteRemoval && sim.drainValveOpen)) {
            if (['t_joint_ref', 'bypass_valve', 'soak_pit'].includes(st)) {
                if (sim.running || sim.bypassActive || (sim.wasteRemoval && sim.drainValveOpen)) node.classList.add('bypass-active');
            }
        }
        if (sim.tapOpen && st === 'outlet_tap') {
            node.classList.add('active');
        }

        const idx = MAIN_STAGES.indexOf(st);
        if (idx !== -1 && activeIdx !== -1 && !sim.bypassActive) {
            if (idx < activeIdx) node.classList.add('done');
            else if (idx === activeIdx) node.classList.add('active');
        }
    });

    // Waste Removal Panel Sync
    document.getElementById('btnWasteToggle').textContent = `Waste Removal: ${sim.wasteRemoval ? 'ON' : 'OFF'}`;
    document.getElementById('btnDrainValveToggle').textContent = `Drain Valve: ${sim.drainValveOpen ? 'OPEN' : 'CLOSED'}`;
    document.getElementById('btnMaintToggle').textContent = `Maintenance Mode: ${sim.maintenanceMode ? 'ON' : 'OFF'}`;
    document.getElementById('valWasteLevel').textContent = `${sim.wasteLevel.toFixed(0)} %`;
    document.getElementById('barWasteLevel').style.width = `${sim.wasteLevel}%`;

    const wasteTag = document.getElementById('wasteStatusTag');
    const wasteStatusEl = document.getElementById('valWasteStatus');
    wasteTag.className = 'waste-status-tag';
    if (sim.wasteLevel >= 95) {
        wasteTag.textContent = 'TANK FULL';
        wasteTag.classList.add('full');
        wasteStatusEl.textContent = 'MAX LEVEL REACHED';
    } else if (sim.maintenanceMode) {
        wasteTag.textContent = 'MAINT';
        wasteTag.classList.add('active');
        wasteStatusEl.textContent = 'MESH & BACKWASH';
    } else if (sim.wasteRemoval && sim.drainValveOpen) {
        wasteTag.textContent = 'DRAINING';
        wasteTag.classList.add('active');
        wasteStatusEl.textContent = 'COLLECTING WASTE';
    } else if (sim.wasteRemoval && !sim.drainValveOpen) {
        wasteTag.textContent = 'VALVE SHUT';
        wasteStatusEl.textContent = 'OPEN DRAIN VALVE';
    } else {
        wasteTag.textContent = 'IDLE';
        wasteStatusEl.textContent = 'STANDBY';
    }

    if (activeInspector) renderInspectorSpecs();
}

// ============================================================================
// 9. ANIMATION & SIMULATION LOOP
// ============================================================================
let lastTime = performance.now();
let chartTimer = 0;

function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // 1. Update tank water visual heights
    const cleanH = Math.max(0.05, (sim.cleanLevel / 100) * (box2H - 0.3));
    cleanWaterMesh.scale.y = cleanH;
    cleanWaterMesh.position.y = cleanH / 2 + 0.04;

    if (sim.beakerLevel > 0.5) {
        beakerWater.visible = true;
        const bH = (sim.beakerLevel / 100) * 0.52;
        beakerWater.scale.y = bH;
        beakerWater.position.y = bH / 2 + 0.04;
    } else {
        beakerWater.visible = false;
    }

    // Sludge & particle accumulation in bottom waste collection section
    sludgeSump.scale.y = 0.12 + (sim.sludgeLevel / 100) * 0.88;
    sludgeSump.position.y = 0.16 + (sludgeSump.scale.y * 0.42) / 2;
    wasteParticles.visible = sim.sludgeLevel > 1;

    // 2. Tap dispensing animation
    tapHandle.rotation.y = sim.tapOpen ? Math.PI / 2 : 0;
    tapStream.visible = sim.tapOpen && sim.cleanLevel > 1;
    if (sim.tapOpen) {
        if (sim.cleanLevel > 1) {
            sim.cleanLevel = Math.max(0, sim.cleanLevel - dt * 5.5);
            sim.beakerLevel = Math.min(100, sim.beakerLevel + dt * 14);
        } else {
            setTapState(false);
        }
    }

    // 3. Treatment & Bypass Simulation Logic
    const isPumping = sim.running && !sim.paused && sim.inputLevel > 0.5;
    let routeToUv = false;
    let routeDivert = false;

    if (isPumping) {
        sim.inputLevel = Math.max(0, sim.inputLevel - dt * 3.2);
        sim.flowRate = 2.4 + Math.sin(now * 0.004) * 0.12;
        sim.ph = 6.85 + Math.sin(now * 0.0018) * 0.08;
        sim.tds = 485 + Math.sin(now * 0.0012) * 10;

        if (sim.bypassActive) {
            sim.activeStage = 'bypass';
            sim.holdingLevel = Math.min(100, sim.holdingLevel + dt * 4.5);
            sim.uvActive = false;
            sim.autoValveState = 'BYPASSED';
            document.getElementById('activeOpText').innerHTML =
                '<strong class="text-danger">EMERGENCY BYPASS ACTIVE:</strong> Untreated water is flowing through the T-joint 3-way valve directly to the Existing Soak Pit.';
        } else {
            // Stage-by-stage progression
            sim.stageTimer += dt;
            const cycle = sim.stageTimer % 10;
            if (cycle < 1.5) sim.activeStage = 'inlet_pipe';
            else if (cycle < 5.0) sim.activeStage = 'filtration_chamber';
            else if (cycle < 6.8) sim.activeStage = 'pre_uv';
            else if (cycle < 8.4) sim.activeStage = 'uv_chamber';
            else sim.activeStage = 'clean_tank';

            // Bottom waste collection & top mesh debris retention
            sim.sludgeLevel = Math.min(100, sim.sludgeLevel + dt * 2.1);
            const visibleDebris = Math.floor((sim.sludgeLevel / 100) * trappedDebris.length);
            trappedDebris.forEach((d, idx) => { d.visible = idx < visibleDebris; });

            // Gentle settling animation for dirt/sludge particles in bottom waste section
            const wArr = wasteGeo.attributes.position.array;
            for (let i = 0; i < wasteParticleCount; i++) {
                wArr[i * 3 + 1] -= dt * 0.12;
                if (wArr[i * 3 + 1] < 0.19) wArr[i * 3 + 1] = 0.65;
            }
            wasteGeo.attributes.position.needsUpdate = true;

            // Downward water flow animation through Mesh -> Activated Carbon -> Coarse Sand -> Gravel
            const downArr = downGeo.attributes.position.array;
            for (let i = 0; i < downParticleCount; i++) {
                const y = downArr[i * 3 + 1];
                const step = y > 2.5 ? 0.58 : (y > 1.93 ? 0.34 : (y > 1.33 ? 0.40 : 0.48));
                downArr[i * 3 + 1] -= dt * step;
                if (downArr[i * 3 + 1] < 0.76) downArr[i * 3 + 1] = 3.12;
            }
            downGeo.attributes.position.needsUpdate = true;

            // Turbidity reduction across stages
            sim.postFiltTurbidity = Math.max(8.5, 16.5 - Math.sin(now * 0.001) * 2.5);
            sim.postUvTurbidity = Math.max(6.0, sim.postFiltTurbidity - 2.8);

            // ESP32 Configurable Threshold Decision
            const th = getThresholds();
            const ok = sim.postFiltTurbidity <= th.maxTurb &&
                       sim.ph >= th.minPh && sim.ph <= th.maxPh &&
                       sim.tds <= th.maxTds;

            if (ok) {
                routeToUv = true;
                sim.uvActive = true;
                sim.autoValveState = 'UV ROUTE';
                sim.cleanLevel = Math.min(100, sim.cleanLevel + dt * 3.4);
                document.getElementById('activeOpText').innerHTML =
                    '<strong>TREATMENT ACTIVE:</strong> Water flows downward through Mesh Filter &rarr; Activated Carbon &rarr; Coarse Sand &rarr; Gravel. ESP32 verified thresholds &rarr; Enclosed UV-C ON &rarr; Filling Clean Water Tank (Box 2).';
            } else {
                routeDivert = true;
                sim.uvActive = false;
                sim.autoValveState = 'DIVERTED';
                sim.holdingLevel = Math.min(100, sim.holdingLevel + dt * 3.4);
                document.getElementById('activeOpText').innerHTML =
                    '<strong class="text-warn">AUTO-VALVE DIVERSION:</strong> Pre-UV sensor reading exceeded configured ESP32 threshold. Water diverted directly to Existing Soak Pit.';
            }
        }

        if (sim.inputLevel <= 0.5) {
            sim.running = false;
            sim.uvActive = false;
            sim.flowRate = 0;
            sim.activeStage = 'idle';
            pushAlert('Input Tank (Box 1) depleted. Treatment cycle completed.', 'success');
        }
    } else {
        sim.flowRate = 0;
        sim.uvActive = false;
        if (!sim.bypassActive) sim.autoValveState = 'STANDBY';
    }

    // 4. Visual Valve, UV Glow, ESP32 LEDs & Waste Removal Animations
    bvPointer.rotation.y = sim.bypassActive ? Math.PI / 2 : 0;
    uvGlowMat.color.setHex(sim.uvActive ? 0x38bdf8 : 0x1e3a8a);
    espTxLed.visible = isPumping ? Math.floor(now / 180) % 2 === 0 : true;

    // Drain valve rotation & removable mesh filter + bottom cleanout access cap in Maintenance Mode
    const drainAngle = sim.drainValveOpen ? Math.PI / 2 : 0;
    wasteDrainValveHandle.rotation.y = drainAngle;

    const targetMeshY = sim.maintenanceMode ? 0.95 : 0;
    meshCartridgeGroup.position.y += (targetMeshY - meshCartridgeGroup.position.y) * Math.min(1, dt * 5);
    filtCap.position.y = 3.46 + meshCartridgeGroup.position.y;

    const targetCleanoutZ = sim.maintenanceMode ? filtRadius + 0.52 : filtRadius + 0.13;
    cleanoutCapGroup.position.z += (targetCleanoutZ - cleanoutCapGroup.position.z) * Math.min(1, dt * 5);
    cleanoutCapGroup.rotation.z = sim.maintenanceMode ? Math.PI / 4 : 0;

    // Sync Bottom Waste metric with chamber bottom waste level
    sim.wasteLevel = sim.sludgeLevel;

    // Collected waste flows from bottom waste collection section -> direct PVC waste pipe -> Existing Soak Pit
    const wasteToSoakActive = sim.drainValveOpen && (sim.wasteRemoval || sim.sludgeLevel > 2);
    if (wasteToSoakActive && sim.sludgeLevel > 0) {
        sim.sludgeLevel = Math.max(0, sim.sludgeLevel - dt * 5.2);
    }

    // Residual diverted liquid flows to Existing Soak Pit
    const residualToSoakActive = (sim.wasteRemoval && sim.drainValveOpen && sim.holdingLevel > 2) ||
        (sim.holdingLevel > 15 && sim.drainValveOpen);
    if (residualToSoakActive) {
        sim.holdingLevel = Math.max(0, sim.holdingLevel - dt * 3.8);
    }

    // 5. Flow Particle Streams
    updateStream(streams.inlet, isPumping, 1.3, dt);
    updateStream(streams.mainToAq, isPumping && !sim.bypassActive, 1.3, dt);
    updateStream(streams.bypass, isPumping && sim.bypassActive, 1.2, dt);
    updateStream(streams.preUv, isPumping && !sim.bypassActive, 1.1, dt);
    updateStream(streams.toUv, isPumping && routeToUv, 1.3, dt);
    updateStream(streams.divert, isPumping && routeDivert, 0.85, dt);
    updateStream(streams.postUv, isPumping && routeToUv, 1.2, dt);
    updateStream(streams.residualToSoak, residualToSoakActive, 0.95, dt);
    updateStream(streams.wasteToSoak, wasteToSoakActive, 0.85, dt);

    // Household greywater flow (continuous gentle flow, faster when treatment is pumping)
    const houseFlowSpeed = isPumping ? 1.15 : 0.45;
    updateStream(streams.houseBath, true, houseFlowSpeed, dt);
    updateStream(streams.houseLaundry, true, houseFlowSpeed, dt);
    updateStream(streams.houseKitchen, true, houseFlowSpeed, dt);
    updateStream(streams.houseWashbasin, true, houseFlowSpeed, dt);
    updateStream(streams.houseCommon, true, houseFlowSpeed, dt);
    updateStream(streams.chamberToAq, true, houseFlowSpeed, dt);

    // 6. Periodic UI & Chart updates (~2 Hz)
    chartTimer += dt;
    if (chartTimer >= 0.5) {
        chartTimer = 0;
        updateDashboardUI();

        turbidityChart.data.datasets[0].data.push(sim.preTurbidity);
        turbidityChart.data.datasets[0].data.shift();
        turbidityChart.data.datasets[1].data.push(isPumping && !sim.bypassActive ? sim.postFiltTurbidity : null);
        turbidityChart.data.datasets[1].data.shift();
        turbidityChart.data.datasets[2].data.push(sim.uvActive ? sim.postUvTurbidity : null);
        turbidityChart.data.datasets[2].data.shift();
        turbidityChart.update('none');

        qualityChart.data.datasets[0].data.push(sim.ph);
        qualityChart.data.datasets[0].data.shift();
        qualityChart.data.datasets[1].data.push(sim.tds / 100);
        qualityChart.data.datasets[1].data.shift();
        qualityChart.data.datasets[2].data.push(sim.flowRate);
        qualityChart.data.datasets[2].data.shift();
        qualityChart.update('none');
    }

    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    labelRenderer.setSize(container.clientWidth, container.clientHeight);
});

updateDashboardUI();
requestAnimationFrame(animate);
