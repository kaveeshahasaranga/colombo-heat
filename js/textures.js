// =====================================================
// TEXTURES - buildings, para, kade wala "pictures".
// Image files kisiwak na, okkoma code ekenma andinawa.
//
// Eka surface ekakata pictures kihipayak ona:
//   map          = paata
//   normalMap    = podi wala / usa than (eliya watena widiha wenas wenawa)
//   roughnessMap = dilisena gana
//   emissiveMap  = thaniyama eliya dena than (light dala janela)
// =====================================================

// Hama parama ekama city eka enna "random" ankayan (seed ekak ekka)
function makeRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d", { willReadFrequently: true }), canvas);
  return canvas;
}

function toTexture(canvas, isColour = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (isColour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function paint(width, height, draw, isColour = true) {
  return toTexture(makeCanvas(width, height, draw), isColour);
}

// Walakulu, wathura wage swabhawika rata walata: mrudu noise (0 idan 1)
function makeNoise(random, size = 64) {
  const grid = Float32Array.from({ length: size * size }, random);
  const smooth = (t) => t * t * (3 - 2 * t);
  const wrap = (v) => ((v % size) + size) % size;
  const single = (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const at = (a, b) => grid[wrap(b) * size + wrap(a)];
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (low - top) * fy;
  };
  return (x, y, layers = 5) => {
    let total = 0;
    let power = 0.5;
    for (let i = 0; i < layers; i++) {
      total += single(x, y) * power;
      x *= 2;
      y *= 2;
      power *= 0.5;
    }
    return total / (1 - 0.5 ** layers);
  };
}

// Pixel eken pixel eka paata karanawa. colourAt(u, v) => [r, g, b] (0-255)
function paintPixels(width, height, colourAt) {
  return makeCanvas(width, height, (g) => {
    const image = g.createImageData(width, height);
    let i = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [r, green, b] = colourAt(x / width, y / height);
        image.data[i++] = r;
        image.data[i++] = green;
        image.data[i++] = b;
        image.data[i++] = 255;
      }
    }
    g.putImageData(image, 0, 0);
  });
}

