// =====================================================
// CITY - buildings, gas, wella, muhuda, landmarks. Para saha islands thiyenne islands.js eke.
// =====================================================

const CENTRE = Math.floor(BLOCKS / 2);          // Nelum Kuluna thiyena block eka
const SEA_LEVEL = -2.4;

// A idan B ta kelin penawada? (Mada building ekak nathnam true)
function canSee(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  for (const s of bigSolids) {
    let from = 0;
    let to = 1;
    for (const [start, delta, min, max] of [[ax, dx, s.minX, s.maxX], [az, dz, s.minZ, s.maxZ]]) {
      if (Math.abs(delta) < 1e-6) {
        if (start < min || start > max) { from = 2; break; }
      } else {
        const t1 = (min - start) / delta;
        const t2 = (max - start) / delta;
        from = Math.max(from, Math.min(t1, t2));
        to = Math.min(to, Math.max(t1, t2));
      }
    }
    if (from < to) return false;
  }
  return true;
}

// ---------- Kotu godak eka mesh ekakata ekathu karanawa (wegawath wenna) ----------
class BoxBatch {
  constructor() { this.positions = []; this.normals = []; this.uvs = []; this.indices = []; }

  quad(corners, normal, uvs) {
    const start = this.positions.length / 3;
    for (let i = 0; i < 4; i++) {
      this.positions.push(...corners[i]);
      this.normals.push(...normal);
      this.uvs.push(...uvs[i]);
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  // tileW x tileH meters walata texture eka eka parak
  // shift: bittiyen bittiyata picture eka tikak ehata karanawa (ekama wage penenne nathi wenna)
  box(x0, x1, y0, y1, z0, z1, tileW, tileH, shift = 0) {
    let turn = shift;
    const side = (width) => {
      const s = (turn++ * 3 % 8) / 8 * (shift ? 1 : 0);
      const u = Math.max(1, Math.round((width / tileW) * 8)) / 8;
      const v = Math.max(1, Math.round(((y1 - y0) / tileH) * 8)) / 8;
      return [[s, 0], [s + u, 0], [s + u, v], [s, v]];
    };
    const flat = [[0.002, 0.998], [0.002, 0.998], [0.002, 0.998], [0.002, 0.998]];
    this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], side(z1 - z0));
    this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], side(z1 - z0));
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], side(x1 - x0));
    this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], side(x1 - x0));
    this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], flat);
    if (y0 > 0.5) this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], flat);
  }

  // Anthimata dapu kotuwe uda paththata picture eka kihipa parak wetenna danawa
  stretchTop(times) {
    this.uvs.splice(-8, 8, 0, 0, times, 0, times, times, 0, times);
  }

  mesh(material) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

// Ekama hadaye dewal godak (gas, iri, light kanu) lesiyen andinna
function instances(geometry, material, spots, shadow) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const helper = new THREE.Object3D();
  spots.forEach(({ x, y = 0, z, turn = 0, size = 1 }, i) => {
    helper.position.set(x, y, z);
    helper.rotation.set(0, turn, 0);
    helper.scale.setScalar(size);
    helper.updateMatrix();
    mesh.setMatrixAt(i, helper.matrix);
  });
  mesh.castShadow = Boolean(shadow);
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- Nelum Kuluna ----------
function buildTower(scene, x, z) {
  const tower = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({ color: "#8fae9a", roughness: 0.7 });
  const petal = new THREE.MeshStandardMaterial({ color: "#c23b8f", emissive: "#c9258f", emissiveIntensity: 1.3, roughness: 0.4, side: THREE.DoubleSide });
  const part = (geometry, material, y) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = true;
    tower.add(mesh);
  };
  part(new THREE.CylinderGeometry(13, 16, 6, 24), concrete, 3);
  part(new THREE.CylinderGeometry(3, 5.5, 100, 20), concrete, 50);
  const profile = [[3, 0], [9, 5], [14, 13], [15, 20], [12, 27], [7, 32], [2, 35]].map(([r, y]) => new THREE.Vector2(r, y));
  part(new THREE.LatheGeometry(profile, 16), petal, 92);
  part(new THREE.CylinderGeometry(0.4, 1.4, 34, 8), concrete, 142);
  tower.position.set(x, 0, z);
  scene.add(tower);
  addSolid(x - 14, x + 14, z - 14, z + 14, true);
}

