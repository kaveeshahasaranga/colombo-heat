// =====================================================
// CITY - para, buildings, gas, muhuda, Nelum Kuluna
// =====================================================

const CITY_HALF = (BLOCKS * SPACING) / 2;
const CITY_EDGE = CITY_HALF + ROAD_WIDTH / 2;   // Meken eliyata yanna ba
const PARKS = ["1,5", "5,1", "1,1", "5,4"];     // Gas thiyena blocks
const CENTRE = Math.floor(BLOCKS / 2);          // Nelum Kuluna thiyena block eka

// Hama block ekakama happenna puluwan dewal (kotu widihata)
const solids = Array.from({ length: BLOCKS * BLOCKS }, () => []);
const bigSolids = [];                           // Police ekata pena nokarana dewal (buildings)

// i weni para thiyena thana (0 idan BLOCKS wenakan)
function roadAt(i) {
  return -CITY_HALF + i * SPACING;
}

function blockIndex(v) {
  return Math.max(0, Math.min(BLOCKS - 1, Math.floor((v + CITY_HALF) / SPACING)));
}

function addSolid(minX, maxX, minZ, maxZ, big) {
  const solid = { minX, maxX, minZ, maxZ };
  solids[blockIndex((minX + maxX) / 2) * BLOCKS + blockIndex((minZ + maxZ) / 2)].push(solid);
  if (big) bigSolids.push(solid);
}

function solidsNear(x, z) {
  return solids[blockIndex(x) * BLOCKS + blockIndex(z)];
}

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
  mesh.frustumCulled = false;
  return mesh;
}

// ---------- Nelum Kuluna ----------
function buildTower(scene) {
  const x = roadAt(CENTRE) + SPACING / 2;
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
  tower.position.set(x, 0, x);
  scene.add(tower);
  addSolid(x - 14, x + 14, x - 14, x + 14, true);
}

