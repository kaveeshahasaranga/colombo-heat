// =====================================================
// TRAFFIC MODELS - podi car, three-wheeler, bus wala hadaya
//
// Ekama hadaye wahana godak thiyena nisa "InstancedMesh" use karanawa:
// ethakota wahana 26k thibbath computer ekata lesi.
// =====================================================

const TRAFFIC_TYPES = {
  hatch: {
    share: 0.44, half: 1.85, offsets: [1, -1], radius: 0.95, mass: 0.9, inertia: 1, speed: [12, 15], horn: 420,
    colours: ["#e9e9e6", "#b9bec4", "#7d1f24", "#1f4f8f", "#2d2f33", "#c9b27a", "#2f6e5b"],
  },
  tuk: {
    share: 0.36, half: 1.35, offsets: [0.6, -0.6], radius: 0.74, mass: 0.45, inertia: 1.5, speed: [9, 12], horn: 640,
    colours: ["#c81e1e", "#1551b5", "#13803b", "#f0b400", "#c81e1e"],
  },
  bus: {
    share: 0.2, half: 4.75, offsets: [3.5, 1.75, 0, -1.75, -3.5], radius: 1.25, mass: 5, inertia: 0.04, speed: [9, 12], horn: 235,
    colours: ["#b8141c", "#b8141c", "#e4e6ea", "#1b4fa3"],
  },
};

//                  z     palala yata  uda
const HATCH_BODY = [
  [-1.85, 0.66, 0.36, 0.92], [-1.7, 0.74, 0.26, 1.0], [-1.15, 0.77, 0.22, 1.0], [0, 0.76, 0.2, 0.97],
  [0.8, 0.76, 0.22, 0.94], [1.2, 0.77, 0.22, 0.9], [1.65, 0.72, 0.25, 0.8], [1.85, 0.6, 0.32, 0.66],
];
const HATCH_CABIN = [
  [-1.78, 0.66, 0.58, 0.98], [-1.5, 0.68, 0.58, 1.3], [-1.0, 0.69, 0.58, 1.46], [0, 0.69, 0.58, 1.47],
  [0.4, 0.68, 0.57, 1.35], [0.85, 0.66, 0.56, 1.05], [1.02, 0.65, 0.55, 0.92],
];
const TUK_BODY = [
  [-1.3, 0.56, 0.35, 0.86], [-1.12, 0.63, 0.28, 0.94], [-0.4, 0.64, 0.26, 0.74], [0.3, 0.6, 0.26, 0.62],
  [0.75, 0.46, 0.28, 0.76], [1.1, 0.28, 0.36, 0.92], [1.28, 0.16, 0.48, 0.84],
];

function trafficMaterials() {
  const lamp = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  return {
    paint: new THREE.MeshStandardMaterial({ color: "#fff", roughness: 0.32, metalness: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: "#121315", roughness: 0.75, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: "#0c1218", roughness: 0.06, metalness: 0.4, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: "#b9bfc6", roughness: 0.3, metalness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: "#eceae2", roughness: 0.5 }),
    head: lamp(5, 4.4, 3.2),
    tail: lamp(2.6, 0.08, 0.06),
  };
}

function addWheel(kit, m, x, z, radius, width) {
  const side = Math.sign(x);
  kit.add(m.dark, new THREE.CylinderGeometry(radius, radius, width, 18).rotateZ(Math.PI / 2), x, radius, z);
  kit.add(m.chrome, new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, 0.03, 10).rotateZ(Math.PI / 2), x + (side * width) / 2, radius, z);
}