// ---------- Port City: karakena rode eka ----------
function buildWheel(scene, x, z) {
  const steel = new THREE.MeshStandardMaterial({ color: "#d8dde4", roughness: 0.4, metalness: 0.5 });
  const legs = new Kit();
  for (const side of [-1, 1]) {
    for (const lean of [-1, 1]) legs.add(steel, new THREE.CylinderGeometry(0.4, 0.6, 29, 8).rotateZ(lean * 0.34).translate(-lean * 4.8, 13.6, 0), 0, 0, side * 3.4);
  }
  legs.add(steel, new THREE.CylinderGeometry(0.9, 0.9, 8.4, 14).rotateX(Math.PI / 2), 0, 27, 0);
  const stand = new THREE.Group();
  legs.build(stand);
  stand.position.set(x, 0, z);

  const wheel = new THREE.Group();
  const kit = new Kit();
  const lights = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 3.4, 5) });
  for (const side of [-1.6, 1.6]) {
    kit.add(steel, new THREE.TorusGeometry(22, 0.28, 8, 60), 0, 0, side);
    kit.add(lights, new THREE.TorusGeometry(20.6, 0.13, 6, 60), 0, 0, side);
    for (let k = 0; k < 8; k++) kit.add(steel, new THREE.CylinderGeometry(0.12, 0.12, 44, 6).rotateZ((k / 8) * Math.PI), 0, 0, side);
  }
  const cabins = ["#ff4f6a", "#ffc23d", "#49d6ff", "#7dff8f"].map((colour) => new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 1.1, roughness: 0.4 }));
  for (let k = 0; k < 16; k++) {
    const angle = (k / 16) * Math.PI * 2;
    kit.add(cabins[k % 4], new THREE.SphereGeometry(1.5, 12, 8), Math.cos(angle) * 22, Math.sin(angle) * 22, 0);
  }
  kit.build(wheel);
  wheel.position.set(x, 27, z);
  scene.add(stand, wheel);
  addSolid(x - 11, x + 11, z - 5, z + 5, false);
  return wheel;
}

// ---------- Galle Fort: pradeepagaraya (lighthouse) ----------
function buildLighthouse(scene, x, z) {
  const kit = new Kit();
  const white = new THREE.MeshStandardMaterial({ color: "#f1ede2", roughness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: "#b8322a", roughness: 0.6 });
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 3.4) });
  const radius = (y) => 4 - y * 0.055;
  for (let k = 0; k < 6; k++) {
    kit.add(k % 2 ? red : white, new THREE.CylinderGeometry(radius(k * 5 + 5), radius(k * 5), 5, 24), 0, k * 5 + 2.5, 0);
  }
  kit.add(red, new THREE.CylinderGeometry(3.6, 3.2, 0.6, 24), 0, 30.3, 0);
  kit.add(lamp, new THREE.CylinderGeometry(1.5, 1.5, 3, 16), 0, 32, 0);
  kit.add(red, new THREE.ConeGeometry(2.6, 2.6, 20), 0, 34.8, 0);
  const group = new THREE.Group();
  kit.build(group);
  group.position.set(x, 0, z);
  scene.add(group);
  addSolid(x - 4, x + 4, z - 4, z + 4, false);
}