// ---------- Okkoma ekathu karala city eka hadanawa ----------
function buildCity(scene) {
  const random = makeRandom(1948);
  const block = SPACING - ROAD_WIDTH;           // Sidewalk ekath ekka
  const flat = (width, depth, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };

  // Bima: para, thanakola, wella, muhuda
  const full = CITY_EDGE * 2;
  const grass = new THREE.MeshStandardMaterial({ color: "#4f7a3d", roughness: 1 });
  const road = flat(full, full, roadMaterial(random, full), 0, 0, 0);
  flat(2400, 2400, grass, 1200 - CITY_EDGE, -0.12, 0);
  flat(60, 2400, new THREE.MeshStandardMaterial({ color: "#d9bd86", roughness: 1 }), -CITY_EDGE - 28, -0.06, 0);
  const waves = makeNoise(random, 8);
  const seaMaterial = new THREE.MeshStandardMaterial({
    color: "#1d5570", roughness: 0.16, metalness: 0.1,
    normalMap: normalFromHeight(paintPixels(256, 256, (u, v) => {
      const n = waves(u * 8, v * 8, 4) * 255;
      return [n, n, n];
    }), 256, 5),
  });
  seaMaterial.normalMap.repeat.set(50, 100);
  const sea = flat(1200, 2400, seaMaterial, -CITY_EDGE - 645, -0.04, 0);

  const styles = FACADES.map((style) => ({ batch: new BoxBatch(), material: facadeMaterial(style, random) }));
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
  const neons = [["HOTEL", "#ff3d5a"], ["KOTTU", "#ffb020"], ["CINEMA", "#35d0ff"], ["24 HRS", "#5cff8a"]]
    .map(([word, colour]) => ({ material: neonMaterial(word, colour), spots: [] }));

  for (let i = 0; i < BLOCKS; i++) {
    for (let j = 0; j < BLOCKS; j++) {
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
      const isTower = i === CENTRE && j === CENTRE;
      if (isTower || PARKS.includes(`${i},${j}`)) {
        lawns.box(cx - inner, cx + inner, 0.14, 0.2, cz - inner, cz + inner, 10, 10);
        for (let a = -2; a <= 2; a++) {
          for (let b = -2; b <= 2; b++) {
            if (Math.abs(a) < 2 && Math.abs(b) < 2 && (isTower || random() < 0.55)) continue;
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
      const closeness = 1 - Math.hypot(cx, cz) / (CITY_HALF * 1.4);
      for (const [x0, x1] of [[cx - inner, splitX], [splitX, cx + inner]]) {
        for (const [z0, z1] of [[cz - inner, splitZ], [splitZ, cz + inner]]) {
          const height = 5 + 3.5 * Math.round(2 + random() * 5 + closeness * random() * 14);
          const style = styles[Math.floor(random() * styles.length)];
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
        if (random() < 0.6) {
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

  styles.forEach(({ batch, material }) => scene.add(batch.mesh(material)));
  scene.add(shops.mesh(shopMaterial(random)));
  scene.add(plain.mesh(new THREE.MeshStandardMaterial({ color: "#9b958a", roughness: 0.95 })));
  scene.add(awnings.mesh(new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide, roughness: 0.9,
    map: paint(64, 16, (g) => {
      g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, 64, 16);
      g.fillStyle = "#a8322a"; g.fillRect(32, 0, 32, 16);
    }),
  })));
  // Box eke patu paththa (X) para dige: akuru thiyenne loku pathi dekei
  for (const { material, spots } of neons) scene.add(instances(new THREE.BoxGeometry(1.15, 6, 0.25), material, spots, true));
  scene.add(instances(new THREE.CylinderGeometry(1, 1.1, 2, 14).translate(0, 1, 0), new THREE.MeshStandardMaterial({ color: "#1c1e21", roughness: 0.6 }), tanks, true));
  scene.add(instances(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 0.5, 0.3) }), beacons));
  scene.add(paving.mesh(new THREE.MeshStandardMaterial({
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
  })));
  scene.add(lawns.mesh(grass));
  buildTower(scene);

  // Para iri ekai zebra crossing ekai
  const dashes = [];
  const stripes = [];
  for (let i = 0; i <= BLOCKS; i++) {
    for (let j = 0; j < BLOCKS; j++) {
      const middle = roadAt(j) + SPACING / 2;
      for (let d = -24; d <= 24; d += 8) {
        dashes.push({ x: roadAt(i), y: 0.02, z: middle + d });
        dashes.push({ x: middle + d, y: 0.02, z: roadAt(i), turn: Math.PI / 2 });
      }
      for (const end of [-31, 31]) {
        for (let s = -9; s <= 9; s += 2) {
          stripes.push({ x: roadAt(i) + s, y: 0.02, z: middle + end });
          stripes.push({ x: middle + end, y: 0.02, z: roadAt(i) + s, turn: Math.PI / 2 });
        }
      }
    }
  }
  const white = new THREE.MeshStandardMaterial({ color: "#e8e4d8", roughness: 0.9 });
  scene.add(instances(new THREE.PlaneGeometry(0.3, 4).rotateX(-Math.PI / 2), white, dashes));
  scene.add(instances(new THREE.PlaneGeometry(1, 3.4).rotateX(-Math.PI / 2), white, stripes));

  // Gas (parks) ekai pol gas (muhuda paththe) ekai
  const trunk = new THREE.MeshStandardMaterial({ color: "#6b4a30", roughness: 1 });
  const leaf = new THREE.MeshStandardMaterial({ color: "#3f7d38", roughness: 1, flatShading: true });
  scene.add(instances(new THREE.CylinderGeometry(0.25, 0.4, 3.4, 7).translate(0, 1.7, 0), trunk, trees, true));
  for (const [x, y, z, r, colour] of [[0, 5.4, 0, 2.2, "#4f8a3c"], [1.4, 4.6, 0.5, 1.6, "#3f7533"], [-1.2, 4.7, 0.9, 1.7, "#477f38"], [0.1, 4.5, -1.5, 1.6, "#386a30"]]) {
    const blob = new THREE.IcosahedronGeometry(r, 2);
    const spot = blob.attributes.position;
    const bumps = makeNoise(makeRandom(9), 16);
    for (let n = 0; n < spot.count; n++) {
      const grow = 0.78 + 0.5 * bumps(spot.getX(n) * 1.7 + 20, spot.getY(n) * 1.7 + spot.getZ(n) * 1.3 + 20, 2);
      spot.setXYZ(n, spot.getX(n) * grow, spot.getY(n) * grow * 0.85, spot.getZ(n) * grow);
    }
    blob.computeVertexNormals();
    const shade = leaf.clone();
    shade.color.set(colour);
    scene.add(instances(blob.translate(x, y, z), shade, trees, true));
  }

  for (let z = -CITY_HALF; z <= CITY_HALF; z += 15) {
    palms.push({ x: -CITY_EDGE - 7 - random() * 8, z: z + random() * 6, turn: random() * 6, size: 0.85 + random() * 0.4 });
  }
  scene.add(instances(new THREE.CylinderGeometry(0.16, 0.34, 9, 6).translate(0, 4.5, 0), trunk, palms, true));
  for (let k = 0; k < 7; k++) {
    const frond = new THREE.PlaneGeometry(0.9, 4.4, 1, 3).rotateX(-Math.PI / 2).translate(0, 0, 2.2);
    const p = frond.attributes.position;
    for (let n = 0; n < p.count; n++) p.setY(n, -0.085 * p.getZ(n) ** 2);
    frond.rotateY((k / 7) * Math.PI * 2).translate(0, 9, 0);
    frond.computeVertexNormals();
    const frondMaterial = leaf.clone();
    frondMaterial.side = THREE.DoubleSide;
    scene.add(instances(frond, frondMaterial, palms, true));
  }

  // Para light kanu
  const metal = new THREE.MeshStandardMaterial({ color: "#3a3f45", roughness: 0.6 });
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.4, 1.9) });
  scene.add(instances(new THREE.CylinderGeometry(0.09, 0.14, 7, 6).translate(0, 3.5, 0), metal, lamps, true));
  scene.add(instances(new THREE.BoxGeometry(2.4, 0.12, 0.12).translate(1.2, 7, 0), metal, lamps));
  scene.add(instances(new THREE.BoxGeometry(0.9, 0.1, 0.3).translate(2.2, 6.9, 0), bulb, lamps));
  // Light kanuwa yata bimata wetena eliya
  const pool = new THREE.MeshBasicMaterial({
    map: softDot("rgba(255,170,85,0.85)"), color: new THREE.Color(0.5, 0.5, 0.5), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  scene.add(instances(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2).translate(3, 0.17, 0), pool, lamps));

  // City eka wate bittiya: rathu/sudu
  const barrier = new THREE.MeshStandardMaterial({
    roughness: 0.8,
    map: paint(128, 32, (g) => {
      g.fillStyle = "#e9e5db"; g.fillRect(0, 0, 128, 32);
      g.fillStyle = "#c0392b"; g.fillRect(0, 0, 64, 32);
    }),
  });
  const wall = new BoxBatch();
  const e = CITY_EDGE;
  wall.box(-e - 0.6, -e, 0, 1.1, -e, e, 6, 1.1);
  wall.box(e, e + 0.6, 0, 1.1, -e, e, 6, 1.1);
  wall.box(-e, e, 0, 1.1, -e - 0.6, -e, 6, 1.1);
  wall.box(-e, e, 0, 1.1, e, e + 0.6, 6, 1.1);
  scene.add(wall.mesh(barrier));
  return { road, sea };
}