function hatchKit(m) {
  const kit = new Kit();
  kit.add(m.paint, loft((z) => bodyProfile(z, HATCH_BODY), range(-1.85, 1.85, 24), true));
  kit.add(m.glass, loft((z) => mirrorHalf(cabinHalf(z, HATCH_CABIN, 0.88)), range(-1.78, 1.02, 16)));
  kit.add(m.paint, loft((z) => mirrorHalf(cabinHalf(z, HATCH_CABIN, 0.88).slice(3)).map(([x, y]) => [x * 1.015, y + 0.014]), range(-1.45, 0.2, 8)));
  for (const side of [-1, 1]) {
    for (const z of [1.18, -1.15]) {
      kit.add(m.dark, new THREE.CylinderGeometry(0.37, 0.37, 0.1, 20).rotateZ(Math.PI / 2), side * 0.735, 0.33, z);
      addWheel(kit, m, side * 0.72, z, 0.3, 0.2);
    }
    kit.add(m.paint, box(0.05, 0.5, 0.07), side * 0.672, 1.12, -0.42);
    kit.add(m.paint, box(0.14, 0.1, 0.08), side * 0.8, 1.02, 0.62);
    kit.add(m.head, box(0.26, 0.1, 0.05), side * 0.46, 0.68, 1.8);
    kit.add(m.tail, box(0.12, 0.22, 0.05), side * 0.58, 0.8, -1.83);
  }
  kit.add(m.dark, box(1.1, 0.16, 0.08), 0, 0.42, 1.84);
  kit.add(m.dark, box(1.25, 0.14, 0.08), 0, 0.4, -1.86);
  kit.add(m.white, box(0.46, 0.11, 0.02), 0, 0.66, -1.88);
  return kit;
}

function tukKit(m) {
  const kit = new Kit();
  kit.add(m.paint, loft((z) => bodyProfile(z, TUK_BODY), range(-1.3, 1.28, 18), true));
  // Kalu wahala + passe redda
  const roof = [[0.64, 1.36], [0.62, 1.56], [0.48, 1.7], [0, 1.76]];
  kit.add(m.dark, loft((z) => mirrorHalf(roof.map(([x, y]) => [x * (z > 0.4 ? 0.94 : 1), y - Math.max(0, z - 0.3) * 0.12])), range(-1.26, 0.78, 8), true));
  kit.add(m.dark, box(1.16, 0.56, 0.05), 0, 1.16, -1.2);
  kit.add(m.dark, box(1.05, 0.42, 0.16), 0, 0.98, -0.72);        // Passe seat eka
  kit.add(m.dark, box(0.5, 0.36, 0.12), 0, 0.92, 0.12);
  kit.add(m.glass, box(0.98, 0.66, 0.03), 0, 1.28, 0.84, -0.2);
  for (const side of [-1, 1]) {
    kit.add(m.paint, box(0.05, 0.8, 0.05), side * 0.52, 1.25, 0.83, -0.2);
    kit.add(m.dark, box(0.045, 0.72, 0.045), side * 0.61, 1.1, -0.3);
    addWheel(kit, m, side * 0.58, -0.85, 0.24, 0.13);
    kit.add(m.tail, box(0.1, 0.14, 0.04), side * 0.46, 0.68, -1.31);
  }
  kit.add(m.dark, new THREE.CylinderGeometry(0.24, 0.24, 0.12, 18).rotateZ(Math.PI / 2), 0, 0.24, 1.12);
  kit.add(m.head, new THREE.SphereGeometry(0.1, 12, 8), 0, 0.82, 1.27);
  kit.add(m.white, box(0.4, 0.12, 0.02), 0, 0.5, -1.32);
  return kit;
}