// ---------- Sigiriya gala ----------
function buildRock(scene, x, z) {
  const noise = makeNoise(makeRandom(477), 32);
  const outline = [[25, 0], [24, 8], [21.5, 20], [20, 34], [20.5, 48], [19, 57], [15, 60], [8, 61], [0, 61]].map(([r, y]) => new THREE.Vector2(r, y));
  const shape = new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(44), 72);
  const spot = shape.attributes.position;
  const colours = [];
  const [stone, dark, green, tint] = ["#d0956a", "#6b4a38", "#6a9245", "#000"].map((colour) => new THREE.Color(colour));
  for (let n = 0; n < spot.count; n++) {
    const [px, y, pz] = [spot.getX(n), spot.getY(n), spot.getZ(n)];
    const angle = Math.atan2(pz, px);
    // Lathe eke patan ganna thana saha iwara wena thana ekama wenna, kona eka rawumak widihata gannawa
    const [cx, cz] = [Math.cos(angle) * 3 + 16, Math.sin(angle) * 3 + 16];
    const bump = noise(cx * 1.6 + y * 0.02, cz * 1.6 + y * 0.09, 4);
    const grow = 0.8 + bump * 0.42;
    spot.setXYZ(n, px * grow * 1.12, y + (y > 55 ? bump * 4 - 2 : 0), pz * grow * 0.92);
    const streak = clamp01((noise(cx * 5, cz * 5, 3) - 0.42) * 4);
    tint.copy(stone).lerp(dark, streak * 0.75);
    if (y > 57) tint.lerp(green, 0.9);
    colours.push(tint.r, tint.g, tint.b);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  const rock = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  rock.castShadow = rock.receiveShadow = true;
  rock.position.set(x, 0, z);
  scene.add(rock);
  addSolid(x - 25, x + 25, z - 23, z + 23, true);
}
const LANDMARKS = { tower: buildTower, wheel: buildWheel, lighthouse: buildLighthouse, rock: buildRock };

