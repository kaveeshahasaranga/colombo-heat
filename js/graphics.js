// =====================================================
// GRAPHICS - picture eka screen ekata yanna kalin karana wada
//
//   1. Mirror   : thetha pare buildings, neon, car eka pena widiha
//   2. Bloom    : loku eliya wate dilisena gathiya
//   3. Finish   : paata, speed blur, ain andura
//
// G key eken HIGH / LOW maru karanna puluwan. Low eke me 3ma na.
// =====================================================

const PLAIN_VERTEX = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Loku eliya witharak thoranawa (podi picture ekakata)
const BRIGHT_FRAGMENT = `
  uniform sampler2D source;
  uniform vec2 texel;
  varying vec2 vUv;
  vec3 pick(vec2 at) {
    vec3 c = min(texture2D(source, at).rgb, vec3(12.0));
    float light = max(c.r, max(c.g, c.b));
    return c * smoothstep(0.85, 1.7, light);
  }
  void main() {
    vec3 c = pick(vUv + texel * vec2(-1.0, -1.0)) + pick(vUv + texel * vec2(1.0, -1.0))
           + pick(vUv + texel * vec2(-1.0, 1.0)) + pick(vUv + texel * vec2(1.0, 1.0));
    gl_FragColor = vec4(c * 0.25, 1.0);
  }`;

// Eka paththakata blur karanawa (parak dekak: hariyata + usata)
const BLUR_FRAGMENT = `
  uniform sampler2D source;
  uniform vec2 texel;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(source, vUv).rgb * 0.227;
    c += (texture2D(source, vUv + texel * 1.385).rgb + texture2D(source, vUv - texel * 1.385).rgb) * 0.316;
    c += (texture2D(source, vUv + texel * 3.231).rgb + texture2D(source, vUv - texel * 3.231).rgb) * 0.0703;
    gl_FragColor = vec4(c, 1.0);
  }`;

const FINISH_FRAGMENT = `
  uniform sampler2D source;
  uniform sampler2D glow0;
  uniform sampler2D glow1;
  uniform sampler2D glow2;
  uniform float rush;
  uniform float time;
  varying vec2 vUv;
  void main() {
    vec2 away = vUv - vec2(0.5, 0.46);
    float far = dot(away, away);
    vec3 c;
    if (rush > 0.01) {                                 // Speed blur
      vec2 pull = away * rush * smoothstep(0.03, 0.4, far) * 0.16;
      c = vec3(0.0);
      for (int i = 0; i < 7; i++) c += min(texture2D(source, vUv - pull * (float(i) / 6.0)).rgb, vec3(8.0));
      c /= 7.0;
    } else {
      c = texture2D(source, vUv).rgb;
    }
    c += texture2D(glow0, vUv).rgb * 0.16 + texture2D(glow1, vUv).rgb * 0.16 + texture2D(glow2, vUv).rgb * 0.15;
    c = linearToOutputTexel(vec4(toneMapping(c), 1.0)).rgb;

    float light = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(light), c, 1.14);                     // Paata tikak thada
    c += mix(vec3(-0.012, 0.0, 0.022), vec3(0.022, 0.006, -0.018), light); // Andura nil, eliya ran
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.24);         // Contrast
    c *= 1.0 - 0.38 * smoothstep(0.14, 0.64, far);     // Ain andura
    float grain = fract(sin(dot(vUv * 913.0 + time, vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor = vec4(c + (grain - 0.5) * 0.014, 1.0);
  }`;

