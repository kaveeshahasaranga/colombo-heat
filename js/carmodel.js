// =====================================================
// CAR MODEL - car eke hadaya
//
// Body eka hadanne "loft" kramayata: car eka issaraha idan passata
// kapapu kali (sections) wage hithanna. Eka eka thana palala, yata, uda dunnama
// ewa athara mrudu surface ekak hadenawa.
// =====================================================

const CAR_BACK = -2.28;
const CAR_LENGTH = 4.56;

//            z      palala  yata   uda
const BODY = [
  [-2.28, 0.80, 0.42, 0.82], [-2.16, 0.90, 0.32, 0.93], [-1.75, 0.96, 0.25, 0.96], [-1.35, 0.99, 0.23, 0.96],
  [-0.7, 0.95, 0.20, 0.91], [0.2, 0.93, 0.20, 0.88], [0.9, 0.94, 0.20, 0.85], [1.35, 0.965, 0.22, 0.81],
  [1.75, 0.93, 0.23, 0.72], [2.08, 0.84, 0.25, 0.61], [2.28, 0.68, 0.30, 0.50],
];
//            z     yata palala  uda palala  uda
const CABIN = [
  [-1.85, 0.78, 0.60, 0.93], [-1.35, 0.79, 0.61, 1.10], [-0.85, 0.80, 0.62, 1.25], [-0.4, 0.80, 0.63, 1.30],
  [0.05, 0.79, 0.62, 1.29], [0.45, 0.78, 0.61, 1.15], [0.85, 0.76, 0.60, 0.95], [1.02, 0.75, 0.58, 0.84],
];