// ---------- Bima: para thattuwa, wella, muhuda ----------
// Kotu (rects) okkoma ekama mesh ekakata. Texture eka world eke thana anuwa.
function flatRects(rects, material, y, metres) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (const { x0, x1, z0, z1 } of rects) {
    const start = positions.length / 3;
    for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) {
      positions.push(x, y, z);
      uvs.push(x / metres, -z / metres);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(rects.flatMap(() => [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Island eka wate wella: 16m kelin, eeta passe muhudata bahinawa
function buildShore({ rect, shore }) {
  const ring = (out, y) => [[rect.x0 - out, y, rect.z0 - out], [rect.x1 + out, y, rect.z0 - out], [rect.x1 + out, y, rect.z1 + out], [rect.x0 - out, y, rect.z1 + out]];
  const rings = [ring(0, -0.06), ring(16, -0.06), ring(34, SEA_LEVEL - 1.4)];
  const positions = [];
  for (let k = 0; k < 2; k++) {
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4;
      const [a, b, c, d] = [rings[k][side], rings[k][next], rings[k + 1][next], rings[k + 1][side]];
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: shore, roughness: 1, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- Bridge ekak: kanu, kambi, eliya ----------
function buildBridge({ rect, alongX, light }, looks) {
  const group = new THREE.Group();               // Pare idan uda
  const under = new THREE.Group();               // Pare idan yata (mirror eke pennanne na)
  const from = alongX ? rect.x0 : rect.z0;
  const length = (alongX ? rect.x1 : rect.z1) - from;
  const middle = alongX ? (rect.z0 + rect.z1) / 2 : (rect.x0 + rect.x1) / 2;
  const tall = 28 + length * 0.05;
  const top = new Kit();
  const low = new Kit();
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(light).multiplyScalar(4) });
  // Bridge eke dige Z kiyala hithala hadanawa, eeta passe karakawanawa
  for (const side of [-1, 1]) {
    top.add(looks.concrete, box(1.2, 0.45, length), side * (SHORE + 0.6), 0.22, length / 2);
    top.add(looks.steel, box(0.12, 0.12, length), side * (SHORE + 0.35), 1.1, length / 2);
    top.add(looks.steel, box(0.09, 0.09, length), side * (SHORE + 0.35), 0.75, length / 2);
    for (let z = 2; z < length; z += 6) top.add(looks.steel, box(0.12, 0.8, 0.12), side * (SHORE + 0.35), 0.7, z);
  }
  low.add(looks.concrete, box(SHORE * 2 + 2.4, 1.5, length), 0, -0.78, length / 2);

  const towers = [length * 0.22, length * 0.78];
  const legX = SHORE + 2.2;
  for (const at of towers) {
    for (const side of [-1, 1]) {
      top.add(looks.paint, box(1.7, tall, 2.4), side * legX, tall / 2, at);
      top.add(glow, box(0.16, tall - 3, 0.16), side * (legX - 0.95), tall / 2 + 1, at + 1.25);
      top.add(glow, box(0.16, tall - 3, 0.16), side * (legX - 0.95), tall / 2 + 1, at - 1.25);
      low.add(looks.concrete, box(3.4, 9, 5), side * legX, -5.2, at);
    }
    for (const y of [15, tall - 1.5]) top.add(looks.paint, box(legX * 2 + 1.6, 2, 1.8), 0, y, at);
  }
  for (let z = 14; z < length; z += 32) for (const x of [-7, 7]) low.add(looks.concrete, new THREE.CylinderGeometry(1.2, 1.4, 8, 12), x, -5.4, z);

  // Loku kambiya: goda idan kanuwata, kanuwen kanuwata ellenawa
  const hang = (z) => {
    const mid = (towers[0] + towers[1]) / 2;
    const half = mid - towers[0];
    if (Math.abs(z - mid) <= half) return 5 + (tall - 6) * ((z - mid) / half) ** 2;
    const t = z < mid ? z / towers[0] : (length - z) / (length - towers[1]);
    return 1 + (tall - 2) * t ** 1.35;
  };
  const bulbs = [];
  for (const side of [-1, 1]) {
    const line = Array.from({ length: 61 }, (_, k) => new THREE.Vector3(side * (legX - 0.2), hang((k / 60) * length), (k / 60) * length));
    top.add(looks.steel, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 90, 0.24, 6));
    for (let z = 8; z < length - 4; z += 8) {
      const y = hang(z);
      if (y > 2.4) top.add(looks.steel, new THREE.CylinderGeometry(0.06, 0.06, y, 5), side * (legX - 0.2), y / 2, z);
      bulbs.push({ x: side * (legX - 0.2), y: y + 0.35, z });
    }
  }
  top.build(group);
  low.build(under);
  group.add(instances(new THREE.SphereGeometry(0.24, 8, 6), glow, bulbs));
  for (const part of [group, under]) {
    if (alongX) { part.rotation.y = Math.PI / 2; part.position.set(from, 0, middle); } else part.position.set(middle, 0, from);
  }
  return { group, under };
}

// ---------- Okkoma ekathu karala city eka hadanawa ----------
// Mulin hama island ekatama podu material, eeta passe island eka gane
function cityMaterials(random) {
  const leaf = new THREE.MeshStandardMaterial({ color: "#3f7d38", roughness: 1, flatShading: true });
  const frond = leaf.clone();
  frond.side = THREE.DoubleSide;
  const plain = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  return {
    facades: FACADES.map((style) => facadeMaterial(style, random)),
    shops: shopMaterial(random),
    neons: [["HOTEL", "#ff3d5a"], ["KOTTU", "#ffb020"], ["CINEMA", "#35d0ff"], ["24 HRS", "#5cff8a"]].map(([word, colour]) => neonMaterial(word, colour)),
    walls: plain("#9b958a", 0.95),
    awning: new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide, roughness: 0.9,
      map: paint(64, 16, (g) => {
        g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, 64, 16);
        g.fillStyle = "#a8322a"; g.fillRect(32, 0, 32, 16);
      }),
    }),
    tank: plain("#1c1e21", 0.6),
    beacon: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 0.5, 0.3) }),
    paving: new THREE.MeshStandardMaterial({
      roughness: 0.85,
      map: paint(256, 256, (g) => {              // Paving gal
        for (let i = 0; i < 16; i++) {
          const v = 138 + random() * 26;
          g.fillStyle = `rgb(${v + 8},${v},${v - 10})`;
          g.fillRect((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64);
        }
        g.fillStyle = "rgba(50,44,38,0.6)";
        for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 2, 256); g.fillRect(0, i * 64, 256, 2); }
      }),
    }),
    grass: plain("#4f7a3d", 1),
    white: plain("#e8e4d8"),
    trunk: plain("#6b4a30", 1),
    leaves: ["#4f8a3c", "#3f7533", "#477f38", "#386a30"].map((colour) => { const one = leaf.clone(); one.color.set(colour); return one; }),
    frond,
    metal: plain("#3a3f45", 0.6),
    bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.4, 1.9) }),
    pool: new THREE.MeshBasicMaterial({
      map: softDot("rgba(255,170,85,0.85)"), color: new THREE.Color(0.5, 0.5, 0.5), transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }),
    barrier: new THREE.MeshStandardMaterial({
      roughness: 0.8,
      map: paint(128, 32, (g) => {
        g.fillStyle = "#e9e5db"; g.fillRect(0, 0, 128, 32);
        g.fillStyle = "#c0392b"; g.fillRect(0, 0, 64, 32);
      }),
    }),
    bridge: { concrete: plain("#8d9095", 0.85), steel: plain("#aeb6bf", 0.45, { metalness: 0.5 }), paint: plain("#c9ced6", 0.5) },
  };
}

