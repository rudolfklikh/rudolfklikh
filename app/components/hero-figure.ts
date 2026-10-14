import * as THREE from "three";
import { vinylEnvironment } from "~/lib/funko";
import { buildSeatedFigure, WAVE_ELBOW, WAVE_HAND, WAVE_SHOULDER } from "~/lib/seated-figure";
import { noise } from "~/lib/noise";

export type HeroFigure = { dispose(): void };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Rudolf's figure on the summit in the hero, in real 3D: he sits on a gentle snowy top, one leg over the other and
// arms folded, and looks towards the pointer. The summit is part of the same little scene, in the colours of the
// flat ridges behind it.
export function createHeroFigure(canvas: HTMLCanvasElement): HeroFigure {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const disposables: { dispose(): void }[] = [renderer];
  const keep = <T extends { dispose(): void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  const scene = new THREE.Scene();
  scene.environment = keep(vinylEnvironment(renderer));
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 40);
  camera.position.set(-1.5, 0.8, 6.1);
  camera.lookAt(0.05, 0.02, 0);

  const sky = new THREE.HemisphereLight("#eaf5ff", "#5d7286", 0.45);
  // The sun is behind his shoulder, as in the sky of the hero; a cooler lamp from the other side lifts the shadows.
  const sun = new THREE.DirectionalLight("#fff1dc", 1.9);
  sun.position.set(2.6, 4.2, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  const fill = new THREE.DirectionalLight("#bcd6ff", 0.45);
  fill.position.set(-3, 1.5, 3);
  scene.add(sky, sun, fill);

  // ---------- The summit: a broad, gentle top under snow, falling away into rock. Smooth, like the figure ----------
  const rockMaterial = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.12 }));
  // The outline of the summit from its top down: nearly level where he sits, steeper with every step out.
  const outline = Array.from({ length: 48 }, (_, i) => {
    const r = (i / 47) * 1.62;
    return new THREE.Vector2(r, -0.06 * r * r - 0.55 * Math.pow(r, 3.2));
  });
  const summitGeometry = keep(new THREE.LatheGeometry(outline, 120));
  {
    // Push the turned shape in and out so it is a mountain and not a bowl, and note where the snow lies.
    const position = summitGeometry.attributes.position;
    const snow = new Float32Array(position.count);
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const r = Math.hypot(x, z) || 1;
      // The noise is read on the unit circle, so the seam of the lathe closes on itself.
      const [ux, uz] = [x / r, z / r];
      const rough = Math.min(1, Math.max(0, (r - 0.28) / 0.6));
      const bulge = (noise(ux * 1.7 + 5 + y * 0.9, uz * 1.7 + 9) - 0.5) * 0.34 + (noise(ux * 4.1 + y * 2.2, uz * 4.1 + 3) - 0.5) * 0.12;
      position.setXYZ(i, x + ux * bulge * rough, y + (noise(ux * 2.3 + 11, uz * 2.3 + y) - 0.5) * 0.16 * rough, z + uz * bulge * rough);
      const line = y + (noise(ux * 3.1 + 2, uz * 3.1 + 6) - 0.5) * 0.4;
      snow[i] = Math.min(1, Math.max(0, (line + 0.62) / 0.2));
    }
    summitGeometry.setAttribute("snow", new THREE.BufferAttribute(snow, 1));
    summitGeometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(position.count * 3), 3));
    summitGeometry.computeVertexNormals();
  }
  const summit = new THREE.Mesh(summitGeometry, rockMaterial);
  summit.position.set(0.02, 0.02, -0.12);
  summit.castShadow = summit.receiveShadow = true;
  scene.add(summit);

  // ---------- The figure, seated ----------
  const funko = buildSeatedFigure(keep);
  const figure = funko.figure;
  figure.position.set(0, -0.02, -0.06);
  figure.rotation.y = -0.42;
  scene.add(figure);

  // Click on him and he waves with his left hand.
  const left = funko.arms[1];
  const WAVE = 2.6;
  const REST = new THREE.Quaternion();
  const PALM_OUT = new THREE.Quaternion().setFromEuler(WAVE_HAND);
  const smooth = (from: number, to: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
    return t * t * (3 - 2 * t);
  };
  let waving = -1;
  // When the last wave ended.
  let waved = 0;
  const ray = new THREE.Raycaster();
  const bounds = new THREE.Box3();
  const onHim = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1), camera);
    return ray.ray.intersectsBox(bounds.setFromObject(figure));
  };
  const onDown = (event: PointerEvent) => {
    if (!onHim(event)) return;
    // One wave at a time, and a breath between them however fast the clicks come.
    if (waving >= 0 || performance.now() - waved < 600) return;
    waving = 0;
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    }
  };
  const onHover = (event: PointerEvent) => (canvas.style.cursor = onHim(event) ? "pointer" : "");
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onHover);

  let night = document.documentElement.dataset.theme === "dark" ? 1 : 0;
  let nightTarget = night;
  const themeObserver = new MutationObserver(() => {
    nightTarget = document.documentElement.dataset.theme === "dark" ? 1 : 0;
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const ROCK_DAY = new THREE.Color("#7b8591");
  const SNOW_DAY = new THREE.Color("#ffffff");
  const SNOW_NIGHT = new THREE.Color("#8fa6bd");
  const rockNow = new THREE.Color();
  const snowNow = new THREE.Color();
  const mask = summitGeometry.attributes.snow;
  const tint = summitGeometry.attributes.color;
  let tinted = -1;
  const ROCK_NIGHT = new THREE.Color("#16293c");
  const SUN_DAY = new THREE.Color("#fff1dc");
  const SUN_NIGHT = new THREE.Color("#a9c2ff");

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  // Where the pointer is, from -1 to 1 across the window: he turns his head after it.
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onPointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let visible = false;
  let last = performance.now();
  let clock = 0;

  function render(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!still) clock += dt;
    night += Math.sign(nightTarget - night) * Math.min(Math.abs(nightTarget - night), dt / 2.6);
    // Repaint the summit only while the time of day is actually changing.
    if (Math.abs(night - tinted) > 0.004) {
      tinted = night;
      rockNow.copy(ROCK_DAY).lerp(ROCK_NIGHT, night);
      snowNow.copy(SNOW_DAY).lerp(SNOW_NIGHT, night);
      for (let i = 0; i < mask.count; i++) {
        const snow = mask.getX(i);
        tint.setXYZ(i, lerp(rockNow.r, snowNow.r, snow), lerp(rockNow.g, snowNow.g, snow), lerp(rockNow.b, snowNow.b, snow));
      }
      tint.needsUpdate = true;
    }
    sun.color.copy(SUN_DAY).lerp(SUN_NIGHT, night);
    sun.intensity = 1.9 - night * 1.1;
    sky.intensity = 0.45 - night * 0.25;
    fill.intensity = 0.45 - night * 0.2;
    scene.environmentIntensity = 0.42 - night * 0.2;

    // He breathes and follows the pointer with his head. Left alone he looks up and to the left, over the ridges.
    const ease = 1 - Math.exp(-dt * 4);
    look.x += (pointer.x - look.x) * ease;
    look.y += (pointer.y - look.y) * ease;
    const breath = Math.sin(clock * 1.7);
    funko.torso.scale.set(1 + breath * 0.004, 1 + breath * 0.007, 1 + breath * 0.01);
    funko.head.position.y = funko.neck * (1 + breath * 0.007);
    // He follows the pointer sideways and down, but never tips his head back further than he already looks.
    funko.head.rotation.set(-0.3 + Math.max(0, look.y) * 0.2, -0.3 + look.x * 0.45 + Math.sin(clock * 0.5) * 0.05, Math.sin(clock * 0.7) * 0.03);

    // The wave: the left arm goes up above the shoulder, the forearm swings side to side over his head with the palm
    // to the front, and down again.
    if (waving >= 0) {
      waving += dt;
      const up = smooth(0, 0.35, waving) * (1 - smooth(WAVE - 0.4, WAVE, waving));
      // The whole arm sways from the shoulder, the forearm a little more from the elbow, a beat behind it.
      const beat = (waving - 0.3) * 9.5;
      const sway = smooth(0.25, 0.55, waving) * up;
      left.shoulder.rotation.set(Math.sin(beat - 0.6) * 0.06 * sway, 0, up * WAVE_SHOULDER + Math.sin(beat) * 0.2 * sway);
      left.elbow.rotation.set(0, 0, up * WAVE_ELBOW + Math.sin(beat - 0.9) * 0.24 * sway);
      left.hand.quaternion.slerpQuaternions(REST, PALM_OUT, up);
      if (waving >= WAVE) {
        waving = -1;
        waved = performance.now();
        left.shoulder.rotation.set(0, 0, 0);
        left.elbow.rotation.set(0, 0, 0);
        left.hand.quaternion.copy(REST);
      }
    }

    renderer.render(scene, camera);
    frame = visible ? requestAnimationFrame(render) : 0;
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    }
  });
  observer.observe(canvas);

  return {
    dispose() {
      visible = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onHover);
      for (const item of disposables) item.dispose();
    },
  };
}