// Garage eke cars wala hada. Issaraha saha passa ekai (light, bumper galapenna),
// wahala, bonnet eka, spoiler eka wenas.
const CAR_SHAPES = {
  gt: { body: BODY, cabin: CABIN, base: 0.78, roof: [-0.95, 0.16], pillar: -0.62, mirror: [0.62, 0.96], wing: [1.24, -2.08], stripes: "double" },
  hatch: {
    body: [
      [-2.28, 0.82, 0.42, 0.86], [-2.16, 0.90, 0.32, 0.97], [-1.75, 0.96, 0.25, 0.99], [-1.35, 0.99, 0.23, 0.99],
      [-0.7, 0.95, 0.20, 0.96], [0.2, 0.93, 0.20, 0.94], [0.9, 0.94, 0.20, 0.92], [1.35, 0.965, 0.22, 0.86],
      [1.75, 0.93, 0.23, 0.76], [2.08, 0.84, 0.25, 0.62], [2.28, 0.68, 0.30, 0.50],
    ],
    cabin: [
      [-2.12, 0.78, 0.60, 0.98], [-1.9, 0.80, 0.63, 1.22], [-1.5, 0.81, 0.66, 1.42], [-0.8, 0.82, 0.67, 1.49],
      [-0.1, 0.81, 0.66, 1.47], [0.4, 0.80, 0.64, 1.30], [0.9, 0.78, 0.62, 1.04], [1.12, 0.76, 0.60, 0.92],
    ],
    base: 0.84, roof: [-1.6, 0.05], pillar: -0.5, mirror: [0.72, 1.03], wing: [1.5, -1.92], stripes: "side",
  },
  muscle: {
    body: [
      [-2.28, 0.84, 0.42, 0.84], [-2.16, 0.93, 0.32, 0.94], [-1.75, 0.98, 0.25, 0.97], [-1.35, 1.0, 0.23, 0.97],
      [-0.7, 0.95, 0.20, 0.92], [0.2, 0.94, 0.20, 0.92], [0.9, 0.95, 0.20, 0.92], [1.35, 0.98, 0.22, 0.89],
      [1.75, 0.96, 0.23, 0.82], [2.08, 0.90, 0.25, 0.68], [2.28, 0.78, 0.30, 0.52],
    ],
    cabin: [
      [-2.0, 0.76, 0.58, 0.94], [-1.6, 0.78, 0.60, 1.10], [-1.2, 0.79, 0.62, 1.24], [-0.8, 0.79, 0.63, 1.29],
      [-0.35, 0.78, 0.62, 1.27], [0.05, 0.77, 0.61, 1.12], [0.4, 0.75, 0.60, 0.96], [0.58, 0.74, 0.58, 0.87],
    ],
    base: 0.8, roof: [-1.25, -0.25], pillar: -0.95, mirror: [0.24, 0.98], wing: null, scoop: true, stripes: "double",
  },
  super: {
    body: [
      [-2.28, 0.86, 0.42, 0.82], [-2.16, 0.95, 0.32, 0.92], [-1.75, 1.0, 0.25, 0.95], [-1.35, 1.02, 0.22, 0.93],
      [-0.7, 0.94, 0.18, 0.84], [0.2, 0.92, 0.18, 0.78], [0.9, 0.95, 0.18, 0.77], [1.35, 0.99, 0.20, 0.78],
      [1.75, 0.95, 0.21, 0.68], [2.08, 0.86, 0.23, 0.57], [2.28, 0.70, 0.28, 0.48],
    ],
    cabin: [
      [-2.0, 0.62, 0.40, 0.92], [-1.5, 0.68, 0.46, 1.0], [-0.95, 0.76, 0.54, 1.11], [-0.4, 0.79, 0.59, 1.16],
      [0.1, 0.79, 0.60, 1.15], [0.55, 0.78, 0.58, 1.02], [1.05, 0.75, 0.56, 0.85], [1.35, 0.72, 0.54, 0.75],
    ],
    base: 0.7, roof: [-0.9, 0.15], pillar: -0.75, mirror: [0.8, 0.9], wing: [1.3, -2.08], intakes: true, stripes: "none",
  },
  // Blacklist #1 ge car eka: palal, mitiya, loku wing ekak
  king: {
    body: [
      [-2.28, 0.90, 0.40, 0.84], [-2.16, 0.99, 0.30, 0.95], [-1.75, 1.04, 0.23, 0.99], [-1.35, 1.05, 0.20, 0.97],
      [-0.7, 0.93, 0.17, 0.85], [0.2, 0.91, 0.17, 0.80], [0.9, 0.96, 0.17, 0.81], [1.35, 1.03, 0.19, 0.84],
      [1.75, 0.99, 0.20, 0.72], [2.08, 0.91, 0.21, 0.57], [2.28, 0.78, 0.25, 0.45],
    ],
    cabin: [
      [-1.75, 0.58, 0.36, 0.96], [-1.4, 0.66, 0.44, 1.05], [-0.95, 0.75, 0.53, 1.14], [-0.45, 0.78, 0.58, 1.18],
      [0.0, 0.78, 0.59, 1.15], [0.4, 0.76, 0.57, 1.02], [0.8, 0.73, 0.54, 0.87], [1.02, 0.70, 0.52, 0.79],
    ],
    base: 0.72, roof: [-0.95, 0.05], pillar: -0.8, mirror: [0.6, 0.92], wing: [1.46, -2.12], intakes: true, scoop: true, stripes: "none",
  },
};

// Table eke thena dekak athara mrudu agayak (Catmull-Rom)
function sampleTable(table, z) {
  let i = 0;
  while (i < table.length - 2 && z > table[i + 1][0]) i++;
  const p = [table[Math.max(0, i - 1)], table[i], table[i + 1], table[Math.min(table.length - 1, i + 2)]];
  const t = clamp((z - p[1][0]) / (p[2][0] - p[1][0]), 0, 1);
  return p[1].slice(1).map((_, k) => {
    const [a, b, c, d] = p.map((row) => row[k + 1]);
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  });
}

function range(from, to, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
}