function cityShapes() {
  const bumps = makeNoise(makeRandom(9), 16);
  const crown = [[0, 5.4, 0, 2.2], [1.4, 4.6, 0.5, 1.6], [-1.2, 4.7, 0.9, 1.7], [0.1, 4.5, -1.5, 1.6]].map(([x, y, z, r]) => {
    const blob = new THREE.IcosahedronGeometry(r, 2);
    const spot = blob.attributes.position;
    for (let n = 0; n < spot.count; n++) {
      const grow = 0.78 + 0.5 * bumps(spot.getX(n) * 1.7 + 20, spot.getY(n) * 1.7 + spot.getZ(n) * 1.3 + 20, 2);
      spot.setXYZ(n, spot.getX(n) * grow, spot.getY(n) * grow * 0.85, spot.getZ(n) * grow);
    }
    blob.computeVertexNormals();
    return blob.translate(x, y, z);
  });
  // Pol aththa 7ma ekama geometry ekakata
  const fronds = new Kit();
  const one = {};
  for (let k = 0; k < 7; k++) {
    const frond = new THREE.PlaneGeometry(0.9, 4.4, 1, 3).rotateX(-Math.PI / 2).translate(0, 0, 2.2);
    const p = frond.attributes.position;
    for (let n = 0; n < p.count; n++) p.setY(n, -0.085 * p.getZ(n) ** 2);
    fronds.add(one, frond.rotateY((k / 7) * Math.PI * 2).translate(0, 9, 0));
  }
  const palmTop = fronds.merge(one);
  palmTop.computeVertexNormals();
  return {
    crown, palmTop,
    neon: new THREE.BoxGeometry(1.15, 6, 0.25),      // Box eke patu paththa (X) para dige: akuru thiyenne loku pathi dekei
    tank: new THREE.CylinderGeometry(1, 1.1, 2, 14).translate(0, 1, 0),
    beacon: new THREE.SphereGeometry(0.35, 8, 6),
    dash: new THREE.PlaneGeometry(0.3, 4).rotateX(-Math.PI / 2),
    stripe: new THREE.PlaneGeometry(1, 3.4).rotateX(-Math.PI / 2),
    trunk: new THREE.CylinderGeometry(0.25, 0.4, 3.4, 7).translate(0, 1.7, 0),
    palmTrunk: new THREE.CylinderGeometry(0.16, 0.34, 9, 6).translate(0, 4.5, 0),
    pole: new THREE.CylinderGeometry(0.09, 0.14, 7, 6).translate(0, 3.5, 0),
    arm: new THREE.BoxGeometry(2.4, 0.12, 0.12).translate(1.2, 7, 0),
    bulb: new THREE.BoxGeometry(0.9, 0.1, 0.3).translate(2.2, 6.9, 0),
    pool: new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2).translate(3, 0.17, 0),   // Light kanuwa yata bimata wetena eliya
  };
}