// Usa (height) picture ekakin normal map ekak hadanawa
function normalFromHeight(source, size, strength) {
  const small = makeCanvas(size, size, (g) => g.drawImage(source, 0, 0, size, size));
  const data = small.getContext("2d").getImageData(0, 0, size, size).data;
  const at = (x, y) => data[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  return toTexture(paintPixels(size, size, (u, v) => {
    const x = Math.round(u * size);
    const y = Math.round(v * size);
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
    const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const length = Math.hypot(dx, dy, 1);
    return [(dx / length * 0.5 + 0.5) * 255, (dy / length * 0.5 + 0.5) * 255, (1 / length * 0.5 + 0.5) * 255];
  }), false);
}

// ---------- Building bitti: janela 8 x 8 ----------
const FACADES = [
  { wall: "#cdb893", trim: "#efe3c8", glass: "#5f7a8c", w: 0.5, h: 0.56, ledge: true, ac: 0.3 },
  { wall: "#8e4a38", trim: "#d8c4a4", glass: "#4c6272", w: 0.42, h: 0.6, brick: true, ac: 0.15 },
  { wall: "#3f5668", trim: "#22303b", glass: "#8fb4cc", w: 0.94, h: 0.86, tower: true },
  { wall: "#dcd8cc", trim: "#b8b2a2", glass: "#5a7280", w: 0.62, h: 0.62, balcony: true, ac: 0.2 },
  { wall: "#7f8d86", trim: "#5d6964", glass: "#6d8996", w: 0.9, h: 0.5, ledge: true },
];

function facadeMaterial(style, random) {
  const SIZE = 1024;
  const CELL = SIZE / 8;
  const [colour, glow, surface, height] = Array.from({ length: 4 }, () => makeCanvas(SIZE, SIZE, () => {}));
  const [c, e, s, h] = [colour, glow, surface, height].map((canvas) => canvas.getContext("2d"));
  const fill = (g, paintColour, x, y, w, hh) => { g.fillStyle = paintColour; g.fillRect(x, y, w, hh); };
  // surface: green = roughness, blue = metalness
  fill(c, style.wall, 0, 0, SIZE, SIZE);
  fill(e, "#000", 0, 0, SIZE, SIZE);
  fill(s, "rgb(0,225,0)", 0, 0, SIZE, SIZE);
  fill(h, "#808080", 0, 0, SIZE, SIZE);

  if (style.brick) {
    for (let row = 0; row < 128; row++) {
      for (let col = -1; col < 32; col++) {
        const x = col * 32 + (row % 2) * 16;
        fill(c, `rgba(${random() < 0.5 ? "0,0,0" : "255,190,150"},${random() * 0.16})`, x, row * 8, 30, 6);
      }
      fill(c, "rgba(225,205,180,0.2)", 0, row * 8 + 6, SIZE, 2);
      fill(h, "#747474", 0, row * 8 + 6, SIZE, 2);
    }
  }
  // Wahi wathura giya salakunu
  for (let i = 0; i < 90; i++) {
    const x = random() * SIZE;
    const fade = c.createLinearGradient(0, 0, 0, SIZE);
    fade.addColorStop(random() * 0.4, "rgba(30,25,20,0)");
    fade.addColorStop(0.5 + random() * 0.4, `rgba(30,25,20,${random() * 0.13})`);
    fade.addColorStop(1, "rgba(30,25,20,0)");
    c.fillStyle = fade;
    c.fillRect(x, 0, 4 + random() * 18, SIZE);
  }

  for (let row = 0; row < 8; row++) {
    if (style.ledge) {
      fill(c, style.trim, 0, row * CELL + CELL - 12, SIZE, 9);
      fill(c, "rgba(0,0,0,0.3)", 0, row * CELL + CELL - 3, SIZE, 5);
      fill(h, "#e8e8e8", 0, row * CELL + CELL - 12, SIZE, 9);
    }
    for (let col = 0; col < 8; col++) {
      const w = CELL * style.w;
      const hh = CELL * style.h;
      const x = col * CELL + (CELL - w) / 2;
      const y = row * CELL + (CELL - hh) * 0.42;
      const frame = style.tower ? 2 : 6;
      fill(c, style.trim, x - frame, y - frame, w + frame * 2, hh + frame * 2);
      fill(h, "#d0d0d0", x - frame, y - frame, w + frame * 2, hh + frame * 2);
      fill(h, "#383838", x, y, w, hh);

      const lit = random() < (style.tower ? 0.3 : 0.36);
      if (lit) {
        const warm = random();
        const rgb = warm < 0.7 ? [255, 196, 118] : warm < 0.88 ? [255, 232, 196] : [170, 208, 255];
        const power = 0.45 + random() * 0.55;
        for (const [g, scale] of [[c, 0.85], [e, power]]) {
          const fade = g.createLinearGradient(0, y, 0, y + hh);
          fade.addColorStop(0, `rgb(${rgb.map((v) => v * scale)})`);
          fade.addColorStop(1, `rgb(${rgb.map((v) => v * scale * 0.5)})`);
          g.fillStyle = fade;
          g.fillRect(x, y, w, hh);
          if (random() < 0.6) {              // Thira redi
            const curtain = w * (0.15 + random() * 0.2);
            fill(g, `rgba(90,40,20,${g === e ? 0.7 : 0.5})`, x, y, curtain, hh);
            fill(g, `rgba(90,40,20,${g === e ? 0.7 : 0.5})`, x + w - curtain, y, curtain, hh);
          }
        }
        fill(s, "rgb(0,90,0)", x, y, w, hh);
      } else {
        const fade = c.createLinearGradient(x, y, x + w * 0.4, y + hh);
        fade.addColorStop(0, style.glass);
        fade.addColorStop(1, "#2c3a45");
        c.fillStyle = fade;
        c.fillRect(x, y, w, hh);
        fill(s, "rgb(0,26,215)", x, y, w, hh);
      }
      // Janela raamuwa
      const bars = style.w > 0.8 ? 3 : 1;
      for (let b = 1; b <= bars; b++) {
        const bx = x + (w * b) / (bars + 1) - 2;
        for (const [g, col2] of [[c, style.trim], [e, "#000"], [h, "#c0c0c0"], [s, "rgb(0,150,0)"]]) fill(g, col2, bx, y, 4, hh);
      }
      if (!style.tower) for (const [g, col2] of [[c, style.trim], [e, "#000"], [h, "#c0c0c0"]]) fill(g, col2, x, y + hh * 0.35, w, 3);
      fill(c, "rgba(0,0,0,0.35)", x, y, w, 5);

      if (style.balcony) {
        const by = y + hh - 24;
        fill(c, "rgba(0,0,0,0.35)", col * CELL + 8, by + 40, CELL - 16, 12);
        for (const [g, top, base] of [[c, "#3c4348", style.trim], [h, "#e0e0e0", "#ffffff"]]) {
          for (let b = 0; b < 12; b++) fill(g, top, col * CELL + 10 + b * 9.6, by, 3, 32);
          fill(g, top, col * CELL + 8, by - 3, CELL - 16, 4);
          fill(g, base, col * CELL + 4, by + 30, CELL - 8, 11);
        }
        fill(e, "rgba(0,0,0,0.5)", col * CELL + 8, by, CELL - 16, 42);
      } else if (style.ac && random() < style.ac) {
        const ax = x + random() * (w - 34);
        const ay = Math.min(y + hh + 8, row * CELL + CELL - 36);
        fill(c, "rgba(0,0,0,0.4)", ax + 4, ay + 5, 34, 22);
        fill(c, "#dfe1df", ax, ay, 34, 22);
        c.strokeStyle = "#8b8f8e";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(ax + 12, ay + 11, 8, 0, 7);
        c.stroke();
        fill(h, "#ffffff", ax, ay, 34, 22);
      }
    }
  }
  const surfaceMap = toTexture(surface, false);
  return new THREE.MeshStandardMaterial({
    map: toTexture(colour), emissiveMap: toTexture(glow), emissive: "#fff", emissiveIntensity: 1.15,
    roughnessMap: surfaceMap, metalnessMap: surfaceMap, roughness: 1, metalness: 1,
    normalMap: normalFromHeight(height, 512, 2.2),
  });
}

// ---------- Bima thattuwe kade peliya: kade 8k ----------
const SIGN_FONT = '"Sinhala Sangam MN", "Nirmala UI", "Noto Sans Sinhala", "Iskoola Pota", Arial, sans-serif';
const SHOPS = [
  ["සුපිරි කඩේ", "#b3261e"], ["BAKERY", "#d98200"], ["ෆාමසිය", "#12804a"], ["KOTTU", "#c4147a"],
  ["TEA HOUSE", "#6b3fa0"], ["හෝටලය", "#15589c"], ["PHONE SHOP", "#0b7f8a"], ["බේකරිය", "#a34d12"],
];

function shopMaterial(random) {
  const W = 2048;
  const H = 256;
  const goods = ["#d94f3a", "#e8b23a", "#4a9c5d", "#3f7fc0", "#d9d4c4", "#9a5fb0"];
  const [colour, glow, surface] = Array.from({ length: 3 }, () => makeCanvas(W, H, () => {}));
  const [c, e, s] = [colour, glow, surface].map((canvas) => canvas.getContext("2d"));
  const fill = (g, paintColour, x, y, w, h) => { g.fillStyle = paintColour; g.fillRect(x, y, w, h); };
  fill(c, "#5a5048", 0, 0, W, H);
  fill(e, "#000", 0, 0, W, H);
  fill(s, "rgb(0,200,0)", 0, 0, W, H);
  SHOPS.forEach(([name, signColour], i) => {
    const x = i * 256;
    const closed = i === 6;
    if (closed) {                           // Wahala thiyena kadayak (shutter)
      for (let y = 100; y < 250; y += 7) {
        fill(c, "#8b9298", x + 16, y, 224, 5);
        fill(c, "#5d6469", x + 16, y + 5, 224, 2);
      }
      fill(s, "rgb(0,110,150)", x + 16, 100, 224, 150);
    } else {
      for (const [g, light, dark] of [[c, "#ffe2ae", "#c98f4e"], [e, "#e8a552", "#6b3d14"]]) {
        const fade = g.createLinearGradient(0, 96, 0, 250);
        fade.addColorStop(0, light);
        fade.addColorStop(1, dark);
        g.fillStyle = fade;
        g.fillRect(x + 16, 96, 224, 154);
      }
      for (let shelf = 0; shelf < 3; shelf++) {
        for (let n = 0; n < 13; n++) {
          const tall = 14 + random() * 18;
          const item = goods[Math.floor(random() * goods.length)];
          for (const [g, alpha] of [[c, 1], [e, 0.35]]) {
            g.globalAlpha = alpha;
            fill(g, item, x + 22 + n * 11, 150 + shelf * 38 - tall, 9, tall);
            g.globalAlpha = 1;
          }
        }
        fill(c, "#4a3526", x + 20, 150 + shelf * 38, 148, 4);
        fill(e, "#000", x + 20, 150 + shelf * 38, 148, 4);
      }
      for (const g of [c, e]) {             // Dora
        fill(g, g === c ? "#3a2c22" : "#000", x + 170, 96, 6, 154);
        fill(g, g === c ? "#3a2c22" : "#000", x + 234, 96, 6, 154);
        fill(g, g === c ? "rgba(40,60,70,0.35)" : "rgba(0,0,0,0.3)", x + 176, 104, 58, 146);
      }
      fill(s, "rgb(0,60,0)", x + 16, 96, 224, 154);
    }
    fill(c, "#2a2420", x + 4, 10, 248, 72);
    fill(c, signColour, x + 8, 14, 240, 64);
    fill(e, signColour, x + 8, 14, 240, 64);
    for (const g of [c, e]) {
      g.fillStyle = "#fff";
      g.font = `bold 40px ${SIGN_FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(name, x + 128, 48, 220);
    }
  });
  const surfaceMap = toTexture(surface, false);
  return new THREE.MeshStandardMaterial({
    map: toTexture(colour), emissiveMap: toTexture(glow), emissive: "#fff", emissiveIntensity: 1.5,
    roughnessMap: surfaceMap, metalnessMap: surfaceMap, roughness: 1, metalness: 1,
  });
}

// Uda idan pahalata liyapu neon board
function neonMaterial(word, colour) {
  const picture = paint(96, 512, (g) => {
    g.fillStyle = "#0b0b10";
    g.fillRect(0, 0, 96, 512);
    g.strokeStyle = colour;
    g.lineWidth = 7;
    g.strokeRect(9, 9, 78, 494);
    g.fillStyle = colour;
    g.font = "bold 66px Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const gap = 470 / word.length;
    [...word].forEach((letter, i) => g.fillText(letter, 48, 24 + gap * (i + 0.5)));
  });
  return new THREE.MeshStandardMaterial({ map: picture, emissiveMap: picture, emissive: "#fff", emissiveIntensity: 3.2, roughness: 0.5 });
}

// ---------- Para: wahi wahapu thetha gathiya ----------
function roadMaterial(random, metres) {
  const noise = makeNoise(random, 8);
  const grain = makeCanvas(512, 512, (g) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) {
      const v = Math.floor(70 + random() * 120);
      g.fillStyle = `rgba(${v},${v},${v},0.55)`;
      g.fillRect(random() * 512, random() * 512, 1 + random() * 2, 1 + random() * 2);
    }
  });
  const map = paint(512, 512, (g) => {
    g.fillStyle = "#3e4046";
    g.fillRect(0, 0, 512, 512);
    g.globalAlpha = 0.24;
    g.drawImage(grain, 0, 0);
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(18,18,20,0.55)";       // Paare iri
    for (let i = 0; i < 9; i++) {
      let x = random() * 512;
      let y = random() * 512;
      g.lineWidth = 1 + random() * 1.4;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo(x += (random() - 0.5) * 50, y += (random() - 0.3) * 40);
      g.stroke();
    }
  });
  const wet = toTexture(paintPixels(512, 512, (u, v) => {
    const n = noise(u * 8, v * 8, 5);            // 8 kiyanne tile eka seam nathuwa ekata galapena gana
    const dry = clamp01((n - 0.4) / 0.2);
    return [0, 40 + dry * 165, 0];
  }), false);
  const normalMap = normalFromHeight(grain, 512, 0.9);
  map.repeat.set(metres / 9, metres / 9);
  normalMap.repeat.copy(map.repeat);
  wet.repeat.set(metres / 72, metres / 72);
  return new THREE.MeshStandardMaterial({
    map, normalMap, roughnessMap: wet, roughness: 1, normalScale: new THREE.Vector2(0.5, 0.5),
  });
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Eliya wetunu thana (rawum, mrudu)
function softDot(inner, outer = "rgba(0,0,0,0)") {
  return paint(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, inner);
    fade.addColorStop(1, outer);
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  });
}