// profile(z) => [[x, y], ...]. Section okkoma ekathu karala surface ekak
function loft(profile, zs, capEnds) {
  const rows = zs.map((z) => profile(z));
  const n = rows[0].length;
  const positions = [];
  const uvs = [];
  const indices = [];
  rows.forEach((row, j) => row.forEach(([x, y], i) => {
    positions.push(x, y, zs[j]);
    uvs.push((zs[j] - CAR_BACK) / CAR_LENGTH, i / (n - 1));
  }));
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      indices.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  }
  if (capEnds) {
    for (const [j, flip] of [[0, true], [zs.length - 1, false]]) {
      const start = positions.length / 3;
      const midY = rows[j].reduce((sum, [, y]) => sum + y, 0) / n;
      positions.push(0, midY, zs[j]);
      uvs.push(j ? 1 : 0, 0);
      rows[j].forEach(([x, y]) => { positions.push(x, y, zs[j]); uvs.push(j ? 1 : 0, 0); });
      for (let i = 0; i < n - 1; i++) {
        const [a, b] = [start + 1 + i, start + 2 + i];
        indices.push(start, ...(flip ? [b, a] : [a, b]));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function bodyProfile(z, table = BODY) {
  const [w, low, top] = sampleTable(table, z);
  const h = top - low;
  const half = [
    [0, low], [w * 0.8, low], [w * 0.94, low + h * 0.1], [w, low + h * 0.34], [w * 0.995, low + h * 0.6],
    [w * 0.965, low + h * 0.82], [w * 0.87, low + h * 0.97], [w * 0.5, top + 0.02], [0, top + 0.03],
  ];
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}

function cabinHalf(z, table = CABIN, base = 0.78) {
  const [w, tw, top] = sampleTable(table, z);
  const h = Math.max(0.02, top - base);
  return [[w, base], [w * 0.985, base + h * 0.35], [tw + (w - tw) * 0.3, base + h * 0.76], [tw * 0.96, base + h * 0.94], [tw * 0.55, top], [0, top + 0.015]];
}

function mirrorHalf(half) {
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}

// ---------- Boss cars wala rata ----------
// along(z) = car eke diga, around(u) = wate: 0.1 yata paththa, 0.5 uda mada. Paththa dekama ekama widihata andinawa.
const LIVERY_ART = {
  wasp(g, along, around) {                        // Bambara: kalu iri
    g.fillStyle = "#15161a";
    for (const flip of [false, true]) {
      const y = (u) => around(flip ? 1 - u : u);
      for (let z = -2.6; z < 2.6; z += 0.62) {
        g.beginPath();
        g.moveTo(along(z), y(0.1));
        g.lineTo(along(z + 0.45), y(0.5));
        g.lineTo(along(z + 0.71), y(0.5));
        g.lineTo(along(z + 0.26), y(0.1));
        g.fill();
      }
    }
  },
  flames(g, along, around) {                      // Issaraha idan passata gini
    const tips = [-0.9, 0.35, -0.55, 0.55, -0.2];
    for (const [colour, back] of [["#ff8a1c", 0], ["#ffd84a", 0.62]]) {
      g.fillStyle = colour;
      for (const flip of [false, true]) {
        const y = (u) => around(flip ? 1 - u : u);
        const wide = 0.4 / tips.length;
        tips.forEach((tip, k) => {
          const u = 0.1 + k * wide;
          const inset = back ? wide * 0.22 : 0;
          const root = 1.35 + back * 0.7;
          g.beginPath();
          g.moveTo(along(2.4), y(u + inset));
          g.lineTo(along(root), y(u + inset));
          g.quadraticCurveTo(along(tip + back + 0.7), y(u + inset), along(tip + back), y(u + wide * 0.8));
          g.quadraticCurveTo(along(tip + back + 0.8), y(u + wide - inset), along(root), y(u + wide - inset));
          g.lineTo(along(2.4), y(u + wide - inset));
          g.fill();
        });
      }
    }
  },
  waves(g, along, around) {                       // Muhudu rella
    for (const [colour, height, swing, start] of [["#0c3f9c", 0.31, 0.03, 0.4], ["#38d6ec", 0.25, 0.026, 1.6], ["#f1f7f8", 0.19, 0.02, 0]]) {
      g.fillStyle = colour;
      for (const flip of [false, true]) {
        const y = (u) => around(flip ? 1 - u : u);
        g.beginPath();
        g.moveTo(along(-2.4), y(0.05));
        for (let z = -2.4; z <= 2.4; z += 0.04) g.lineTo(along(z), y(height + Math.sin(z * 4.2 + start) * swing + z * 0.018));
        g.lineTo(along(2.4), y(0.05));
        g.fill();
      }
    }
  },
  scales(g, along, around) {                      // Naga: pothu, kaha iri
    const step = 64;
    g.lineWidth = 7;
    for (let row = 0; row * step * 0.5 < 1024; row++) {
      for (let x = (row % 2) * step * 0.5; x < 2048 + step; x += step) {
        g.beginPath();
        g.arc(x, row * step * 0.5, step * 0.5, Math.PI * 0.5, Math.PI * 1.5);
        g.fillStyle = (row + Math.round(x / step)) % 3 ? "rgba(4,38,18,0.35)" : "rgba(150,235,90,0.28)";
        g.fill();
        g.strokeStyle = "rgba(2,24,11,0.75)";
        g.stroke();
      }
    }
    g.fillStyle = "#e6d23a";
    for (const [a, b] of [[0.34, 0.352], [0.648, 0.66]]) g.fillRect(0, around(b), 2048, around(a) - around(b));
  },
  gold(g, along, around) {                        // Raja: kalu + ran
    g.fillStyle = "#d9a53a";
    for (const flip of [false, true]) {
      const y = (u) => around(flip ? 1 - u : u);
      g.beginPath();
      g.moveTo(along(-2.4), y(0.13));
      g.lineTo(along(-2.4), y(0.33));
      g.lineTo(along(-1.2), y(0.24));
      g.lineTo(along(2.4), y(0.15));
      g.lineTo(along(2.4), y(0.13));
      g.fill();
      for (const [a, b] of [[0.455, 0.462], [0.47, 0.49]]) g.fillRect(0, Math.min(y(a), y(b)), 2048, Math.abs(y(a) - y(b)));
    }
  },
};

// ---------- Paint picture eka: iri, dora, POLICE akuru ----------
// Picture eke diga paththa = car eke diga, usa paththa = car eka wate
function liveryTexture(colour, isPolice, stripes, look) {
  const W = 2048;
  const H = 1024;
  const along = (z) => ((z - CAR_BACK) / CAR_LENGTH) * W;
  const around = (u) => (1 - u) * H;
  return paint(W, H, (g) => {
    g.fillStyle = colour;
    g.fillRect(0, 0, W, H);
    const band = (z0, z1, u0, u1, fill) => {
      g.fillStyle = fill;
      for (const [a, b] of [[u0, u1], [1 - u1, 1 - u0]]) g.fillRect(along(z0), around(b), along(z1) - along(z0), around(a) - around(b));
    };
    if (isPolice) {
      band(-2.28, 2.28, 0.175, 0.255, "#123a8c");
      band(-2.28, 2.28, 0.255, 0.263, "#e8b21e");
      band(1.1, 2.28, 0.42, 0.5, "#123a8c");
    } else if (look) {
      LIVERY_ART[look.art](g, along, around);
      band(-2.28, 2.28, 0.1, 0.13, "#16181c");
    } else {
      if (stripes === "double") band(-2.28, 2.28, 0.452, 0.485, "#16181c");
      if (stripes === "side") band(-1.9, 1.9, 0.2, 0.235, "#f2f2ee");
      band(-2.28, 2.28, 0.1, 0.17, "#16181c");
      if (stripes !== "none") band(-1.1, 1.0, 0.176, 0.182, "#16181c");
    }
    // Doren, bonnet eke gaps
    g.strokeStyle = "rgba(0,0,0,0.75)";
    g.lineWidth = 4;
    for (const flip of [false, true]) {
      const y = (u) => around(flip ? 1 - u : u);
      g.beginPath();
      g.moveTo(along(0.72), y(0.375));
      g.lineTo(along(0.76), y(0.2));
      g.lineTo(along(0.62), y(0.14));
      g.lineTo(along(-0.6), y(0.14));
      g.lineTo(along(-0.72), y(0.25));
      g.lineTo(along(-0.66), y(0.375));
      g.stroke();
      g.beginPath();
      g.moveTo(along(1.02), y(0.4));
      g.lineTo(along(2.1), y(0.41));
      g.stroke();
      g.fillStyle = isPolice ? "#222" : "rgba(0,0,0,0.6)";
      g.fillRect(along(-0.52), y(0.325) - 5, 78, 10);
      // Passe roda langa hulan yana hila
      g.fillStyle = "#0c0d0f";
      if (!isPolice) g.fillRect(along(-0.98), Math.min(y(0.24), y(0.31)), 74, Math.abs(y(0.24) - y(0.31)));
    }
    if (look) {                                   // Dora deke blacklist ankaya
      for (const [u, sx, sy] of [[0.255, -1, 1], [0.745, 1, -1]]) {
        g.save();
        g.translate(along(0.02), around(u));
        g.scale(sx, sy);
        g.fillStyle = "#f4f2ec";
        g.beginPath();
        g.ellipse(0, 0, 92, 74, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#101114";
        g.font = "bold 118px Arial";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(look.number, 0, 8);
        g.restore();
      }
    }
    if (isPolice) {
      g.fillStyle = "#fff";
      g.font = "bold 74px Arial";
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const [u, sx, sy] of [[0.215, -1, 1], [0.785, 1, -1]]) {
        g.save();
        g.translate(along(0.02), around(u));
        g.scale(sx, sy);
        g.fillText("POLICE", 0, 4);
        g.restore();
      }
    }
  });
}

// ---------- Geometry godak ekama material ekakata ekathu karanawa ----------
class Kit {
  constructor() { this.parts = new Map(); }

  add(material, geometry, x = 0, y = 0, z = 0, turnX = 0) {
    if (turnX) geometry.rotateX(turnX);
    geometry.translate(x, y, z);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(geometry.index ? geometry.toNonIndexed() : geometry);
  }

  merge(material) {
    const list = this.parts.get(material);
    const merged = new THREE.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const total = list.reduce((sum, geometry) => sum + geometry.attributes[name].array.length, 0);
      const all = new Float32Array(total);
      let at = 0;
      for (const geometry of list) { all.set(geometry.attributes[name].array, at); at += geometry.attributes[name].array.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(all, size));
    }
    return merged;
  }

  build(group) {
    for (const material of this.parts.keys()) {
      const mesh = new THREE.Mesh(this.merge(material), material);
      mesh.castShadow = !material.transparent;
      mesh.receiveShadow = !material.isMeshBasicMaterial;
      group.add(mesh);
    }
  }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
let carParts = null;

// Hama car ekakatama podu material
function sharedParts() {
  if (carParts) return carParts;
  const glass = new THREE.MeshPhysicalMaterial({ color: "#0a0f15", roughness: 0.05, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.5, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.55, side: THREE.DoubleSide });
  const chrome = new THREE.MeshStandardMaterial({ color: "#cfd4da", roughness: 0.2, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#131315", roughness: 0.9 });
  const disc = new THREE.MeshStandardMaterial({ color: "#6d7176", roughness: 0.35, metalness: 0.9 });
  const headlight = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.4, 4.2) });

  const wheel = new THREE.Group();
  const kit = new Kit();
  const tyreShape = [[0.25, -0.13], [0.335, -0.14], [0.365, -0.1], [0.37, 0], [0.365, 0.1], [0.335, 0.14], [0.25, 0.13]].map(([r, y]) => new THREE.Vector2(r, y));
  kit.add(rubber, new THREE.LatheGeometry(tyreShape, 28).rotateZ(Math.PI / 2));
  kit.add(chrome, new THREE.TorusGeometry(0.255, 0.018, 8, 28).rotateY(Math.PI / 2), 0.115);
  kit.add(chrome, new THREE.TorusGeometry(0.255, 0.018, 8, 28).rotateY(Math.PI / 2), -0.115);
  kit.add(disc, new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20).rotateZ(Math.PI / 2));
  kit.add(black, new THREE.CylinderGeometry(0.25, 0.25, 0.02, 20).rotateZ(Math.PI / 2));
  for (const side of [-0.105, 0.105]) {
    for (let k = 0; k < 5; k++) {
      kit.add(chrome, box(0.03, 0.235, 0.055).translate(0, 0.135, 0).rotateX((k / 5) * Math.PI * 2), side);
    }
    kit.add(chrome, new THREE.CylinderGeometry(0.045, 0.045, 0.035, 12).rotateZ(Math.PI / 2), side);
  }
  kit.build(wheel);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 5.9).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: softDot("rgba(0,0,0,0.85)"), transparent: true, depthWrite: false }),
  );
  shadow.position.y = 0.035;
  // Boss cars yata neon eliya
  const glow = { shape: new THREE.PlaneGeometry(4.6, 7).rotateX(-Math.PI / 2), map: softDot("rgba(255,255,255,1)") };
  carParts = { glass, black, chrome, headlight, wheel, shadow, glow };
  return carParts;
}

