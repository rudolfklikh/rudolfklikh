import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Shared by both of Rudolf's figures: the one sitting on the summit in the hero and the one walking the trail.

// The walking figure's proportions: thigh and shin (hip to knee, knee to ankle), how high the ankle is off the
// ground, and where the hips are.
export const FUNKO = { thigh: 0.2, shin: 0.2, ankle: 0.07, hipHeight: 0.46, hipWidth: 0.115 };

// How the walking figure sits down at the summit: legs stretched out in front of him on the snow, hands beside him,
// the left one a little further back. Angles for the joints of his right and left side, in that order.
export const SEATED = {
  legs: [
    { hip: [-1.42, 0, -0.07], knee: 0.32, ankle: -0.35 },
    { hip: [-1.42, 0, 0.07], knee: 0.32, ankle: -0.35 },
  ],
  arms: [
    { shoulder: [0.3, 0, -0.3], elbow: -0.12 },
    { shoulder: [0.5, 0, 0.3], elbow: -0.12 },
  ],
  // How far above the ground the hips rest.
  hips: 0.07,
};

export type Keep = <T extends { dispose(): void }>(item: T) => T;

// Soft studio light to reflect in the vinyl. Without it the figure has no sheen and the eyes are dead.
export function vinylEnvironment(renderer: THREE.WebGLRenderer) {
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const texture = generator.fromScene(room, 0.04).texture;
  room.dispose();
  generator.dispose();
  return texture;
}

function paint(size: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// A sleeve of blackwork on skin: soft shading first, then roses, leaves and bands in line, then dotwork.
export const tattooTexture = (skin: string) =>
  paint(256, (context) => {
    let seed = 41;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    context.fillStyle = skin;
    context.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      const x = random() * 256;
      const y = random() * 256;
      const radius = 22 + random() * 44;
      const shade = context.createRadialGradient(x, y, 0, x, y, radius);
      shade.addColorStop(0, "rgba(32, 44, 52, 0.5)");
      shade.addColorStop(1, "rgba(32, 44, 52, 0)");
      context.fillStyle = shade;
      context.fillRect(0, 0, 256, 256);
    }
    context.strokeStyle = context.fillStyle = "#1b262e";
    context.lineCap = "round";
    // Roses: petals curling around a centre.
    for (let i = 0; i < 6; i++) {
      const x = 30 + random() * 196;
      const y = 30 + random() * 196;
      const size = 14 + random() * 16;
      context.lineWidth = 2.4;
      for (let ring = 1; ring <= 3; ring++) {
        for (let petal = 0; petal < 3 + ring; petal++) {
          const from = (petal / (3 + ring)) * Math.PI * 2 + ring;
          context.beginPath();
          context.arc(x, y, (size * ring) / 3, from, from + 1.5);
          context.stroke();
        }
      }
    }
    // Leaves between them.
    for (let i = 0; i < 12; i++) {
      const x = random() * 256;
      const y = random() * 256;
      const angle = random() * Math.PI * 2;
      const length = 16 + random() * 20;
      const tipX = x + Math.cos(angle) * length;
      const tipY = y + Math.sin(angle) * length;
      const side = length * 0.32;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo((x + tipX) / 2 - Math.sin(angle) * side, (y + tipY) / 2 + Math.cos(angle) * side, tipX, tipY);
      context.quadraticCurveTo((x + tipX) / 2 + Math.sin(angle) * side, (y + tipY) / 2 - Math.cos(angle) * side, x, y);
      context.moveTo(x, y);
      context.lineTo(tipX, tipY);
      context.stroke();
    }
    for (let i = 0; i < 260; i++) context.fillRect(random() * 256, random() * 256, 1.6, 1.6);
    // A solid band at the wrist, as the sleeve ends.
    context.fillRect(0, 236, 256, 9);
    context.fillRect(0, 224, 256, 3);
  });

