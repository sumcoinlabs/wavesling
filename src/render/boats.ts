import * as THREE from "three";
import { visiblePartFlags } from "../core/evolution";

const wood = new THREE.MeshStandardMaterial({ color: 0xc4894a, roughness: 0.72, metalness: 0.04 });
const darkWood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.78, metalness: 0.03 });
const rope = new THREE.MeshStandardMaterial({ color: 0xe8d7b0, roughness: 0.9 });
const pontoonMat = new THREE.MeshStandardMaterial({ color: 0xf0c14b, roughness: 0.45, metalness: 0.08 });
const foilMat = new THREE.MeshStandardMaterial({ color: 0x7fe0ef, roughness: 0.28, metalness: 0.35 });
const motorMat = new THREE.MeshStandardMaterial({ color: 0x2d3b48, roughness: 0.4, metalness: 0.45 });
const metal = new THREE.MeshStandardMaterial({ color: 0xd9e2ea, roughness: 0.25, metalness: 0.7 });
const speedHull = new THREE.MeshStandardMaterial({ color: 0xff5b4d, roughness: 0.38, metalness: 0.12 });
const speedTrim = new THREE.MeshStandardMaterial({ color: 0xfff1d0, roughness: 0.4 });
const catHull = new THREE.MeshStandardMaterial({ color: 0x2ec4c7, roughness: 0.34, metalness: 0.16 });
const catDeck = new THREE.MeshStandardMaterial({ color: 0xf7f1e1, roughness: 0.5 });
const glass = new THREE.MeshStandardMaterial({
  color: 0x9fe7ff,
  roughness: 0.1,
  metalness: 0.2,
  transparent: true,
  opacity: 0.55,
});

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const item = new THREE.Mesh(geo, mat);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function makePontoon(side: number): THREE.Group {
  const group = new THREE.Group();
  group.name = side < 0 ? "part-left" : "part-right";
  const body = mesh(new THREE.CapsuleGeometry(0.22, 1.7, 4, 8), pontoonMat, side * 1.15, -0.02, 0.1);
  body.rotation.x = Math.PI / 2;
  const strutA = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6), darkWood, side * 0.58, 0.08, 0.45);
  strutA.rotation.z = Math.PI / 2;
  const strutB = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6), darkWood, side * 0.58, 0.08, -0.4);
  strutB.rotation.z = Math.PI / 2;
  group.add(body, strutA, strutB);
  return group;
}

function makeFoil(): THREE.Group {
  const group = new THREE.Group();
  group.name = "part-foil";
  const wing = mesh(new THREE.BoxGeometry(1.7, 0.06, 0.38), foilMat, 0, -0.38, 0.15);
  const strut = mesh(new THREE.BoxGeometry(0.08, 0.42, 0.12), metal, 0, -0.18, 0.15);
  const rudder = mesh(new THREE.BoxGeometry(0.06, 0.42, 0.28), foilMat, 0, -0.12, -1.05);
  group.add(wing, strut, rudder);
  return group;
}

function makeMotor(): THREE.Group {
  const group = new THREE.Group();
  group.name = "part-motor";
  const engine = mesh(new THREE.BoxGeometry(0.38, 0.42, 0.5), motorMat, 0, 0.28, -1.15);
  const shaft = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8), metal, 0, -0.05, -1.28);
  const prop = mesh(new THREE.BoxGeometry(0.46, 0.05, 0.08), metal, 0, -0.28, -1.28);
  prop.name = "propeller";
  group.add(engine, shaft, prop);
  return group;
}

function makeRaft(): THREE.Group {
  const root = new THREE.Group();
  root.name = "hull";
  for (let i = 0; i < 5; i += 1) {
    const log = mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.5, 8), i % 2 ? wood : darkWood, (i - 2) * 0.3, 0.08, 0);
    log.rotation.x = Math.PI / 2;
    root.add(log);
  }
  const bindA = mesh(new THREE.TorusGeometry(0.78, 0.035, 6, 14), rope, 0, 0.1, 0.7);
  bindA.rotation.x = Math.PI / 2;
  const bindB = mesh(new THREE.TorusGeometry(0.78, 0.035, 6, 14), rope, 0, 0.1, -0.7);
  bindB.rotation.x = Math.PI / 2;
  const mast = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), darkWood, 0, 0.48, 0.1);
  root.add(bindA, bindB, mast);
  return root;
}

function hullShape(width: number, length: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, length * 0.5);
  shape.quadraticCurveTo(width * 0.55, length * 0.28, width * 0.5, -length * 0.15);
  shape.lineTo(width * 0.38, -length * 0.5);
  shape.lineTo(-width * 0.38, -length * 0.5);
  shape.lineTo(-width * 0.5, -length * 0.15);
  shape.quadraticCurveTo(-width * 0.55, length * 0.28, 0, length * 0.5);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth * 0.35, 0);
  return geo;
}

function makeSpeedboat(): THREE.Group {
  const root = new THREE.Group();
  root.name = "hull";
  root.add(mesh(hullShape(1.35, 2.8, 0.38), speedHull, 0, 0.02, 0));
  root.add(mesh(new THREE.BoxGeometry(0.9, 0.08, 1.3), speedTrim, 0, 0.28, -0.15));
  const screen = mesh(new THREE.BoxGeometry(0.72, 0.32, 0.06), glass, 0, 0.48, 0.28);
  screen.rotation.x = -0.25;
  root.add(screen);
  return root;
}

function makeCatamaran(): THREE.Group {
  const root = new THREE.Group();
  root.name = "hull";
  const left = mesh(hullShape(0.55, 2.9, 0.28), catHull, -0.7, 0.02, 0);
  const right = mesh(hullShape(0.55, 2.9, 0.28), catHull, 0.7, 0.02, 0);
  const deck = mesh(new THREE.BoxGeometry(1.7, 0.08, 1.6), catDeck, 0, 0.28, 0);
  const cabin = mesh(new THREE.BoxGeometry(0.7, 0.32, 0.7), catDeck, 0, 0.48, -0.1);
  root.add(left, right, deck, cabin);
  return root;
}

export interface BoatView {
  root: THREE.Group;
  setParts: (parts: number) => void;
  spinProp: (dt: number, speed: number) => void;
}

export function createBoatView(level: number): BoatView {
  const root = new THREE.Group();
  const hull = level <= 0 ? makeRaft() : level === 1 ? makeSpeedboat() : makeCatamaran();
  const left = makePontoon(-1);
  const right = makePontoon(1);
  const foil = makeFoil();
  const motor = makeMotor();
  root.add(hull, left, right, foil, motor);

  const setParts = (parts: number) => {
    const flags = visiblePartFlags(parts);
    left.visible = flags.leftPontoon;
    right.visible = flags.rightPontoon;
    foil.visible = flags.hydrofoil;
    motor.visible = flags.motor;
  };
  setParts(0);

  return {
    root,
    setParts,
    spinProp: (dt: number, speed: number) => {
      const prop = motor.getObjectByName("propeller");
      if (prop && motor.visible) prop.rotation.z += dt * (8 + speed * 1.4);
    },
  };
}