function addLamps(group, lamps, looks, shapes) {
  group.add(
    instances(shapes.pole, looks.metal, lamps, true), instances(shapes.arm, looks.metal, lamps),
    instances(shapes.bulb, looks.bulb, lamps), instances(shapes.pool, looks.pool, lamps),
  );
}

function buildCity(scene) {
  const random = makeRandom(1948);
  const looks = cityMaterials(random);
  const shapes = cityShapes();
  const under = new THREE.Group();
  const parts = [];                              // Dura islands hangawanna: { group, rect }
  let wheel = null;

  const metres = 652;                            // Pare texture eka loku wena gana
  const road = flatRects([...ISLANDS, ...BRIDGES].map((one) => one.rect), roadMaterial(random, metres), 0, metres);
  scene.add(road, under);

  const waves = makeNoise(random, 8);
  const seaMaterial = new THREE.MeshStandardMaterial({
    color: "#1d5570", roughness: 0.16, metalness: 0.1,
    normalMap: normalFromHeight(paintPixels(256, 256, (u, v) => {
      const n = waves(u * 8, v * 8, 4) * 255;
      return [n, n, n];
    }), 256, 5),
  });
  const sea = flatRects([{ x0: -2600, x1: 2600, z0: -2400, z1: 2900 }], seaMaterial, SEA_LEVEL, 24);
  under.add(sea);

  for (const island of ISLANDS) {
    const group = new THREE.Group();
    const spinning = buildIsland(group, island, looks, shapes, random);
    wheel = spinning || wheel;
    under.add(buildShore(island));
    scene.add(group);
    parts.push({ group, rect: island.rect });
  }
  for (const bridge of BRIDGES) {
    const { group, under: below } = buildBridge(bridge, looks.bridge);
    const { rect, alongX } = bridge;
    const lamps = [];
    const length = alongX ? rect.x1 - rect.x0 : rect.z1 - rect.z0;
    for (let k = 0, along = 16; along < length - 8; along += 30, k++) {
      const side = k % 2 ? 1 : -1;
      const edge = side * (SHORE + 0.5);
      lamps.push(alongX
        ? { x: rect.x0 + along, z: (rect.z0 + rect.z1) / 2 + edge, turn: side * (Math.PI / 2) }
        : { x: (rect.x0 + rect.x1) / 2 + edge, z: rect.z0 + along, turn: side > 0 ? Math.PI : 0 });
    }
    const whole = new THREE.Group();
    whole.add(group);
    addLamps(whole, lamps, looks, shapes);
    under.add(below);
    scene.add(whole);
    parts.push({ group: whole, rect });
  }
  addRoadLines(scene, looks, shapes);
  return { road, sea, under, parts, wheel };
}

// Para iri saha zebra crossings. Bridges wala iri handiyak nathuwa digatama yanawa.
function addRoadLines(scene, looks, shapes) {
  const dashes = [];
  const stripes = [];
  for (const { a, b, bridge } of roads) {
    const alongX = a.j === b.j;
    const [x, z] = [(roadAt(a.i) + roadAt(b.i)) / 2, (roadAt(a.j) + roadAt(b.j)) / 2];
    const put = (list, along, across) => list.push(alongX
      ? { x: x + along, y: 0.02, z: z + across, turn: Math.PI / 2 }
      : { x: x + across, y: 0.02, z: z + along });
    const reach = bridge ? 40 : 24;
    for (let d = -reach; d <= reach; d += 8) put(dashes, d, 0);
    if (bridge) continue;
    for (const end of [-31, 31]) for (let across = -9; across <= 9; across += 2) put(stripes, end, across);
  }
  scene.add(instances(shapes.dash, looks.white, dashes), instances(shapes.stripe, looks.white, stripes));
}

