// =====================================================
// SKY - hawasa ahasa, walakulu, ira, saha dewal wala reflections
// =====================================================

// Ira thiyena paththa (muhuda paththata)
const SUN_FLAT = new THREE.Vector2(-150, 60).normalize();

function mixColour(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

function skyPicture() {
  const noise = makeNoise(makeRandom(77), 128);
  const stops = [[0, [246, 158, 84]], [0.07, [244, 172, 112]], [0.2, [205, 158, 150]], [0.42, [112, 126, 164]], [1, [38, 62, 112]]];
  const sunUp = 0.2;                                       // Irage usa (radians wage)
  return paintPixels(1536, 768, (u, v) => {
    const theta = v * Math.PI;
    const phi = u * Math.PI * 2;
    const x = -Math.cos(phi) * Math.sin(theta);
    const y = Math.cos(theta);
    const z = Math.sin(phi) * Math.sin(theta);
    const up = Math.max(0, y);
    let k = 1;
    while (k < stops.length - 1 && up > stops[k][0]) k++;
    const [from, low] = stops[k - 1];
    const [to, high] = stops[k];
    let colour = mixColour(low, high, clamp01((up - from) / (to - from)));

    // Ira wate ran paata eliya
    const flat = Math.cos(sunUp);
    const facing = Math.max(0, x * SUN_FLAT.x * flat + y * Math.sin(sunUp) + z * SUN_FLAT.y * flat);
    const halo = facing ** 14 * 0.55 + facing ** 160 * 0.6;
    colour = mixColour(colour, [255, 222, 160], clamp01(halo));

    // Walakulu: dura yanakota podi wena widihata
    if (y > 0.015) {
      const stretch = 5 / (y + 0.16);
      const n = noise(x * stretch + 40, z * stretch * 1.7 + 40, 5);
      const thick = clamp01((n - 0.5) / 0.2) * clamp01((y - 0.015) / 0.09);
      const edge = clamp01((n - 0.5) / 0.09) - clamp01((n - 0.58) / 0.12);
      const shade = mixColour([126, 92, 112], [255, 190, 140], clamp01(0.25 + facing ** 3 * 0.8 + edge * 0.5));
      colour = mixColour(colour, shade, thick * 0.8);
    }
    return colour;
  });
}

function buildSky(scene, renderer) {
  const texture = toTexture(skyPicture());
  const sky = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.material.color.setScalar(1.25);
  dome.renderOrder = -2;
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDot("rgba(255,255,255,1)"), color: new THREE.Color(9, 5, 2), fog: false,
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  sunDisc.position.set(SUN_FLAT.x * 820, 165, SUN_FLAT.y * 820);
  sunDisc.scale.setScalar(95);
  sunDisc.renderOrder = -1;
  sky.add(dome, sunDisc);
  scene.add(sky);

  scene.fog = new THREE.Fog("#e2a071", 110, 780);
  scene.add(new THREE.HemisphereLight("#b9c4e4", "#7d5f49", 1.15));

  const sun = new THREE.DirectionalLight("#ffb573", 4.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 1, far: 520 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.07;
  sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);

  scene.environment = buildReflections(renderer, texture);
  scene.environmentIntensity = 0.75;
  return { sky, sun };
}

// Car eke paint eke pena de: ahasa + wate buildings wala hewanella
function buildReflections(renderer, skyTexture) {
  const small = new THREE.Scene();
  const random = makeRandom(5);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide }));
  dome.material.color.setScalar(1.5);
  small.add(dome);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#2b2a2e" }));
  ground.position.y = -1;
  small.add(ground);
  const windows = paint(64, 128, (g) => {
    g.fillStyle = "#3a3236";
    g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = random() < 0.4 ? "#ffc27a" : "#222a33";
      g.fillRect((i % 5) * 12 + 4, Math.floor(i / 5) * 15 + 5, 7, 8);
    }
  });
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const height = 4 + random() * 13;
    const box = new THREE.Mesh(new THREE.BoxGeometry(6, height, 6), new THREE.MeshBasicMaterial({ map: windows }));
    box.position.set(Math.cos(angle) * 28, height / 2 - 1, Math.sin(angle) * 28);
    box.rotation.y = -angle;
    small.add(box);
  }
  // Para light wage diga eliya iri: paint eke lassana dilisena iri enawa
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 26), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 5, 3) }));
    strip.position.set(side * 9, 13, 0);
    small.add(strip);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const result = generator.fromScene(small, 0.015).texture;
  generator.dispose();
  return result;
}
