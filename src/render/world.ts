import * as THREE from "three";
import { LEVELS } from "../core/constants";
import type { CourseDef } from "../core/types";
import { waveHeight } from "../core/waves";

const waterVert = `
uniform float uTime;
uniform float uLevel;
varying vec3 vWorld;
varying float vWave;

float rampHeight(float z, float level) {
  float height = 0.0;
  float amp = 0.52 + level * 0.14;
  float r0 = level < 0.5 ? 28.0 : (level < 1.5 ? 36.0 : 42.0);
  float r1 = level < 0.5 ? 62.0 : (level < 1.5 ? 78.0 : 90.0);
  float r2 = level < 0.5 ? 98.0 : (level < 1.5 ? 124.0 : 140.0);
  float r3 = level < 0.5 ? 132.0 : (level < 1.5 ? 170.0 : 196.0);
  float r4 = level < 0.5 ? 9999.0 : (level < 1.5 ? 206.0 : 248.0);
  float d;
  d = z - r0; height += exp(-(d*d)/16.0) * amp;
  d = z - r1; height += exp(-(d*d)/16.0) * amp;
  d = z - r2; height += exp(-(d*d)/16.0) * amp;
  d = z - r3; height += exp(-(d*d)/16.0) * amp;
  d = z - r4; height += exp(-(d*d)/16.0) * amp;
  return height;
}

float waveH(float x, float z, float t, float level) {
  float amp = 0.09 + level * 0.085;
  float open = smoothstep(5.0, 14.0, z);
  float swell = sin(z * 0.13 + t * 1.15) * amp
    + sin(x * 0.21 + t * 0.72) * amp * 0.5
    + sin((x + z) * 0.08 + t * 0.95) * amp * 0.28;
  return (swell + rampHeight(z, level)) * open;
}

void main() {
  vec3 pos = position;
  vec4 world0 = modelMatrix * vec4(pos, 1.0);
  float h = waveH(world0.x, world0.z, uTime, uLevel);
  pos.y += h;
  vWave = h;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const waterFrag = `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSun;