function makeGraphics(renderer, scene, camera, road) {
  const picture = (options = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...options });
  const sceneTarget = picture({ samples: 4, depthBuffer: true });
  const glows = [0, 1, 2].map(() => [picture(), picture()]);     // 1/4, 1/8, 1/16 size
  const shader = (fragmentShader, uniforms) => new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false,
  });
  const small = () => ({ source: { value: null }, texel: { value: new THREE.Vector2() } });
  const bright = shader(BRIGHT_FRAGMENT, small());
  const blur = shader(BLUR_FRAGMENT, small());
  const finish = shader(FINISH_FRAGMENT, {
    source: { value: sceneTarget.texture }, rush: { value: 0 }, time: { value: 0 },
    glow0: { value: glows[0][0].texture }, glow1: { value: glows[1][0].texture }, glow2: { value: glows[2][0].texture },
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  sheet.frustumCulled = false;
  const sheetScene = new THREE.Scene();
  sheetScene.add(sheet);
  const flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function pass(material, source, output, x, y) {
    if (source) {
      material.uniforms.source.value = source.texture;
      material.uniforms.texel.value.set(x, y);
    }
    sheet.material = material;
    renderer.setRenderTarget(output);
    renderer.render(sheetScene, flatCamera);
  }

  function drawGlow() {
    let from = sceneTarget;
    glows.forEach(([a, b], i) => {
      pass(i ? blur : bright, from, a, 1 / from.width, i ? 0 : 1 / from.height);
      pass(blur, a, b, 1 / a.width, 0);
      pass(blur, b, a, 0, 1 / a.height);
      from = a;
    });
  }

  // ---------- Mirror: bimen yata idan balana dewani camera ekak ----------
  const mirror = picture({ depthBuffer: true });
  const mirrorCamera = new THREE.PerspectiveCamera();
  mirrorCamera.matrixAutoUpdate = false;
  mirrorCamera.matrixWorldAutoUpdate = false;
  const mirrorMatrix = new THREE.Matrix4();
  const mirrorOn = { value: 0 };
  const [right, up, back, spot] = Array.from({ length: 4 }, () => new THREE.Vector3());

  road.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tMirror: { value: mirror.texture }, mirrorMatrix: { value: mirrorMatrix }, mirrorOn });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform mat4 mirrorMatrix;\nvarying vec4 vMirror;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMirror = mirrorMatrix * modelMatrix * vec4(transformed, 1.0);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D tMirror;\nuniform float mirrorOn;\nvarying vec4 vMirror;")
      .replace("#include <opaque_fragment>", `
        if (mirrorOn > 0.5) {
          float wet = 1.0 - smoothstep(0.2, 0.75, roughnessFactor);
          float slope = 1.0 - clamp(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.0, 1.0);
          float strength = mix(0.16, 0.8, wet) * mix(0.12, 1.0, pow(slope, 4.0));
          vec2 at = vMirror.xy / vMirror.w + (normal - nonPerturbedNormal).xy * mix(0.05, 0.018, wet);
          float spread = mix(0.03, 0.005, wet);
          vec3 seen = vec3(0.0);
          float total = 0.0;
          for (int i = -4; i <= 4; i++) {
            float w = 1.0 - abs(float(i)) / 5.0;
            seen += min(texture2D(tMirror, at + vec2(0.0, float(i) * spread)).rgb, vec3(6.0)) * w;
            total += w;
          }
          outgoingLight = mix(outgoingLight * mix(1.0, 0.72, wet), seen / total, strength);
        }
        #include <opaque_fragment>`);
  };

  function drawMirror(hidden) {
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, back);
    spot.setFromMatrixPosition(camera.matrixWorld);
    // Y eka anith paththata: camera eka bimen yatata yanawa
    back.y *= -1;
    up.y *= -1;
    right.crossVectors(up, back);
    mirrorCamera.matrixWorld.makeBasis(right, up, back).setPosition(spot.x, -spot.y, spot.z);
    mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCamera.projectionMatrix.elements[8] *= -1;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    mirrorMatrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);

    const wasVisible = hidden.map((item) => item.visible);
    hidden.forEach((item) => { item.visible = false; });
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, mirrorCamera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    hidden.forEach((item, i) => { item.visible = wasVisible[i]; });
  }

  return {
    high: true,
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      const size = (part) => [Math.max(1, Math.ceil(width * ratio * part)), Math.max(1, Math.ceil(height * ratio * part))];
      sceneTarget.setSize(...size(1));
      mirror.setSize(...size(0.5));
      glows.forEach((pair, i) => pair.forEach((target) => target.setSize(...size(0.25 / 2 ** i))));
    },
    render({ rush, time, hidden }) {
      mirrorOn.value = this.high ? 1 : 0;
      if (!this.high) {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }
      drawMirror(hidden);
      finish.uniforms.rush.value = rush;
      finish.uniforms.time.value = time % 10;
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);
      drawGlow();
      pass(finish, null, null);
    },
  };
}
