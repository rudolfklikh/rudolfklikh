import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { vinylEnvironment } from "~/lib/funko";
import { buildSeatedFigure, buildWalkingFigure, WAVE_ELBOW, WAVE_HAND, WAVE_SHOULDER } from "~/lib/seated-figure";

// The modelling bench: the hero figure alone, large, from three sides at once. ?v=head looks at the head only,
// ?v=walk shows the figure that walks the trail, mid-stride.
// The poster of the hero figure (see scripts/posters.mjs): the real hero scene, alone, on a transparent page,
// at the size the hero shows it at most, twice over for sharp screens.
export const POSTER = { width: 1056, height: 1157 };

export default function Lab() {
  const ref = useRef<HTMLCanvasElement>(null);
  // Read after mounting: the page is first rendered without a location, and hydration keeps that markup.
  const [poster, setPoster] = useState<boolean | null>(null);
  useEffect(() => setPoster(new URLSearchParams(location.search).get("v") === "poster"), []);

  useEffect(() => {
    if (poster !== true) return;
    // Only the figure: no page colour and none of the page around it.
    document.documentElement.style.background = document.body.style.background = "transparent";
    document.body.style.visibility = "hidden";
    let figure: { dispose(): void } | undefined;
    void import("~/components/hero-figure").then(({ createHeroFigure }) => {
      figure = createHeroFigure(ref.current!);
      window.setTimeout(() => ((window as unknown as { posterReady: boolean }).posterReady = true), 1500);
    });
    return () => figure?.dispose();
  }, [poster]);

  useEffect(() => {
    if (poster !== false) return;
    const canvas = ref.current!;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true;
    renderer.setScissorTest(true);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#a9cbe6");
    scene.environment = vinylEnvironment(renderer);
    scene.environmentIntensity = 0.42;
    const sun = new THREE.DirectionalLight("#fff1dc", 1.9);
    sun.position.set(2.6, 4.2, 2.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 12 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    scene.add(new THREE.HemisphereLight("#eaf5ff", "#5d7286", 0.45), sun);
    const fill = new THREE.DirectionalLight("#bcd6ff", 0.45);
    fill.position.set(-3, 1.5, 3);
    scene.add(fill);

    const started = performance.now();
    const view = new URLSearchParams(location.search).get("v");
    const walking = view === "walk";
    let figure: THREE.Object3D;
    if (walking) {
      const hiker = buildWalkingFigure((item) => item);
      hiker.legs[0].hip.rotation.x = -0.45;
      hiker.legs[0].knee.rotation.x = 0.25;
      hiker.legs[1].hip.rotation.x = 0.3;
      hiker.legs[1].knee.rotation.x = 0.55;
      hiker.arms[0].shoulder.rotation.x = 0.35;
      hiker.arms[1].shoulder.rotation.x = -0.35;
      hiker.arms.forEach((arm) => (arm.elbow.rotation.x = -0.3));
      figure = hiker.figure;
    } else {
      const seated = buildSeatedFigure((item) => item);
      // ?v=wave: the left arm caught in the middle of a wave.
      if (view === "wave") {
        const left = seated.arms[1];
        left.shoulder.rotation.z = WAVE_SHOULDER;
        left.elbow.rotation.z = WAVE_ELBOW;
        left.hand.quaternion.setFromEuler(WAVE_HAND);
      }
      figure = seated.figure;
    }
    console.info(`figure built in ${Math.round(performance.now() - started)} ms`);
    scene.add(figure);

    const head = view === "head";
    const feet = view === "feet";
    // [turn around the figure, height of the camera, distance, height it looks at]
    const views = feet
      ? [
          [0.3, 0.05, 1.9, -0.17],
          [1.2, 0.05, 1.9, -0.17],
          [-0.6, 0.35, 1.9, -0.17],
        ]
      : head
      ? [
          [0, 0.85, 2.6, 0.83],
          [0.6, 0.95, 2.6, 0.83],
          [1.45, 0.9, 2.6, 0.83],
        ]
      : walking
        ? [
            [0.3, 1.1, 6.4, 0.8],
            [1.6, 1.1, 6.4, 0.8],
            [3.4, 1.3, 6.4, 0.8],
          ]
        : [
          [0, 0.75, 4.6, 0.45],
          [0.5, 0.9, 4.6, 0.45],
          [-1.1, 1.3, 4.6, 0.45],
        ];
    const width = window.innerWidth / views.length;
    const camera = new THREE.PerspectiveCamera(25, width / window.innerHeight, 0.1, 40);
    views.forEach(([turn, height, distance, target], i) => {
      camera.position.set(Math.sin(turn) * distance, height, Math.cos(turn) * distance);
      camera.lookAt(0, target, 0.1);
      renderer.setViewport(i * width, 0, width, window.innerHeight);
      renderer.setScissor(i * width, 0, width, window.innerHeight);
      renderer.render(scene, camera);
    });
    return () => renderer.dispose();
  }, [poster]);

  if (poster) return <canvas ref={ref} className="fixed left-0 top-0 z-[100]" style={{ ...POSTER, visibility: "visible" }} />;
  return <canvas ref={ref} className="fixed inset-0 z-[100] h-full w-full" />;
}