varying vec3 vWorld;
varying float vWave;

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 2.2);
  float n = fract(sin(dot(floor(vWorld.xz * 2.4), vec2(12.9898, 78.233))) * 43758.5453);
  float sparkle = step(0.965, n) * (0.45 + 0.55 * sin(uTime * 7.0 + n * 18.0));
  float glitter = pow(max(0.0, sin(vWorld.x * 1.7 + uTime * 1.8) * cos(vWorld.z * 1.3 - uTime)), 18.0);
  vec3 color = mix(uDeep, uShallow, clamp(vWave * 1.4 + 0.45, 0.0, 1.0));
  color = mix(color, vec3(0.85, 0.95, 1.0), fres * 0.35);
  color += uSun * (sparkle * 0.7 + glitter * 0.55);
  gl_FragColor = vec4(color, 0.94);
}
`;

function lambert(color: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05 });
}

function addPalm(parent: THREE.Object3D, x: number, z: number, scale = 1): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.18 * scale, 2.4 * scale, 6), lambert(0x8a5a2b));
  trunk.position.set(x, 1.2 * scale, z);
  trunk.castShadow = true;
  parent.add(trunk);
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18 * scale, 1.5 * scale, 5), lambert(0x2f9d57));
    leaf.position.set(x, 2.45 * scale, z);
    leaf.rotation.z = 0.9;
    leaf.rotation.y = (i / 5) * Math.PI * 2;
    parent.add(leaf);
  }
}

export class WorldView {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly boatAnchor = new THREE.Group();
  waterMat: THREE.ShaderMaterial;
  water: THREE.Mesh;
  leftBand: THREE.Mesh;
  rightBand: THREE.Mesh;
  courseGroup = new THREE.Group();
  scenery = new THREE.Group();
  finishArch = new THREE.Group();
  splashPool: THREE.Mesh[] = [];
  sun: THREE.DirectionalLight;
  level = 0;
  time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.1, 520);
    this.camera.position.set(0, 3.5, -6.2);
    this.scene.fog = new THREE.Fog(0x9fd4c8, 110, 360);

    const hemi = new THREE.HemisphereLight(0xfff1d0, 0x1d6d86, 1.05);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff3d2, 1.35);
    this.sun.position.set(-18, 28, -8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 80;
    this.sun.shadow.camera.left = -24;
    this.sun.shadow.camera.right = 24;
    this.sun.shadow.camera.top = 24;
    this.sun.shadow.camera.bottom = -24;
    this.scene.add(this.sun);

    this.waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uLevel: { value: 0 },
        uDeep: { value: new THREE.Color(0x0d6f8c) },
        uShallow: { value: new THREE.Color(0x3ec6d0) },
        uSun: { value: new THREE.Color(0xfff1b0) },
      },
      vertexShader: waterVert,
      fragmentShader: waterFrag,
      transparent: true,
    });
    const waterGeo = new THREE.PlaneGeometry(90, 420, 72, 180);
    waterGeo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(waterGeo, this.waterMat);
    this.water.position.set(0, 0, 180);
    this.scene.add(this.water);

    this.buildSky();
    this.buildDock();
    this.leftBand = this.makeBand();
    this.rightBand = this.makeBand();
    this.scene.add(this.leftBand, this.rightBand, this.boatAnchor, this.courseGroup, this.scenery, this.finishArch);
    this.buildSplashes();
    this.resize();
  }

  private buildSky(): void {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(400, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          top: { value: new THREE.Color(0x7ec8e3) },
          horizon: { value: new THREE.Color(0xf7d9a0) },
        },
        vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 0.5 + 0.5, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.85)), 1.0); }`,
      }),
    );
    sky.name = "sky";
    this.scene.add(sky);
  }

  private buildDock(): void {
    const dock = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.42), lambert(i % 2 ? 0xc4894a : 0xb5783c));
      plank.position.set(0, 0.92, -1.6 + i * 0.46);
      plank.receiveShadow = true;
      dock.add(plank);
    }
    for (const x of [-1.7, 1.7]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8), lambert(0x6d4524));
      post.position.set(x, 0.3, 0.4);
      dock.add(post);
    }
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 3.4), lambert(0xd9a15b));
    ramp.position.set(0, 0.78, 2.3);
    ramp.rotation.x = -0.18;
    dock.add(ramp);

    const leftFork = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.3, 8), lambert(0x7a4a22));
    leftFork.position.set(-1.15, 1.85, -0.2);
    leftFork.rotation.z = 0.38;
    const rightFork = leftFork.clone();
    rightFork.position.x = 1.15;
    rightFork.rotation.z = -0.38;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.22), lambert(0x5a3418));
    grip.position.set(0, 1.05, -0.15);
    dock.add(leftFork, rightFork, grip);
    this.scene.add(dock);
  }

  private makeBand(): THREE.Mesh {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xf2d38a, roughness: 0.45 }),
    );
    band.castShadow = true;
    return band;
  }

  private buildSplashes(): void {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.0 });
    for (let i = 0; i < 18; i += 1) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mat.clone());
      drop.visible = false;
      this.scene.add(drop);
      this.splashPool.push(drop);
    }
  }

  setLevel(level: number, course: CourseDef): void {
    this.level = level;
    const info = LEVELS[level];
    this.waterMat.uniforms.uLevel.value = level;
    (this.scene.fog as THREE.Fog).color.setHex(info.fog);
    (this.scene.fog as THREE.Fog).near = 110;
    (this.scene.fog as THREE.Fog).far = 360;
    this.scene.background = new THREE.Color(info.skyHorizon);
    const sky = this.scene.getObjectByName("sky") as THREE.Mesh | undefined;
    if (sky && sky.material instanceof THREE.ShaderMaterial) {
      sky.material.uniforms.top.value.setHex(info.skyTop);
      sky.material.uniforms.horizon.value.setHex(info.skyHorizon);
    }
    this.rebuildScenery(level);
    this.rebuildCourse(course);
    this.rebuildFinish(course.finishZ);
  }

  private rebuildScenery(level: number): void {
    this.scenery.clear();
    const islandMat = lambert(level === 2 ? 0xd8c48a : 0x6fbf6a);
    for (let i = 0; i < 8; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const island = new THREE.Mesh(new THREE.SphereGeometry(4 + (i % 3), 10, 8), islandMat);
      island.scale.set(1.6, 0.38, 1.2);
      island.position.set(side * (16 + (i % 4) * 3), -0.6, 30 + i * 28);
      this.scenery.add(island);
      if (level < 2) addPalm(this.scenery, island.position.x * 0.92, island.position.z, 0.9 + (i % 3) * 0.15);
    }
    if (level === 1) {
      for (let i = 0; i < 10; i += 1) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + (i % 3) * 0.3), lambert(0x6d7278));
        rock.position.set((i % 2 === 0 ? -1 : 1) * (9 + (i % 4)), 0.1, 24 + i * 18);
        this.scenery.add(rock);
      }
    }
  }

  rebuildCourse(course: CourseDef): void {
    this.courseGroup.clear();
    for (const obstacle of course.obstacles) {
      if (obstacle.kind === "buoy") {
        const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.9, 10), lambert(0xff6b4a));
        buoy.position.set(obstacle.x, 0.35, obstacle.z);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lambert(0xfff1d0));
        cap.position.set(obstacle.x, 0.9, obstacle.z);
        this.courseGroup.add(buoy, cap);
      } else {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(obstacle.radius), lambert(0x5d656c));
        rock.position.set(obstacle.x, 0.15, obstacle.z);
        this.courseGroup.add(rock);
      }
    }
    for (const ring of course.rings) {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(ring.radius, 0.12, 8, 22),
        new THREE.MeshStandardMaterial({
          color: ring.hit ? 0x88aa88 : 0xffe066,
          emissive: ring.hit ? 0x113311 : 0xaa7700,
          roughness: 0.3,
        }),
      );
      torus.position.set(ring.x, 2.55, ring.z);
      torus.name = `ring-${ring.z}`;
      this.courseGroup.add(torus);
    }
    for (const pickup of course.pickups) {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.6, roughness: 0.25, emissive: 0x664400 }),
      );
      coin.rotation.x = Math.PI / 2;
      coin.position.set(pickup.x, 0.7, pickup.z);
      coin.visible = !pickup.taken;
      coin.name = `coin-${pickup.z}`;
      this.courseGroup.add(coin);
    }
  }

  private rebuildFinish(finishZ: number): void {
    this.finishArch.clear();
    const postMat = lambert(0xfff4d6);
    const left = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 8.4, 10), postMat);
    left.position.set(-6.2, 4.1, finishZ);
    const right = left.clone();
    right.position.x = 6.2;
    const top = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.38, 10, 28, Math.PI), lambert(0xff7a59));
    top.position.set(0, 8.3, finishZ);
    const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 8.4, 0.14), lambert(0xff7a59));
    stripeL.position.set(-6.2, 4.1, finishZ + 0.22);
    const stripeR = stripeL.clone();
    stripeR.position.x = 6.2;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#163844";
      ctx.fillRect(0, 0, 512, 128);
      ctx.fillStyle = "#ffe08a";
      ctx.font = "bold 72px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FINISH", 256, 86);
    }
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 1.9),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), side: THREE.DoubleSide }),
    );
    banner.position.set(0, 7.15, finishZ - 0.08);
    banner.rotation.y = Math.PI;
    this.finishArch.add(left, right, top, banner, stripeL, stripeR);
  }

  updateBands(boatX: number, boatY: number, boatZ: number, visible: boolean): void {
    this.leftBand.visible = visible;
    this.rightBand.visible = visible;
    if (!visible) return;
    this.placeBand(this.leftBand, -1.15, 2.55, -0.15, boatX - 0.35, boatY + 0.15, boatZ - 0.9);
    this.placeBand(this.rightBand, 1.15, 2.55, -0.15, boatX + 0.35, boatY + 0.15, boatZ - 0.9);
  }

  private placeBand(band: THREE.Mesh, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number): void {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    band.position.copy(start).add(end).multiplyScalar(0.5);
    band.scale.set(1, len, 1);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  burstSplash(x: number, y: number, z: number): void {
    let used = 0;
    for (const drop of this.splashPool) {
      if (drop.visible) continue;
      drop.visible = true;
      drop.position.set(x + (Math.random() - 0.5) * 0.8, y + 0.2, z + (Math.random() - 0.5) * 0.8);
      (drop.material as THREE.MeshBasicMaterial).opacity = 0.8;
      drop.userData.life = 0.45;
      drop.userData.vy = 1.4 + Math.random();
      used += 1;
      if (used >= 5) break;
    }
  }

  update(dt: number, time: number, course: CourseDef): void {
    this.time = time;
    this.waterMat.uniforms.uTime.value = time;
    for (const ring of course.rings) {
      const mesh = this.courseGroup.getObjectByName(`ring-${ring.z}`);
      if (mesh) {
        mesh.rotation.z += dt * 0.6;
        if (ring.hit && mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.material.color.setHex(0x88aa88);
          mesh.material.emissive.setHex(0x113311);
        }
      }
    }
    for (const pickup of course.pickups) {
      const mesh = this.courseGroup.getObjectByName(`coin-${pickup.z}`);
      if (mesh) {
        mesh.visible = !pickup.taken;
        mesh.rotation.z += dt * 2.4;
        mesh.position.y = 0.7 + Math.sin(time * 3 + pickup.z) * 0.12;
      }
    }
    for (const drop of this.splashPool) {
      if (!drop.visible) continue;
      drop.userData.life -= dt;
      drop.position.y += (drop.userData.vy as number) * dt;
      drop.userData.vy -= 6 * dt;
      (drop.material as THREE.MeshBasicMaterial).opacity = Math.max(0, drop.userData.life * 1.6);
      if (drop.userData.life <= 0) drop.visible = false;
    }
  }

  placeBoat(x: number, y: number, z: number, yaw: number, pitch: number): void {
    this.boatAnchor.position.set(x, y, z);
    this.boatAnchor.rotation.set(pitch, yaw, -yaw * 0.25);
  }

  followCamera(x: number, y: number, z: number, yaw: number, running: boolean, dt: number, snap = false): void {
    const portrait = this.camera.aspect < 0.8;
    const back = running ? (portrait ? 7.2 : 6.6) : portrait ? 5.1 : 4.6;
    const height = running ? (portrait ? 3.15 : 2.75) : portrait ? 2.55 : 2.25;
    const lookAhead = running ? 14 : 11;
    const desired = new THREE.Vector3(
      x - Math.sin(yaw) * 0.6,
      y + height,
      z - back,
    );
    if (snap) this.camera.position.copy(desired);
    else this.camera.position.lerp(desired, 1 - Math.exp(-dt * 5.0));
    const look = new THREE.Vector3(
      x + Math.sin(yaw) * 1.2,
      y + (running ? 0.55 : 0.35),
      z + lookAhead,
    );
    this.camera.lookAt(look);
    this.sun.position.set(x - 16, 26, z - 10);
    this.sun.target.position.set(x, 0, z + 8);
    this.sun.target.updateMatrixWorld();
  }

  waterAt(x: number, z: number): number {
    return waveHeight(x, z, this.time, this.level);
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