// Eka island ekak: buildings, parks, gas, light kanu, wella wate bittiya
function buildIsland(scene, island, looks, shapes, random) {
  const block = SPACING - ROAD_WIDTH;           // Sidewalk ekath ekka
  const middleX = (island.rect.x0 + island.rect.x1) / 2;
  const middleZ = (island.rect.z0 + island.rect.z1) / 2;
  const wide = Math.min(island.rect.x1 - island.rect.x0, island.rect.z1 - island.rect.z0) / 2 - SHORE;
  let spinning = null;
  const styles = [...new Set(island.looks)].map((look) => ({ look, batch: new BoxBatch() }));
  const shops = new BoxBatch();
  const paving = new BoxBatch();
  const lawns = new BoxBatch();
  const trees = [];
  const lamps = [];
  const palms = [];
  const plain = new BoxBatch();                 // Wahala wate bitti
  const awnings = new BoxBatch();
  const tanks = [];
  const beacons = [];
  const neons = looks.neons.map((material) => ({ material, spots: [] }));

  for (let i = island.i[0]; i < island.i[1]; i++) {
    for (let j = island.j[0]; j < island.j[1]; j++) {
      const cx = roadAt(i) + SPACING / 2;
      const cz = roadAt(j) + SPACING / 2;
      const half = block / 2;
      paving.box(cx - half, cx + half, 0, 0.14, cz - half, cz + half, 10, 10);
      paving.stretchTop(block / 5);

      for (const side of [-1, 1]) {
        for (const along of [-20, 20]) {
          lamps.push({ x: cx + side * (half - 1), z: cz + along, turn: side > 0 ? 0 : Math.PI });
        }
      }

      const inner = half - SIDEWALK;
      const { landmark } = island;
      const special = landmark && landmark.i === i && landmark.j === j;
      if (special) spinning = LANDMARKS[landmark.kind](scene, cx, cz) || spinning;
      if (special || island.parks.includes(`${i},${j}`)) {
        lawns.box(cx - inner, cx + inner, 0.14, 0.2, cz - inner, cz + inner, 10, 10);
        if (special && landmark.kind === "rock") continue;       // Gala mulu block ekama gannawa
        for (let a = -2; a <= 2; a++) {
          for (let b = -2; b <= 2; b++) {
            if (Math.abs(a) < 2 && Math.abs(b) < 2 && (special || random() < 0.55)) continue;
            if ((a + b) % 2 !== 0) continue;
            const x = cx + a * 12.5 + (random() - 0.5) * 3;
            const z = cz + b * 12.5 + (random() - 0.5) * 3;
            trees.push({ x, z, turn: random() * 6, size: 0.85 + random() * 0.5 });
            addSolid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, false);
          }
        }
        continue;
      }

      // Block eka buildings 4kata bedanawa. City eka mada buildings usai.
      const splitX = cx - 7 + random() * 14;
      const splitZ = cz - 7 + random() * 14;
      const closeness = 1 - Math.hypot(cx - middleX, cz - middleZ) / (wide * 1.4);
      const [least, more, inMiddle] = island.floors;
      for (const [x0, x1] of [[cx - inner, splitX], [splitX, cx + inner]]) {
        for (const [z0, z1] of [[cz - inner, splitZ], [splitZ, cz + inner]]) {
          const height = 5 + 3.5 * Math.max(1, Math.round(least + random() * more + Math.max(0, closeness) * random() * inMiddle));
          const look = island.looks[Math.floor(random() * island.looks.length)];
          const style = styles.find((one) => one.look === look);
          style.batch.box(x0 + 0.3, x1 - 0.3, 5, height, z0 + 0.3, z1 - 0.3, 28, 28, 1 + Math.floor(random() * 7));

          // Wahala: wate bittiya, wathura tanki, rathu light
          for (const [a0, a1, b0, b1] of [[x0, x1, z0, z0 + 0.6], [x0, x1, z1 - 0.6, z1], [x0, x0 + 0.6, z0, z1], [x1 - 0.6, x1, z0, z1]]) {
            plain.box(a0, a1, height - 0.3, height + 1, b0, b1, 4, 4);
          }
          if (random() < 0.7) plain.box(x0 + 8, x0 + 13, height, height + 3, z0 + 8, z0 + 12, 4, 4);
          if (random() < 0.75) tanks.push({ x: x1 - 5 - random() * 5, y: height, z: z1 - 5 - random() * 5, size: 0.8 + random() * 0.5 });
          if (height > 52) beacons.push({ x: x0 + 2, y: height + 1.2, z: z0 + 2 });
        }
      }
      shops.box(cx - inner, cx + inner, 0.14, 5, cz - inner, cz + inner, 60, 4.86, 1 + Math.floor(random() * 7));

      // Kade issaraha awnings ekai neon boards ekai
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let k = 0; k < 8; k++) {
          if (random() > 0.45) continue;
          const along = -inner + 3.75 + k * 7.5;
          const [ax, az] = [cx + dx * (inner + 0.6) + Math.abs(dz) * along, cz + dz * (inner + 0.6) + Math.abs(dx) * along];
          const [hx, hz] = dx ? [0.6, 3.4] : [3.4, 0.6];
          awnings.box(ax - hx, ax + hx, 3.2, 3.36, az - hz, az + hz, 2, 0.16);
        }
        if (random() < island.neon && island.floors[0] + island.floors[1] > 4) {
          const along = (random() < 0.5 ? -1 : 1) * (8 + random() * 16);
          neons[Math.floor(random() * neons.length)].spots.push({
            x: cx + dx * (inner + 0.75) + Math.abs(dz) * along, y: 9.2,
            z: cz + dz * (inner + 0.75) + Math.abs(dx) * along, turn: dx ? 0 : Math.PI / 2,
          });
        }
      }
      addSolid(cx - inner, cx + inner, cz - inner, cz + inner, true);
    }
  }

  // Wella wate bittiya saha pol gas. Bridges patan ganna than hiss.
  const wall = new BoxBatch();
  for (const { along, at, out, from, to } of shoreWalls(island)) {
    const [a, b] = out > 0 ? [at, at + 0.6] : [at - 0.6, at];
    if (along === "z") wall.box(a, b, 0, 1.1, from, to, 6, 1.1);
    else wall.box(from, to, 0, 1.1, a, b, 6, 1.1);
    for (let d = from + 6; d < to - 4; d += 15) {
      const away = at + out * (6 + random() * 8);
      const spot = d + random() * 6;
      palms.push({ x: along === "z" ? away : spot, z: along === "z" ? spot : away, turn: random() * 6, size: 0.85 + random() * 0.4 });
    }
  }

  const add = (batch, material) => { if (batch.positions.length) scene.add(batch.mesh(material)); };
  const many = (geometry, material, spots, shadow) => { if (spots.length) scene.add(instances(geometry, material, spots, shadow)); };
  styles.forEach(({ look, batch }) => add(batch, looks.facades[look]));
  add(shops, looks.shops);
  add(plain, looks.walls);
  add(awnings, looks.awning);
  add(paving, looks.paving);
  add(lawns, looks.grass);
  add(wall, looks.barrier);
  for (const { material, spots } of neons) many(shapes.neon, material, spots, true);
  many(shapes.tank, looks.tank, tanks, true);
  many(shapes.beacon, looks.beacon, beacons);
  many(shapes.trunk, looks.trunk, trees, true);
  shapes.crown.forEach((blob, k) => many(blob, looks.leaves[k], trees, true));
  many(shapes.palmTrunk, looks.trunk, palms, true);
  many(shapes.palmTop, looks.frond, palms, true);
  addLamps(scene, lamps, looks, shapes);
  return spinning;
}