// look (boss cars witharai) = { art: rata, number: dore ankaya, glow: yata eliye paata }
function makeCarModel(colour, isPolice, shapeName = "gt", look = null) {
  const shape = CAR_SHAPES[shapeName];
  const cabinAt = (z) => cabinHalf(z, shape.cabin, shape.base);
  const cabinStart = shape.cabin[0][0];
  const cabinEnd = shape.cabin.at(-1)[0];
  const { glass, black, chrome, headlight, wheel, shadow, glow } = sharedParts();
  const group = new THREE.Group();
  const body = new THREE.Group();               // Harawaddi elawena kotasa
  group.add(body, shadow.clone());
  if (look) {
    const neon = new THREE.Mesh(glow.shape, new THREE.MeshBasicMaterial({
      map: glow.map, color: new THREE.Color(look.glow).multiplyScalar(1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    neon.position.y = 0.045;
    group.add(neon);
  }

  const finish = { roughness: 0.32, metalness: isPolice ? 0.05 : 0.45, clearcoat: 1, clearcoatRoughness: 0.04 };
  const skin = new THREE.MeshPhysicalMaterial({ map: liveryTexture(colour, isPolice, shape.stripes, look), ...finish });
  const paintwork = new THREE.MeshPhysicalMaterial({ color: colour, side: THREE.DoubleSide, ...finish });
  const tailLight = new THREE.MeshStandardMaterial({ color: "#3a0505", emissive: "#ff1212", emissiveIntensity: 1.6 });
  const kit = new Kit();

  // Body, weeduru, wahala, weeduru raamu
  kit.add(skin, loft((z) => bodyProfile(z, shape.body), range(-2.28, 2.28, 44), true));
  kit.add(glass, loft((z) => mirrorHalf(cabinAt(z)), range(cabinStart, cabinEnd, 28)));
  const lift = ([x, y]) => [x * 1.012, y + 0.012];
  kit.add(paintwork, loft((z) => mirrorHalf(cabinAt(z).slice(3)).map(lift), range(...shape.roof, 10)));
  for (const side of [1, -1]) {
    const rail = (z) => {
      const points = cabinAt(z).slice(2, 4).map(lift).map(([x, y]) => [x * side, y]);
      return side > 0 ? points : points.reverse();
    };
    kit.add(paintwork, loft(rail, range(cabinStart + 0.05, cabinEnd - 0.04, 26)));
    // Dora dekak athara kanuwa
    kit.add(black, box(0.03, 0.4, 0.07), side * 0.755, shape.base + 0.24, shape.pillar, 0.12);

    // Roda uda gaeti + kalu hila
    for (const z of [1.35, -1.35]) {
      kit.add(black, new THREE.CylinderGeometry(0.445, 0.445, 0.12, 28).rotateZ(Math.PI / 2), side * 0.93, 0.39, z);
      kit.add(paintwork, new THREE.TorusGeometry(0.455, 0.04, 8, 24, Math.PI).rotateY(Math.PI / 2), side * 0.965, 0.38, z);
    }
    // Paththa kanna, side skirt, issaraha light, exhaust
    kit.add(paintwork, new THREE.SphereGeometry(0.1, 12, 8).scale(1.15, 0.7, 0.8), side * 0.96, shape.mirror[1] + 0.01, shape.mirror[0]);
    kit.add(black, box(0.14, 0.03, 0.05), side * 0.86, shape.mirror[1] - 0.02, shape.mirror[0]);
    kit.add(black, box(0.09, 0.09, 1.75), side * 0.93, 0.21, 0);
    kit.add(black, box(0.44, 0.13, 0.3), side * 0.5, 0.555, 2.1, 0.28);
    kit.add(headlight, box(0.34, 0.035, 0.05), side * 0.5, 0.58, 2.255, 0.28);
    kit.add(headlight, new THREE.SphereGeometry(0.045, 10, 8), side * 0.42, 0.535, 2.25);
    kit.add(headlight, new THREE.SphereGeometry(0.045, 10, 8), side * 0.57, 0.535, 2.22);
    kit.add(chrome, new THREE.CylinderGeometry(0.065, 0.065, 0.2, 14, 1, true).rotateX(Math.PI / 2), side * 0.45, 0.36, -2.3);
    kit.add(tailLight, box(0.5, 0.075, 0.05), side * 0.48, 0.74, -2.27);
  }

  // Issaraha saha passe kalu kotas
  kit.add(tailLight, box(0.5, 0.025, 0.05), 0, 0.74, -2.27);
  kit.add(black, box(1.05, 0.13, 0.1), 0, 0.37, 2.26);
  kit.add(black, box(1.62, 0.035, 0.42), 0, 0.225, 2.14);
  kit.add(black, box(1.4, 0.16, 0.12), 0, 0.42, -2.26);
  for (const x of [-0.24, 0, 0.24]) kit.add(black, box(0.03, 0.14, 0.34), x, 0.29, -2.2);
  kit.add(new THREE.MeshStandardMaterial({ color: isPolice ? "#f4f4f4" : "#f2c414", roughness: 0.6 }), box(0.5, 0.12, 0.02), 0, 0.58, -2.29);

  const model = { group, body, wheels: [], tailLight, siren: null, flames: null };

  if (isPolice) {
    const red = new THREE.MeshBasicMaterial();
    const blue = new THREE.MeshBasicMaterial();
    kit.add(black, box(1.12, 0.05, 0.26), 0, 1.34, -0.35);
    kit.add(red, box(0.5, 0.1, 0.22), 0.29, 1.41, -0.35);
    kit.add(blue, box(0.5, 0.1, 0.22), -0.29, 1.41, -0.35);
    kit.add(black, box(0.9, 0.05, 0.06), 0, 0.5, 2.36);     // Push bar
    kit.add(black, box(0.9, 0.05, 0.06), 0, 0.34, 2.38);
    for (const x of [-0.4, 0.4]) kit.add(black, box(0.05, 0.32, 0.06), x, 0.42, 2.38);
    model.siren = { red, blue };
  } else {
    if (shape.wing) {                                                // Spoiler
      const [wingY, wingZ] = shape.wing;
      const onRoof = shapeName === "hatch";
      kit.add(black, box(onRoof ? 1.36 : 1.66, 0.035, onRoof ? 0.42 : 0.34), 0, wingY, wingZ, -0.08);
      for (const side of [-1, 1]) {
        if (!onRoof) kit.add(black, box(0.035, wingY - 0.92, 0.18), side * 0.55, (wingY + 0.92) / 2, wingZ + 0.06);
        kit.add(black, box(0.03, 0.17, 0.38), side * (onRoof ? 0.68 : 0.83), wingY - 0.02, wingZ);
      }
    } else {
      kit.add(black, box(1.5, 0.05, 0.16), 0, 0.97, -2.16, 0.2);
    }
    if (shape.scoop) {
      kit.add(black, box(0.5, 0.13, 0.62), 0, 0.99, 1.0, 0.04);
      kit.add(chrome, box(0.42, 0.06, 0.02), 0, 1.0, 1.32);
    }
    for (const side of [-1, 1]) {
      if (shape.body === BODY) kit.add(black, box(0.2, 0.012, 0.4), side * 0.38, 0.868, 1.12, 0.12);
      if (shape.intakes) kit.add(black, box(0.06, 0.26, 0.5), side * 0.94, 0.62, -0.72);
    }
    model.flames = new THREE.Group();
    for (const [size, colourOf, opacity] of [[1, new THREE.Color(0.5, 1.6, 7), 0.5], [0.55, new THREE.Color(5, 7, 9), 0.9]]) {
      const fire = new THREE.MeshBasicMaterial({ color: colourOf, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
      for (const side of [-0.45, 0.45]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13 * size, 1.5 * size, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.75 * size), fire);
        cone.position.set(side, 0.36, -2.36);
        model.flames.add(cone);
      }
    }
    model.flames.visible = false;
    body.add(model.flames);
  }
  kit.build(body);

  for (const [x, z] of [[0.88, 1.35], [-0.88, 1.35], [0.88, -1.35], [-0.88, -1.35]]) {
    const holder = new THREE.Group();
    const spin = wheel.clone();
    holder.add(spin);
    holder.position.set(x, 0.37, z);
    group.add(holder);
    model.wheels.push({ holder, spin, front: z > 0 });
  }
  return model;
}