function busKit(m) {
  const kit = new Kit();
  const w = 1.2;
  const r = 0.22;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, 0.42);
  shape.lineTo(w - r, 0.42).quadraticCurveTo(w, 0.42, w, 0.42 + r);
  shape.lineTo(w, 3 - r).quadraticCurveTo(w, 3, w - r, 3);
  shape.lineTo(-w + r, 3).quadraticCurveTo(-w, 3, -w, 3 - r);
  shape.lineTo(-w, 0.42 + r).quadraticCurveTo(-w, 0.42, -w + r, 0.42);
  kit.add(m.paint, new THREE.ExtrudeGeometry(shape, { depth: 9.4, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -4.7));

  const lit = (picture, glow) => new THREE.MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: "#fff", emissiveIntensity: glow, roughness: 0.3 });
  const random = makeRandom(138);
  const windows = lit(paint(1024, 128, (g) => {
    g.fillStyle = "#15181c";
    g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 9; i++) {
      const fade = g.createLinearGradient(0, 10, 0, 118);
      fade.addColorStop(0, "#ffd99a");
      fade.addColorStop(1, "#7c5428");
      g.fillStyle = fade;
      g.fillRect(12 + i * 112, 10, 100, 108);
      if (random() < 0.7) {                       // Ikmanata yana minissu
        const x = 40 + i * 112 + random() * 34;
        g.fillStyle = "#2a1d16";
        g.beginPath();
        g.arc(x, 78, 15, 0, 7);
        g.fill();
        g.fillRect(x - 24, 94, 48, 26);
      }
      g.fillStyle = "#15181c";
      g.fillRect(12 + i * 112, 44, 100, 4);
    }
  }), 0.55);
  const board = (text, ink, back) => lit(paint(512, 96, (g) => {
    g.fillStyle = back;
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = ink;
    g.font = `bold 58px ${SIGN_FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 256, 50, 490);
  }), 1.6);
  const route = board("138 කොටුව", "#ffb52e", "#14100a");
  for (const side of [-1, 1]) {
    kit.add(windows, new THREE.PlaneGeometry(8.7, 0.95).rotateY((side * Math.PI) / 2), side * 1.212, 2.12, 0);
    kit.add(m.white, box(0.02, 0.16, 9.2), side * 1.205, 1.42, 0);
    kit.add(m.white, box(0.02, 0.05, 9.2), side * 1.205, 1.2, 0);
    for (const z of [3.1, -2.7]) {
      kit.add(m.dark, new THREE.CylinderGeometry(0.6, 0.6, 0.06, 20).rotateZ(Math.PI / 2), side * 1.19, 0.52, z);
      addWheel(kit, m, side * 1.08, z, 0.48, 0.3);
    }
    kit.add(m.head, box(0.34, 0.18, 0.05), side * 0.82, 0.86, 4.71);
    kit.add(m.tail, box(0.2, 0.36, 0.05), side * 0.95, 1.0, -4.72);
    kit.add(m.dark, box(0.1, 0.42, 0.16), side * 1.38, 2.2, 4.72);
  }
  kit.add(m.glass, box(2.12, 1.05, 0.04), 0, 1.96, 4.71);
  kit.add(m.glass, box(1.9, 0.8, 0.04), 0, 2.12, -4.71);
  kit.add(route, new THREE.PlaneGeometry(1.7, 0.32), 0, 2.74, 4.72);
  kit.add(route, new THREE.PlaneGeometry(1.3, 0.24).rotateY(Math.PI), 0, 2.72, -4.72);
  kit.add(m.dark, box(2.3, 0.3, 0.14), 0, 0.5, 4.74);
  kit.add(m.dark, box(2.3, 0.3, 0.14), 0, 0.5, -4.74);
  return kit;
}

// Eka wargayaka wahana "count" ganak andinna laasthi karanawa
function trafficInstances(scene, type, count, colours) {
  const m = trafficMaterials();
  const kit = { hatch: hatchKit, tuk: tukKit, bus: busKit }[type](m);
  const shadowSize = { hatch: [2.6, 4.8], tuk: [2.1, 3.6], bus: [3.9, 11.4] }[type];
  const blob = new THREE.MeshBasicMaterial({ map: softDot("rgba(0,0,0,0.8)"), transparent: true, depthWrite: false });
  kit.add(blob, new THREE.PlaneGeometry(...shadowSize).rotateX(-Math.PI / 2), 0, 0.035, 0);

  const holder = new THREE.Group();
  kit.build(holder);
  const meshes = holder.children.map((part) => {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, count);
    mesh.castShadow = part.castShadow;
    mesh.receiveShadow = part.receiveShadow;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (part.material === m.paint) colours.forEach((colour, i) => mesh.setColorAt(i, new THREE.Color(colour)));
    return mesh;
  });
  scene.add(...meshes);
  return meshes;
}
