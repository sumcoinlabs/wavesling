import {
  FINISH_BONUS,
  MAX_PULL,
  PARTS_PER_LEVEL,
  PICKUP_COINS,
  RING_COINS,
} from "../core/constants";
import { buildCourse, cloneCourse } from "../core/course";
import {
  boatFamilyName,
  courseName,
  currentParts,
  nextPartName,
  unlockNextCourse,
} from "../core/evolution";
import {
  createDockBody,
  dockAimPosition,
  launchBoat,
  pullPower,
  stepBoat,
} from "../core/physics";
import { browserStorage, loadSave, writeSave } from "../core/save";
import {
  applyCoinPack,
  applyRemoveAds,
  applyStarterPack,
  grantDoubleCoins,
  grantNitroFromAd,
  SHOP_ITEMS,
} from "../core/shop";
import type { BoatBody, CourseDef, RunInput, RunPhase, SaveData } from "../core/types";
import {
  boatCost,
  boatStats,
  canBuyBoat,
  coinsForRun,
  incomeCost,
  slingshotCost,
} from "../core/upgrades";
import { clamp } from "../core/waves";
import { GameAudio } from "../audio/sfx";
import { createBoatView, type BoatView } from "../render/boats";
import { WorldView } from "../render/world";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

export class Game {
  private world: WorldView;
  private audio = new GameAudio();
  private storage = browserStorage();
  private save: SaveData;
  private boat: BoatView;
  private course: CourseDef;
  private body: BoatBody = createDockBody();
  private phase: RunPhase = "dock";
  private input: RunInput = { steer: 0, pitch: 0, nitro: false };
  private keys = new Set<string>();
  private pointerAim = false;
  private pull = 0;
  private snapCamera = true;
  private lastTime = 0;
  private acc = 0;
  private simTime = 0;
  private lastCoins = 0;
  private doubled = false;
  private running = false;
  private holdSteer = 0;
  private holdPitch = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.world = new WorldView(canvas);
    this.save = loadSave(this.storage);
    this.audio.setMuted(this.save.mute);
    this.course = cloneCourse(buildCourse(this.save.currentLevel));
    this.boat = createBoatView(this.save.currentLevel);
    this.boat.root.scale.setScalar(1.28);
    this.world.boatAnchor.add(this.boat.root);
    this.world.setLevel(this.save.currentLevel, this.course);
    this.bindUi();
    this.bindInput(canvas);
    this.refreshHud();
    this.syncAgeModal();
    this.exposeDebug();
  }

  start(): void {
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private persist(): void {
    this.save = writeSave(this.storage, this.save);
  }

  private stats() {
    return boatStats(this.save.currentLevel, currentParts(this.save), this.save.slingshot, this.save.nitroLevel);
  }

  private bindUi(): void {
    el("age-under13").addEventListener("click", () => this.chooseAge("under13"));
    el("age-13plus").addEventListener("click", () => this.chooseAge("13plus"));
    el("btn-mute").addEventListener("click", () => this.toggleMute());
    el("btn-shop").addEventListener("click", () => this.toggleShop(true));
    el("btn-shop-close").addEventListener("click", () => this.toggleShop(false));
    el("btn-slingshot").addEventListener("click", () => this.buySlingshot());
    el("btn-boat").addEventListener("click", () => this.buyBoat());
    el("btn-income").addEventListener("click", () => this.buyIncome());
    el("btn-nitro-ad").addEventListener("click", () => this.watchNitroAd());
    el("btn-double-ad").addEventListener("click", () => this.watchDoubleAd());
    el("btn-continue").addEventListener("click", () => this.closeResults());
    el("btn-next-course").addEventListener("click", () => this.goNextCourse());
    el("btn-nitro").addEventListener("click", () => {
      this.input.nitro = true;
      this.audio.nitro();
    });

    this.holdButton("btn-left", () => {
      this.holdSteer = -1;
    }, () => {
      if (this.holdSteer < 0) this.holdSteer = 0;
    });
    this.holdButton("btn-right", () => {
      this.holdSteer = 1;
    }, () => {
      if (this.holdSteer > 0) this.holdSteer = 0;
    });
    this.holdButton("btn-up", () => {
      this.holdPitch = 1;
    }, () => {
      if (this.holdPitch > 0) this.holdPitch = 0;
    });
    this.holdButton("btn-down", () => {
      this.holdPitch = -1;
    }, () => {
      if (this.holdPitch < 0) this.holdPitch = 0;
    });

    document.querySelectorAll<HTMLButtonElement>("[data-shop]").forEach((button) => {
      button.addEventListener("click", () => this.buyShop(button.dataset.shop ?? ""));
    });
  }

  private holdButton(id: string, down: () => void, up: () => void): void {
    const node = el(id);
    node.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      down();
    });
    node.addEventListener("pointerup", up);
    node.addEventListener("pointerleave", up);
    node.addEventListener("pointercancel", up);
  }

  private bindInput(canvas: HTMLCanvasElement): void {
    window.addEventListener("resize", () => this.world.resize());
    window.addEventListener("keydown", (event) => {
      this.keys.add(event.key.toLowerCase());
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(event.key.toLowerCase()) || event.key.startsWith("Arrow")) {
        event.preventDefault();
      }
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("contextmenu", (event) => event.preventDefault());

    canvas.addEventListener("pointerdown", (event) => {
      void this.audio.unlock();
      if (this.phase !== "dock" && this.phase !== "aiming") return;
      if (this.save.ageGroup === null) return;
      this.pointerAim = true;
      this.phase = "aiming";
      canvas.setPointerCapture(event.pointerId);
      this.updatePullFromPointer(event);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (this.pointerAim) this.updatePullFromPointer(event);
      if (this.phase === "running") {
        const nx = (event.clientX / window.innerWidth) * 2 - 1;
        const ny = (event.clientY / window.innerHeight) * 2 - 1;
        this.input.steer = clamp(nx * 1.4, -1, 1);
        this.input.pitch = clamp(-ny * 1.1, -1, 1);
      }
    });
    const endAim = () => {
      if (!this.pointerAim) return;
      this.pointerAim = false;
      if (this.phase === "aiming") this.releaseLaunch();
    };
    canvas.addEventListener("pointerup", endAim);
    canvas.addEventListener("pointercancel", endAim);
  }

  private updatePullFromPointer(event: PointerEvent): void {
    const pullZ = clamp((event.clientY / window.innerHeight - 0.42) * 14, 0, MAX_PULL);
    const pullX = clamp(((event.clientX / window.innerWidth) * 2 - 1) * 1.4, -1.6, 1.6);
    this.pull = pullZ;
    const aim = dockAimPosition(pullX, pullZ);
    this.body.x = aim.x;
    this.body.y = aim.y;
    this.body.z = aim.z;
    this.audio.stretch(pullPower(this.pull));
  }

  private releaseLaunch(forcedPower?: number): void {
    const power = forcedPower ?? pullPower(this.pull);
    if (power < 0.12 && forcedPower === undefined) {
      this.resetDock();
      return;
    }
    this.course = cloneCourse(buildCourse(this.save.currentLevel));
    this.world.rebuildCourse(this.course);
    this.body = launchBoat(this.stats(), Math.max(power, 0.2), this.save.nitroLevel);
    this.phase = "running";
    this.snapCamera = true;
    this.simTime = 0;
    this.input = { steer: 0, pitch: 0.1, nitro: false };
    this.audio.launch();
    this.refreshHud();
  }

  private resetDock(): void {
    this.phase = "dock";
    this.snapCamera = true;
    this.pull = 0;
    this.body = createDockBody();
    this.course = cloneCourse(buildCourse(this.save.currentLevel));
    this.world.rebuildCourse(this.course);
    this.boat.setParts(currentParts(this.save));
    this.input = { steer: 0, pitch: 0, nitro: false };
    this.audio.setMotor(false, 0);
    this.refreshHud();
  }

  private frame(dt: number): void {
    this.acc += dt;
    this.readHeldInput();
    while (this.acc >= 1 / 60) {
      this.simTime += 1 / 60;
      this.stepSim(1 / 60);
      this.acc -= 1 / 60;
    }
    this.world.update(dt, this.simTime, this.course);
    this.boat.spinProp(dt, this.body.speed);
    this.world.placeBoat(this.body.x, this.body.y, this.body.z, this.body.yaw, this.body.pitch);
    this.world.updateBands(
      this.body.x,
      this.body.y,
      this.body.z,
      this.phase === "dock" || this.phase === "aiming",
    );
    this.world.followCamera(
      this.body.x,
      this.body.y,
      this.body.z,
      this.body.yaw,
      this.phase === "running" || this.phase === "ended",
      dt,
      this.snapCamera,
    );
    this.snapCamera = false;
    this.world.render();
    this.updateSpeedo();
  }

  private readHeldInput(): void {
    if (this.phase !== "running") return;
    let steer = this.holdSteer;
    let pitch = this.holdPitch;
    if (this.keys.has("a") || this.keys.has("arrowleft")) steer = -1;
    if (this.keys.has("d") || this.keys.has("arrowright")) steer = 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) pitch = 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) pitch = -1;
    if (steer !== 0) this.input.steer = steer;
    if (pitch !== 0) this.input.pitch = pitch;
    if (this.keys.has(" ") || this.keys.has("shift")) this.input.nitro = true;
  }

  private stepSim(dt: number): void {
    if (this.phase !== "running") return;
    const prevAir = this.body.airborne;
    const prevSkips = this.body.skips;
    const prevRings = this.body.ringsHit;
    const prevPickups = this.body.pickups;
    const prevSpeed = this.body.speed;
    stepBoat(this.body, this.stats(), this.input, this.course, this.simTime, dt, this.save.nitroLevel);
    this.input.nitro = false;
    if (this.body.skips > prevSkips) {
      this.audio.skip();
      this.world.burstSplash(this.body.x, this.body.y, this.body.z);
    } else if (prevAir && !this.body.airborne) {
      this.audio.splash(true);
      this.world.burstSplash(this.body.x, this.body.y, this.body.z);
    }
    if (this.body.ringsHit > prevRings) this.audio.ring();
    if (this.body.pickups > prevPickups) this.audio.coin();
    if (this.body.crashed && prevSpeed > 3) this.audio.crash();
    this.audio.setMotor(currentParts(this.save) >= 4, this.body.speed);
    if (this.body.stopped || this.body.finished) this.finishRun();
  }

  private finishRun(): void {
    this.phase = "ended";
    const earned = coinsForRun(
      this.body.distance,
      this.save.income,
      this.body.ringsHit,
      this.body.pickups,
      this.body.finished,
      FINISH_BONUS,
      RING_COINS,
      PICKUP_COINS,
    );
    this.lastCoins = earned;
    this.doubled = false;
    this.save.coins += earned;
    this.save.totalRuns += 1;
    const level = this.save.currentLevel;
    this.save.bestDistance[level] = Math.max(this.save.bestDistance[level], this.body.distance);
    this.persist();
    if (this.body.finished) this.audio.finish();
    this.audio.setMotor(false, 0);
    this.showResults(earned);
    this.refreshHud();
  }

  private showResults(earned: number): void {
    el("results-modal").classList.remove("hidden");
    el("results-title").textContent = this.body.finished ? "Finish arch cleared!" : "Run complete";
    el("results-copy").textContent = this.body.finished
      ? `You reached the ${courseName(this.save.currentLevel)} finish in ${this.body.distance.toFixed(0)} m.`
      : `You skimmed ${this.body.distance.toFixed(0)} m. Upgrade the boat and try again.`;
    el("results-coins").textContent = `+${earned} coins`;
    el("btn-double-ad").classList.toggle("hidden", this.save.adsRemoved);
    const canAdvance =
      this.body.finished && currentParts(this.save) >= PARTS_PER_LEVEL && this.save.currentLevel < 2;
    el("btn-next-course").classList.toggle("hidden", !canAdvance);
    if (this.body.finished && this.save.currentLevel === 2) {
      el("results-copy").textContent = "Open Ocean cleared! You are a WaveSling champion.";
    }
  }

  private closeResults(): void {
    el("results-modal").classList.add("hidden");
    this.resetDock();
  }

  private goNextCourse(): void {
    this.save = unlockNextCourse(this.save);
    this.persist();
    this.swapBoat();
    this.closeResults();
  }

  private swapBoat(): void {
    this.world.boatAnchor.remove(this.boat.root);
    this.boat = createBoatView(this.save.currentLevel);
    this.boat.root.scale.setScalar(1.28);
    this.world.boatAnchor.add(this.boat.root);
    this.course = cloneCourse(buildCourse(this.save.currentLevel));
    this.world.setLevel(this.save.currentLevel, this.course);
  }

  private chooseAge(group: "under13" | "13plus"): void {
    this.save.ageGroup = group;
    this.persist();
    this.syncAgeModal();
    void this.audio.unlock();
    this.audio.click();
  }

  private syncAgeModal(): void {
    el("age-modal").classList.toggle("hidden", this.save.ageGroup !== null);
  }

  private toggleMute(): void {
    this.save.mute = !this.save.mute;
    this.audio.setMuted(this.save.mute);
    this.persist();
    el("btn-mute").textContent = this.save.mute ? "🔇" : "🔊";
    this.audio.click();
  }

  private toggleShop(open: boolean): void {
    el("shop-drawer").classList.toggle("hidden", !open);
    this.audio.click();
  }

  private buySlingshot(): boolean {
    if (this.phase === "running") return false;
    const cost = slingshotCost(this.save);
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.save.slingshot += 1;
    this.persist();
    this.audio.buy();
    this.refreshHud();
    return true;
  }

  private buyBoat(): boolean {
    if (this.phase === "running" || !canBuyBoat(this.save)) return false;
    const cost = boatCost(this.save);
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.save.boatParts[this.save.currentLevel] += 1;
    this.persist();
    this.boat.setParts(currentParts(this.save));
    this.audio.buy();
    this.refreshHud();
    return true;
  }

  private buyIncome(): boolean {
    if (this.phase === "running") return false;
    const cost = incomeCost(this.save);
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.save.income += 1;
    this.persist();
    this.audio.buy();
    this.refreshHud();
    return true;
  }

  private watchNitroAd(): void {
    void this.playAd("Nitro Booster unlocked for this harbor.", () => {
      this.save = grantNitroFromAd(this.save);
      this.persist();
      this.refreshHud();
    });
  }

  private watchDoubleAd(): void {
    if (this.doubled) return;
    void this.playAd("Double coins granted.", () => {
      this.save = grantDoubleCoins(this.save, this.lastCoins);
      this.doubled = true;
      this.persist();
      el("results-coins").textContent = `+${this.lastCoins * 2} coins`;
      el("btn-double-ad").classList.add("hidden");
      this.refreshHud();
    });
  }

  private async playAd(doneCopy: string, onDone: () => void): Promise<void> {
    this.audio.click();
    if (this.save.adsRemoved) {
      onDone();
      return;
    }
    const modal = el("ad-modal");
    const timer = el("ad-timer");
    modal.classList.remove("hidden");
    el("ad-copy").textContent = "TEST Rewarded Ad playing… simulated countdown, not a real ad network.";
    for (let n = 2; n >= 1; n -= 1) {
      timer.textContent = String(n);
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    modal.classList.add("hidden");
    el("ad-copy").textContent = doneCopy;
    onDone();
  }

  private buyShop(id: string): void {
    const parentNote = this.save.ageGroup === "under13" ? " Ask a grown-up before any real store purchase." : "";
    const ok = window.confirm(`TEST purchase only. No real charge.${parentNote}`);
    if (!ok) return;
    if (id === "removeAds") this.save = applyRemoveAds(this.save);
    if (id === "starterPack") this.save = applyStarterPack(this.save);
    if (id === "coinsSmall") this.save = applyCoinPack(this.save, SHOP_ITEMS.coinsSmall.coins);
    if (id === "coinsMedium") this.save = applyCoinPack(this.save, SHOP_ITEMS.coinsMedium.coins);
    if (id === "coinsLarge") this.save = applyCoinPack(this.save, SHOP_ITEMS.coinsLarge.coins);
    this.persist();
    this.audio.buy();
    this.refreshHud();
  }

  private refreshHud(): void {
    const parts = currentParts(this.save);
    el("coin-count").textContent = String(this.save.coins);
    el("course-label").textContent = `${courseName(this.save.currentLevel)} · ${boatFamilyName(this.save.currentLevel)}`;
    el("best-pill").textContent = `Best ${this.save.bestDistance[this.save.currentLevel].toFixed(0)} m`;
    el("sling-level").textContent = `Lv ${this.save.slingshot}`;
    el("sling-cost").textContent = `${slingshotCost(this.save)} coins`;
    el("income-level").textContent = `Lv ${this.save.income}`;
    el("income-cost").textContent = `${incomeCost(this.save)} coins`;
    const next = nextPartName(parts);
    el("boat-level").textContent = next ? `${parts} / 4 · ${next}` : "4 / 4 · Ready";
    el("boat-cost").textContent = canBuyBoat(this.save) ? `${boatCost(this.save)} coins` : "MAX";
    (el("btn-boat") as HTMLButtonElement).disabled = !canBuyBoat(this.save);
    el("btn-mute").textContent = this.save.mute ? "🔇" : "🔊";
    const docked = this.phase === "dock" || this.phase === "aiming";
    el("upgrade-bar").classList.toggle("hidden", !docked);
    el("run-controls").classList.toggle("hidden", this.phase !== "running");
    el("speedo").classList.toggle("hidden", this.phase !== "running");
    el("hint").classList.toggle("hidden", this.phase === "running" || this.phase === "ended");
    el("btn-nitro").classList.toggle("hidden", this.save.nitroLevel <= 0);
    this.boat.setParts(parts);
  }

  private updateSpeedo(): void {
    if (this.phase !== "running") return;
    const knots = Math.round(this.body.speed * 2.1);
    el("speedo-value").textContent = String(knots);
    el("speedo-fill").style.width = `${clamp(this.body.speed / 28, 0, 1) * 100}%`;
    el("distance-readout").textContent = `${this.body.distance.toFixed(0)} m`;
  }

  private exposeDebug(): void {
    window.__WS = {
      ready: true,
      skipAge: (group = "13plus") => this.chooseAge(group),
      getState: () => ({
        phase: this.phase,
        coins: this.save.coins,
        parts: currentParts(this.save),
        slingshot: this.save.slingshot,
        income: this.save.income,
        level: this.save.currentLevel,
        distance: this.body.distance,
        speed: this.body.speed,
        finished: this.body.finished,
        ageGroup: this.save.ageGroup,
        nitroLevel: this.save.nitroLevel,
      }),
      buyBoat: () => this.buyBoat(),
      buySlingshot: () => this.buySlingshot(),
      launch: (power = 1) => {
        if (this.save.ageGroup === null) this.chooseAge("13plus");
        if (this.phase !== "dock" && this.phase !== "aiming") return false;
        this.releaseLaunch(power);
        return true;
      },
      setInput: (steer, pitch, nitro = false) => {
        this.input.steer = steer;
        this.input.pitch = pitch;
        this.input.nitro = nitro;
      },
      grantCoins: (amount: number) => {
        this.save.coins += amount;
        this.persist();
        this.refreshHud();
      },
    };
  }
}
