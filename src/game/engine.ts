import { crazyGamesSdk } from './crazygamesSdk';
import {
  BIOME_ORDER,
  BIOMES,
  CODEX_ARTIFACTS,
  computePlayerBonuses,
  ComputedBonuses,
} from './data';
import { clamp, lerp } from './format';
import { getTranslations } from './i18n';
import { soundEngine } from './soundEngine';
import { BiomeDef, BiomeId, CrateId, RunPhase, RunStats, SaveState } from './types';

export const SHAFT_HALF_WIDTH = 264;
const COLS = 8;
const BLOCK_W = 62;
const BLOCK_H = 48;
const BLOCK_GAP = 3;
const GRID_OFFSET_X = -(COLS * (BLOCK_W + BLOCK_GAP) - BLOCK_GAP) / 2;
const SHAFT_TOP_Y = 76;
const PIXELS_PER_METER = 24;

type BlockKind = 'soft_rock' | 'hard_rock' | 'ore_gold' | 'ore_shard' | 'crate' | 'keg' | 'hazard';

interface Block {
  active: boolean;
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  biomeId: BiomeId;
  hp: number;
  maxHp: number;
  goldValue: number;
  shardValue: number;
  hitFlash: number;
  seed: number;
}

interface LootDrop {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'gold' | 'shard' | 'crate';
  amount: number;
  crateType?: CrateId;
  age: number;
  magnetized: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  rot: number;
  vRot: number;
  shape: 'chunk' | 'spark' | 'ring';
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface EngineCallbacks {
  onStatsChange: (stats: RunStats) => void;
  onBankLoot: (payload: {
    gold: number;
    shards: number;
    crates: Record<CrateId, number>;
    maxDepth: number;
    newCodexId: string | null;
    outcome: 'extracted' | 'salvaged' | 'rescued';
  }) => void;
}

export class QuarryEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private saveState: SaveState;
  private bonuses: ComputedBonuses;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;

  private viewW = 900;
  private viewH = 700;
  private dpr = 1;

  // Camera
  private camY = -95;
  private targetCamY = -95;
  private shakeTime = 0;
  private shakeMag = 0;
  private hitStopTimer = 0;

  // Core / Hammer physics
  private phase: RunPhase = 'READY';
  private coreX = 0;
  private coreY = 22;
  private coreVx = 0;
  private coreVy = 0;
  private readonly coreRadius = 18;
  private coreRot = 0;
  private squashX = 1;
  private squashY = 1;

  // Input state
  private aimAngle = 0; // -0.78 to +0.78 radians
  private steerInput = 0; // -1 to +1
  private keysHeld = new Set<string>();
  private pointerAimActive = false;
  private pointerWorldX = 0;
  private pointerWorldY = 0;

  // Run telemetry
  private runGold = 0;
  private runShards = 0;
  private runCrates = 0;
  private pendingCrates: Record<CrateId, number> = { wooden: 0, brass: 0, royal: 0 };
  private runLootCount = 0;
  private runDepthMeters = 0;
  private maxRunDepthMeters = 0;
  private timeRemaining = 85;
  private maxTime = 85;
  private instability = 0;
  private slamCooldownTimer = 0;
  private readonly slamCooldownMax = 2.4;
  private collapseTimer = 5.0;
  private blocksBroken = 0;
  private newCodexId: string | null = null;
  private lastOutcome: 'extracted' | 'salvaged' | 'rescued' | null = null;
  private hazardTickCooldown = 0;
  private rumbleCooldown = 0;
  private collapseDebrisTimer = 0;
  private lastHudPushMs = 0;
  private ambientTime = 0;

  // World & Pooled entities
  private blocks: Block[] = [];
  private generatedUpToRow = 0;
  private lootPool: LootDrop[] = [];
  private particlePool: Particle[] = [];
  private textPool: FloatingText[] = [];
  private shockwaves: Shockwave[] = [];

  constructor(canvas: HTMLCanvasElement, initialSave: SaveState, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.saveState = initialSave;
    this.bonuses = computePlayerBonuses(initialSave);
    this.callbacks = callbacks;

    this.initPools();
    this.resize();
    this.prepareNewRun();
  }

  private initPools(): void {
    this.lootPool = Array.from({ length: 100 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      kind: 'gold',
      amount: 0,
      age: 0,
      magnetized: false,
    }));

    this.particlePool = Array.from({ length: 280 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: '#D97706',
      alpha: 1,
      life: 0,
      maxLife: 1,
      gravity: 400,
      rot: 0,
      vRot: 0,
      shape: 'chunk',
    }));

    this.textPool = Array.from({ length: 48 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -35,
      text: '',
      color: '#FDE68A',
      life: 0,
      maxLife: 0.9,
      scale: 1,
    }));

    this.shockwaves = Array.from({ length: 6 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 120,
      alpha: 1,
    }));
  }

  public syncSaveState(save: SaveState): void {
    const prevBiome = this.saveState.selectedBiome;
    this.saveState = save;
    this.bonuses = computePlayerBonuses(save);
    soundEngine.setMuted(save.settings.muted);

    if (this.phase === 'READY') {
      this.maxTime = this.bonuses.runTimeSeconds;
      this.timeRemaining = this.maxTime;
      if (prevBiome !== save.selectedBiome) {
        this.rebuildShaft();
      }
      this.pushStats(true);
    }
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(360, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const loop = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.step(rawDt, now);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    crazyGamesSdk.onGameplayStop();
  }

  public prepareNewRun(): void {
    this.phase = 'READY';
    this.coreX = 0;
    this.coreY = 22;
    this.coreVx = 0;
    this.coreVy = 0;
    this.coreRot = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.aimAngle = 0;

    this.runGold = 0;
    this.runShards = 0;
    this.runCrates = 0;
    this.pendingCrates = { wooden: 0, brass: 0, royal: 0 };
    this.runLootCount = 0;
    this.runDepthMeters = BIOMES[this.saveState.selectedBiome].startDepthMeters;
    this.maxRunDepthMeters = this.runDepthMeters;
    this.maxTime = this.bonuses.runTimeSeconds;
    this.timeRemaining = this.maxTime;
    this.instability = 0;
    this.slamCooldownTimer = 0;
    this.collapseTimer = 5.0;
    this.blocksBroken = 0;
    this.newCodexId = null;
    this.lastOutcome = null;

    this.camY = -125;
    this.targetCamY = -125;
    this.hitStopTimer = 0;
    this.shakeTime = 0;

    for (const item of this.lootPool) item.active = false;
    for (const p of this.particlePool) p.active = false;
    for (const t of this.textPool) t.active = false;
    for (const s of this.shockwaves) s.active = false;

    this.rebuildShaft();
    this.pushStats(true);
  }

  private getBiomeAtRow(row: number): BiomeDef {
    const baseStart = BIOMES[this.saveState.selectedBiome].startDepthMeters;
    const depthMeters = baseStart + (row * (BLOCK_H + BLOCK_GAP)) / PIXELS_PER_METER;
    let chosen = BIOMES.sandstone;
    for (const id of BIOME_ORDER) {
      if (depthMeters >= BIOMES[id].unlockDepth) {
        chosen = BIOMES[id];
      }
    }
    return chosen;
  }

  private rebuildShaft(): void {
    this.blocks = [];
    this.generatedUpToRow = 0;
    const maxRows = Math.ceil((this.bonuses.maxDepthMeters * PIXELS_PER_METER) / (BLOCK_H + BLOCK_GAP)) + 16;
    this.generateRows(maxRows);
  }

  private generateRows(targetRowCount: number): void {
    for (let r = this.generatedUpToRow; r < targetRowCount; r++) {
      const biome = this.getBiomeAtRow(r);
      const y = SHAFT_TOP_Y + r * (BLOCK_H + BLOCK_GAP);
      const depthFactor = 1 + r * 0.115;
      const baseHp = 23 * biome.hardnessMultiplier * Math.pow(depthFactor, 0.78);

      // Carve subtle organic entry notch on row 0
      for (let c = 0; c < COLS; c++) {
        if (r === 0 && (c === 3 || c === 4) && Math.random() < 0.45) {
          continue;
        }
        // Occasional natural cavern pockets deeper down
        if (r > 2 && Math.random() < 0.14) {
          continue;
        }

        const x = GRID_OFFSET_X + c * (BLOCK_W + BLOCK_GAP);
        const roll = Math.random();
        let kind: BlockKind = 'soft_rock';
        let hpMult = 1.0;
        let goldValue = Math.round((4 + r * 1.15) * biome.valueMultiplier);
        let shardValue = 0;

        if (r >= 2 && roll < 0.105) {
          kind = 'hazard';
          hpMult = 1.4;
          goldValue = Math.round(goldValue * 1.2);
          shardValue = 1;
        } else if (roll < 0.16) {
          kind = 'keg';
          hpMult = 0.55;
          goldValue = Math.round(goldValue * 0.8);
        } else if (roll < 0.195) {
          kind = 'crate';
          hpMult = 0.9;
          goldValue = Math.round(goldValue * 1.5);
          shardValue = 2;
        } else if (roll < 0.31) {
          kind = 'ore_shard';
          hpMult = 1.2;
          goldValue = Math.round(goldValue * 1.35);
          shardValue = r > 18 ? 3 : r > 8 ? 2 : 1;
        } else if (roll < 0.49) {
          kind = 'ore_gold';
          hpMult = 1.1;
          goldValue = Math.round(goldValue * 2.4);
        } else if (roll < 0.73) {
          kind = 'hard_rock';
          hpMult = 1.9;
          goldValue = Math.round(goldValue * 1.5);
        }

        const hp = Math.max(12, Math.round(baseHp * hpMult));
        this.blocks.push({
          active: true,
          row: r,
          col: c,
          x,
          y,
          w: BLOCK_W,
          h: BLOCK_H,
          kind,
          biomeId: biome.id,
          hp,
          maxHp: hp,
          goldValue,
          shardValue,
          hitFlash: 0,
          seed: Math.random() * 1000,
        });
      }
    }
    this.generatedUpToRow = targetRowCount;
  }

  // --- Controls API ---
  public setKey(code: string, down: boolean): void {
    if (down) {
      soundEngine.unlock();
      this.keysHeld.add(code);
      if (code === 'Space' || code === 'ArrowDown' || code === 'KeyS') {
        if (this.phase === 'READY') {
          this.launchCore();
        } else if (this.phase === 'DIVING' && code === 'Space') {
          this.triggerSlam();
        }
      }
      if ((code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') && this.phase === 'DIVING') {
        this.triggerExtract();
      }
    } else {
      this.keysHeld.delete(code);
    }
  }

  public setTouchSteer(axisX: number): void {
    this.steerInput = clamp(axisX, -1, 1);
    if (this.phase === 'READY') {
      this.aimAngle = clamp(axisX * 0.78, -0.78, 0.78);
    }
  }

  public handlePointerMove(clientX: number, clientY: number): void {
    const world = this.screenToWorld(clientX, clientY);
    this.pointerWorldX = world.x;
    this.pointerWorldY = world.y;
    this.pointerAimActive = true;

    if (this.phase === 'READY') {
      const dx = world.x - 0;
      const dy = Math.max(40, world.y - 0);
      this.aimAngle = clamp(Math.atan2(dx, dy), -0.78, 0.78);
    }
  }

  public handlePointerDown(clientX: number, clientY: number): void {
    soundEngine.unlock();
    const world = this.screenToWorld(clientX, clientY);
    this.pointerWorldX = world.x;
    this.pointerWorldY = world.y;
    this.pointerAimActive = true;

    if (this.phase === 'READY') {
      const dx = world.x - 0;
      const dy = Math.max(40, world.y - 0);
      this.aimAngle = clamp(Math.atan2(dx, dy), -0.78, 0.78);
      this.launchCore();
    } else if (this.phase === 'DIVING') {
      this.triggerSlam();
    }
  }

  public handlePointerLeave(): void {
    this.pointerAimActive = false;
  }

  public launchCore(): void {
    if (this.phase !== 'READY') return;
    soundEngine.unlock();
    soundEngine.playLaunch();
    crazyGamesSdk.onGameplayStart();

    this.phase = 'DIVING';
    const launchSpeed = 590;
    this.coreVx = Math.sin(this.aimAngle) * launchSpeed;
    this.coreVy = Math.cos(this.aimAngle) * launchSpeed;
    this.squashX = 0.82;
    this.squashY = 1.24;
    this.pushStats(true);
  }

  public triggerSlam(): void {
    if (this.phase !== 'DIVING') return;
    if (this.slamCooldownTimer > 0) return;

    soundEngine.unlock();
    soundEngine.playSlam();
    this.slamCooldownTimer = this.slamCooldownMax;

    // Velocity pulse downward + squash
    this.coreVy = Math.max(this.coreVy + 380, 480);
    this.squashX = 1.35;
    this.squashY = 0.72;
    this.hitStopTimer = 0.042;
    this.addShake(0.24, 9);
    this.instability = Math.min(100, this.instability + 6.5 * this.bonuses.instabilityDampen);

    const blastRadius = 115 + this.bonuses.magnetRadiusPx * 0.25;
    this.spawnShockwave(this.coreX, this.coreY, blastRadius);

    // Damage all nearby blocks and disarm hazards safely
    const slamDmg = this.bonuses.impactDamage * 1.85;
    for (const block of this.blocks) {
      if (!block.active) continue;
      const cx = block.x + block.w / 2;
      const cy = block.y + block.h / 2;
      const dist = Math.hypot(cx - this.coreX, cy - this.coreY);
      if (dist <= blastRadius + 24) {
        this.damageBlock(block, slamDmg, true);
      }
    }

    // Magnetize all loot in wide radius
    const pullRange = this.bonuses.magnetRadiusPx * 2.1;
    for (const drop of this.lootPool) {
      if (!drop.active) continue;
      const dist = Math.hypot(drop.x - this.coreX, drop.y - this.coreY);
      if (dist <= pullRange) {
        drop.magnetized = true;
      }
    }

    this.pushStats(true);
  }

  public triggerExtract(): void {
    if (this.phase !== 'DIVING' || this.runLootCount < 1) return;
    soundEngine.unlock();
    this.phase = 'EXTRACTING';
    this.coreVx = 0;
    this.coreVy = -680;
    // Magnetize nearby drops on extraction
    for (const drop of this.lootPool) {
      if (!drop.active) continue;
      if (Math.hypot(drop.x - this.coreX, drop.y - this.coreY) <= this.bonuses.magnetRadiusPx * 2.2) {
        drop.magnetized = true;
      }
    }
    this.pushStats(true);
  }

  public resolveCollapseSalvage(): void {
    if (this.phase !== 'COLLAPSE') return;
    // Keep 25% salvage so collapses never feel punishingly empty
    const salvageGold = Math.floor(this.runGold * 0.25);
    const salvageShards = Math.floor(this.runShards * 0.25);
    this.finishRunWithOutcome(salvageGold, salvageShards, { wooden: 0, brass: 0, royal: 0 }, null, 'salvaged');
  }

  public resolveCollapseRescue(): void {
    if (this.phase !== 'COLLAPSE') return;
    this.finishRunWithOutcome(
      this.runGold,
      this.runShards,
      this.pendingCrates,
      this.newCodexId,
      'rescued'
    );
  }

  private finishRunWithOutcome(
    gold: number,
    shards: number,
    crates: Record<CrateId, number>,
    codexId: string | null,
    outcome: 'extracted' | 'salvaged' | 'rescued'
  ): void {
    crazyGamesSdk.onGameplayStop();
    if (outcome === 'extracted' || outcome === 'rescued') {
      soundEngine.playExtractSuccess();
      if (gold >= 200 || codexId) {
        crazyGamesSdk.onHappyMoment();
      }
    }
    this.phase = 'SUMMARY';
    this.lastOutcome = outcome;
    this.runGold = gold;
    this.runShards = shards;
    this.callbacks.onBankLoot({
      gold,
      shards,
      crates,
      maxDepth: Math.round(this.maxRunDepthMeters),
      newCodexId: codexId,
      outcome,
    });
    this.pushStats(true);
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const scale = this.getRenderScale();
    const worldX = (sx - this.viewW / 2) / scale;
    const worldY = (sy - this.viewH * 0.34) / scale + this.camY;
    return { x: worldX, y: worldY };
  }

  private getRenderScale(): number {
    // Fit 560px shaft cleanly inside mobile portrait or desktop viewport
    const maxShaftWidth = 610;
    if (this.viewW < 640) {
      return Math.min(1.05, this.viewW / maxShaftWidth);
    }
    return clamp(this.viewW / 760, 0.85, 1.28);
  }

  private addShake(duration: number, mag: number): void {
    if (!this.saveState.settings.screenShake) return;
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private step(rawDt: number, nowMs: number): void {
    this.ambientTime += rawDt;

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      if (this.shakeTime > 0) this.shakeTime -= rawDt;
      return;
    }

    this.accumulator += rawDt;
    while (this.accumulator >= this.fixedDt) {
      this.fixedUpdate(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    if (nowMs - this.lastHudPushMs >= 75) {
      this.pushStats(false);
      this.lastHudPushMs = nowMs;
    }
  }

  private fixedUpdate(dt: number): void {
    // Smooth squash recovery
    this.squashX = lerp(this.squashX, 1, 12 * dt);
    this.squashY = lerp(this.squashY, 1, 12 * dt);
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeMag = 0;
    }
    if (this.hazardTickCooldown > 0) {
      this.hazardTickCooldown = Math.max(0, this.hazardTickCooldown - dt);
    }

    // Keyboard steering
    let kbSteer = 0;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) kbSteer -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) kbSteer += 1;

    if (this.phase === 'READY') {
      if (kbSteer !== 0) {
        this.aimAngle = clamp(this.aimAngle + kbSteer * 1.45 * dt, -0.78, 0.78);
      }
      this.coreX = Math.sin(this.aimAngle) * 28;
      this.coreY = Math.cos(this.aimAngle) * 28;
      this.coreRot = -this.aimAngle * 0.6;
      this.targetCamY = -95;
      this.camY = lerp(this.camY, this.targetCamY, 7 * dt);
      this.updateParticles(dt);
      return;
    }

    if (this.phase === 'COLLAPSE') {
      this.collapseTimer = Math.max(0, this.collapseTimer - dt);
      this.updateParticles(dt);
      if (this.collapseTimer <= 0) {
        this.resolveCollapseSalvage();
      }
      return;
    }

    if (this.phase === 'SUMMARY') {
      this.updateParticles(dt);
      return;
    }

    if (this.phase === 'EXTRACTING') {
      const dx = 0 - this.coreX;
      const dy = 22 - this.coreY;
      const dist = Math.hypot(dx, dy);
      const reelSpeed = 980;
      if (dist <= reelSpeed * dt + 8) {
        this.coreX = 0;
        this.coreY = 22;
        this.finishRunWithOutcome(
          this.runGold,
          this.runShards,
          this.pendingCrates,
          this.newCodexId,
          'extracted'
        );
        return;
      }
      this.coreX += (dx / dist) * reelSpeed * dt;
      this.coreY += (dy / dist) * reelSpeed * dt;
      this.coreRot += 14 * dt;
      this.targetCamY = Math.max(-95, this.coreY - 40);
      this.camY = lerp(this.camY, this.targetCamY, 10 * dt);
      this.updateLootDrops(dt);
      this.updateParticles(dt);
      return;
    }

    // --- DIVING PHASE ---
    if (this.slamCooldownTimer > 0) {
      this.slamCooldownTimer = Math.max(0, this.slamCooldownTimer - dt);
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    const depthRatio = clamp(this.runDepthMeters / Math.max(55, this.bonuses.maxDepthMeters), 0, 1.3);
    const passiveInstabilityRate = (1.55 + depthRatio * 2.5) * this.bonuses.instabilityDampen;
    this.instability = Math.min(100, this.instability + passiveInstabilityRate * dt);

    const urgency = this.getCollapseUrgency();
    if (urgency > 0) {
      this.rumbleCooldown -= dt;
      if (this.rumbleCooldown <= 0) {
        soundEngine.playCollapseRumble(urgency);
        this.rumbleCooldown = lerp(0.95, 0.38, urgency);
      }

      this.collapseDebrisTimer -= dt;
      if (this.collapseDebrisTimer <= 0) {
        const biome = this.getActiveBiomeForCamera();
        const count = urgency > 0.65 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const rx = (Math.random() - 0.5) * (SHAFT_HALF_WIDTH * 1.9);
          const ry = this.camY - 210 - Math.random() * 40;
          this.spawnCeilingPebble(rx, ry, urgency > 0.6 ? '#FCA5A5' : biome.rockPrimary);
        }
        this.collapseDebrisTimer = lerp(0.18, 0.045, urgency);
      }

      if (this.shakeTime <= 0.03) {
        this.addShake(0.1, 1.0 + urgency * 3.8);
      }
    }

    if (this.timeRemaining <= 0 || this.instability >= 100) {
      this.phase = 'COLLAPSE';
      this.collapseTimer = 5.0;
      soundEngine.playHazardWarning();
      crazyGamesSdk.onGameplayStop();
      this.pushStats(true);
      return;
    }

    // Active horizontal steering (keyboard, touch pad, or mouse pointer follow)
    let activeSteer = kbSteer !== 0 ? kbSteer : this.steerInput;
    if (activeSteer === 0 && this.pointerAimActive) {
      const diffX = this.pointerWorldX - this.coreX;
      if (Math.abs(diffX) > 12) {
        activeSteer = clamp(diffX / 110, -1, 1);
      }
    }

    // Core forces: gravity + steering + subtle air drag
    this.coreVy += 560 * dt;
    this.coreVx += activeSteer * 1450 * dt;
    this.coreVx *= Math.pow(0.92, dt * 60);
    this.coreVy *= Math.pow(0.992, dt * 60);

    // Clamp speeds
    this.coreVx = clamp(this.coreVx, -680, 680);
    this.coreVy = clamp(this.coreVy, -760, 820);

    // Tether spring limit at max reach
    const maxCablePx = this.bonuses.maxDepthMeters * PIXELS_PER_METER + 40;
    const cableLen = Math.hypot(this.coreX, this.coreY);
    if (cableLen > maxCablePx) {
      const nx = this.coreX / cableLen;
      const ny = this.coreY / cableLen;
      const over = cableLen - maxCablePx;
      // Elastic brass cable rebound upward
      this.coreVx -= nx * over * 18 * dt;
      this.coreVy -= ny * over * 26 * dt;
      if (this.coreVy > 0) {
        this.coreVy *= 0.72;
      }
    }

    // Move & collide
    this.coreX += this.coreVx * dt;
    this.coreY += this.coreVy * dt;
    this.coreRot += this.coreVx * 0.012 * dt;

    // Shaft wall bounces
    const leftWall = -SHAFT_HALF_WIDTH + this.coreRadius;
    const rightWall = SHAFT_HALF_WIDTH - this.coreRadius;
    if (this.coreX < leftWall) {
      this.coreX = leftWall;
      this.coreVx = Math.abs(this.coreVx) * 0.75 + 60;
      this.squashX = 0.78;
      this.squashY = 1.22;
      soundEngine.playRockHit(false, 1.2);
    } else if (this.coreX > rightWall) {
      this.coreX = rightWall;
      this.coreVx = -Math.abs(this.coreVx) * 0.75 - 60;
      this.squashX = 0.78;
      this.squashY = 1.22;
      soundEngine.playRockHit(false, 1.2);
    }

    // Ceiling bounce back into shaft
    if (this.coreY < 16) {
      this.coreY = 16;
      this.coreVy = Math.abs(this.coreVy) * 0.6 + 120;
    }

    // Block collisions
    this.handleBlockCollisions();

    // Update depth telemetry
    const baseDepth = BIOMES[this.saveState.selectedBiome].startDepthMeters;
    this.runDepthMeters = Math.max(baseDepth, baseDepth + Math.max(0, this.coreY - SHAFT_TOP_Y) / PIXELS_PER_METER);
    this.maxRunDepthMeters = Math.max(this.maxRunDepthMeters, this.runDepthMeters);

    // Ensure rows exist ahead of camera
    const deepestNeededRow = Math.ceil((this.coreY + 600 - SHAFT_TOP_Y) / (BLOCK_H + BLOCK_GAP));
    if (deepestNeededRow > this.generatedUpToRow) {
      this.generateRows(deepestNeededRow + 8);
    }

    // Camera follows core smoothly
    this.targetCamY = Math.max(-70, this.coreY - 40);
    this.camY = lerp(this.camY, this.targetCamY, 7.5 * dt);

    this.updateLootDrops(dt);
    this.updateParticles(dt);
  }

  private handleBlockCollisions(): void {
    const r = this.coreRadius;
    for (const block of this.blocks) {
      if (!block.active) continue;
      if (block.hitFlash > 0) block.hitFlash = Math.max(0, block.hitFlash - 0.08);

      // Broadphase Y check
      if (block.y > this.coreY + r + 10 || block.y + block.h < this.coreY - r - 10) {
        continue;
      }

      const closestX = clamp(this.coreX, block.x, block.x + block.w);
      const closestY = clamp(this.coreY, block.y, block.y + block.h);
      const dx = this.coreX - closestX;
      const dy = this.coreY - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq <= r * r) {
        const speed = Math.hypot(this.coreVx, this.coreVy);
        const speedMult = clamp(0.7 + speed / 520, 0.7, 2.2);
        const dmg = this.bonuses.impactDamage * speedMult;

        const broke = this.damageBlock(block, dmg, false);

        // Collision response
        const overlapX = this.coreX - (block.x + block.w / 2);
        const overlapY = this.coreY - (block.y + block.h / 2);
        const normX = overlapX / (block.w / 2);
        const normY = overlapY / (block.h / 2);

        if (!broke) {
          // Deflect cleanly off unbroken stone
          if (Math.abs(normX) > Math.abs(normY)) {
            this.coreX = normX > 0 ? block.x + block.w + r + 1 : block.x - r - 1;
            this.coreVx = -this.coreVx * 0.78 + (normX > 0 ? 75 : -75);
          } else {
            this.coreY = normY > 0 ? block.y + block.h + r + 1 : block.y - r - 1;
            this.coreVy = -this.coreVy * 0.72 + (normY > 0 ? 90 : -150);
          }
          this.squashX = 1.24;
          this.squashY = 0.78;
          this.addShake(0.09, 3.2);
        } else {
          // Momentum punch-through with slight damping
          this.coreVx *= 0.88;
          this.coreVy *= 0.88;
          this.squashX = 1.18;
          this.squashY = 0.84;
        }
        break;
      }
    }
  }

  private damageBlock(block: Block, amount: number, fromBlast: boolean): boolean {
    if (!block.active) return false;
    block.hp -= amount;
    block.hitFlash = 1;

    const biome = BIOMES[block.biomeId];
    const cx = block.x + block.w / 2;
    const cy = block.y + block.h / 2;

    if (block.kind === 'hazard' && !fromBlast && this.hazardTickCooldown <= 0) {
      this.hazardTickCooldown = 0.45;
      const spike = 16 * this.bonuses.instabilityDampen;
      this.instability = Math.min(100, this.instability + spike);
      soundEngine.playHazardWarning();
      const t = getTranslations(this.saveState.settings.language);
      this.spawnText(cx, cy - 12, `+${Math.round(spike)}% ${t.engine.tremor}`, '#FCA5A5', 1.0);
      this.addShake(0.18, 7);
    }

    if (block.hp > 0) {
      soundEngine.playRockHit(false, biome.hardnessMultiplier);
      this.spawnDebris(cx, cy, biome.rockPrimary, 4);
      return false;
    }

    // Block shattered!
    block.active = false;
    this.blocksBroken += 1;
    const breakStress = (block.kind === 'hard_rock' ? 1.5 : 0.95) * this.bonuses.instabilityDampen;
    this.instability = Math.min(100, this.instability + breakStress);
    soundEngine.playRockHit(true, biome.hardnessMultiplier);

    if (!fromBlast) {
      this.hitStopTimer = 0.022;
      this.addShake(0.11, 4.5);
    }

    const chipColor =
      block.kind === 'ore_gold'
        ? '#F59E0B'
        : block.kind === 'ore_shard'
          ? biome.veinAccent
          : block.kind === 'crate'
            ? '#D97706'
            : biome.rockPrimary;
    this.spawnDebris(cx, cy, chipColor, 10);

    // Spawn loot pickups
    const scaledGold = Math.max(1, Math.round(block.goldValue * this.bonuses.goldMultiplier));
    const nuggetCount = block.kind === 'ore_gold' ? 3 : block.kind === 'crate' ? 2 : 1;
    const goldPerNugget = Math.max(1, Math.round(scaledGold / nuggetCount));

    for (let i = 0; i < nuggetCount; i++) {
      this.spawnLoot(cx, cy, 'gold', goldPerNugget);
    }

    if (block.shardValue > 0) {
      this.spawnLoot(cx, cy, 'shard', block.shardValue);
    }

    // Crate special rewards: Crate token or Codex Artifact discovery
    if (block.kind === 'crate') {
      const crateTier: CrateId =
        block.biomeId === 'basalt' ? 'royal' : block.biomeId === 'mosaic' ? 'brass' : 'wooden';
      this.spawnLoot(cx, cy, 'crate', 1, crateTier);
      this.tryDiscoverCodex(block.biomeId, cx, cy);
    }

    // Powder keg chain reaction!
    if (block.kind === 'keg') {
      soundEngine.playExplosion();
      this.hitStopTimer = 0.048;
      this.addShake(0.28, 11);
      this.instability = Math.min(100, this.instability + 6.5 * this.bonuses.instabilityDampen);
      this.spawnShockwave(cx, cy, 138);
      const t = getTranslations(this.saveState.settings.language);
      this.spawnText(cx, cy - 16, t.engine.blast, '#FDBA74', 1.25);

      for (const other of this.blocks) {
        if (!other.active) continue;
        const ox = other.x + other.w / 2;
        const oy = other.y + other.h / 2;
        if (Math.hypot(ox - cx, oy - cy) <= 135) {
          this.damageBlock(other, this.bonuses.impactDamage * 2.4, true);
        }
      }
    }

    return true;
  }

  private tryDiscoverCodex(biomeId: BiomeId, x: number, y: number): void {
    if (this.newCodexId) return; // max 1 new codex discovery per run to keep pacing crisp
    const candidates = CODEX_ARTIFACTS.filter(
      (a) => a.biome === biomeId && !this.saveState.discoveredCodex.includes(a.id)
    );
    if (candidates.length === 0) return;
    if (Math.random() < 0.42) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      this.newCodexId = pick.id;
      const t = getTranslations(this.saveState.settings.language);
      const localizedName = t.codex[pick.id]?.name || pick.name;
      this.spawnText(x, y - 24, `${t.engine.relicPrefix} ${localizedName}`, '#FDE047', 1.2);
    }
  }

  private updateLootDrops(dt: number): void {
    const magnetRange = this.phase === 'EXTRACTING' ? this.bonuses.magnetRadiusPx * 2.5 : this.bonuses.magnetRadiusPx;

    for (const drop of this.lootPool) {
      if (!drop.active) continue;
      drop.age += dt;

      const dx = this.coreX - drop.x;
      const dy = this.coreY - drop.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= magnetRange) {
        drop.magnetized = true;
      }

      if (drop.magnetized) {
        const pullSpeed = 520 + drop.age * 380;
        const inv = 1 / Math.max(1, dist);
        drop.vx = dx * inv * pullSpeed;
        drop.vy = dy * inv * pullSpeed;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
      } else {
        drop.vy += 320 * dt;
        drop.vx *= 0.96;
        drop.vy *= 0.96;
        drop.x = clamp(drop.x + drop.vx * dt, -SHAFT_HALF_WIDTH + 14, SHAFT_HALF_WIDTH - 14);
        drop.y += drop.vy * dt;
      }

      if (dist <= this.coreRadius + 16) {
        drop.active = false;
        this.runLootCount += 1;
        if (drop.kind === 'gold') {
          this.runGold += drop.amount;
          soundEngine.playGemPickup(false);
          this.spawnText(drop.x, drop.y - 10, `+${drop.amount}`, '#FCD34D', 0.95);
        } else if (drop.kind === 'shard') {
          this.runShards += drop.amount;
          soundEngine.playGemPickup(true);
          const t = getTranslations(this.saveState.settings.language);
          this.spawnText(drop.x, drop.y - 10, `+${drop.amount} ${t.engine.shard}`, '#6EE7B7', 1.05);
        } else if (drop.kind === 'crate' && drop.crateType) {
          this.runCrates += 1;
          this.pendingCrates[drop.crateType] += 1;
          soundEngine.playGemPickup(true);
          const t = getTranslations(this.saveState.settings.language);
          this.spawnText(drop.x, drop.y - 14, t.engine.crate, '#FDBA74', 1.15);
        }
        this.pushStats(false);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particlePool) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (const t of this.textPool) {
      if (!t.active) continue;
      t.life += dt;
      if (t.life >= t.maxLife) {
        t.active = false;
        continue;
      }
      t.y += t.vy * dt;
    }

    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.radius = lerp(s.radius, s.maxRadius, 13 * dt);
      s.alpha -= 3.2 * dt;
      if (s.alpha <= 0) {
        s.active = false;
      }
    }
  }

  private spawnLoot(x: number, y: number, kind: 'gold' | 'shard' | 'crate', amount: number, crateType?: CrateId): void {
    const slot = this.lootPool.find((d) => !d.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x + (Math.random() - 0.5) * 16;
    slot.y = y + (Math.random() - 0.5) * 12;
    slot.vx = (Math.random() - 0.5) * 160;
    slot.vy = -120 - Math.random() * 110;
    slot.kind = kind;
    slot.amount = amount;
    slot.crateType = crateType;
    slot.age = 0;
    slot.magnetized = false;
  }

  private spawnDebris(x: number, y: number, color: string, count: number): void {
    let spawned = 0;
    for (const p of this.particlePool) {
      if (p.active) continue;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 20;
      p.y = y + (Math.random() - 0.5) * 16;
      const angle = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 90;
      p.size = 4 + Math.random() * 5;
      p.color = color;
      p.alpha = 1;
      p.life = 0;
      p.maxLife = 0.42 + Math.random() * 0.32;
      p.gravity = 520;
      p.rot = Math.random() * Math.PI;
      p.vRot = (Math.random() - 0.5) * 11;
      p.shape = Math.random() < 0.35 ? 'spark' : 'chunk';
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, scale = 1): void {
    const slot = this.textPool.find((t) => !t.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vy = -44;
    slot.text = text;
    slot.color = color;
    slot.life = 0;
    slot.maxLife = 0.85;
    slot.scale = scale;
  }

  private spawnShockwave(x: number, y: number, maxRadius: number): void {
    const slot = this.shockwaves.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.radius = 16;
    slot.maxRadius = maxRadius;
    slot.alpha = 0.95;
  }

  private getCollapseUrgency(): number {
    if (this.phase !== 'DIVING') return 0;
    const instU = clamp((this.instability - 68) / 32, 0, 1);
    const timeU = clamp((10 - this.timeRemaining) / 10, 0, 1);
    return Math.max(instU, timeU);
  }

  private spawnCeilingPebble(x: number, y: number, color: string): void {
    const p = this.particlePool.find((slot) => !slot.active);
    if (!p) return;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 35;
    p.vy = 110 + Math.random() * 140;
    p.size = 4 + Math.random() * 5;
    p.color = color;
    p.alpha = 0.9;
    p.life = 0;
    p.maxLife = 1.1;
    p.gravity = 420;
    p.rot = Math.random() * Math.PI;
    p.vRot = (Math.random() - 0.5) * 8;
    p.shape = 'chunk';
  }

  private pushStats(force: boolean): void {
    if (!force && this.phase === 'SUMMARY') return;
    this.callbacks.onStatsChange({
      phase: this.phase,
      runGold: this.runGold,
      runShards: this.runShards,
      runCrates: this.runCrates,
      runLootCount: this.runLootCount,
      runDepthMeters: Math.round(this.runDepthMeters),
      maxRunDepthMeters: Math.round(this.maxRunDepthMeters),
      timeRemaining: this.timeRemaining,
      maxTime: this.maxTime,
      instability: this.instability,
      slamCooldown: this.slamCooldownTimer / this.slamCooldownMax,
      collapseTimer: this.collapseTimer,
      blocksBroken: this.blocksBroken,
      newCodexId: this.newCodexId,
      lastOutcome: this.lastOutcome,
    });
  }

  // ==================== 2.5D DIORAMA RENDERER ====================

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const activeBiome = this.getActiveBiomeForCamera();

    // Base mineral backdrop
    ctx.fillStyle = activeBiome.wallDark;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    const scale = this.getRenderScale();
    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    ctx.save();
    ctx.translate(this.viewW / 2 + shakeX, this.viewH * 0.34 - this.camY * scale + shakeY);
    ctx.scale(scale, scale);

    const worldTop = this.camY - (this.viewH * 0.4) / scale;
    const worldBottom = this.camY + (this.viewH * 0.8) / scale;

    // 1. Living Surface Diorama (when near surface y < 120)
    if (worldTop < 60) {
      this.renderSurfaceDiorama(ctx, activeBiome);
    }

    // 2. Shaft Interior & Carved Side Cliffs
    this.renderShaftWalls(ctx, worldTop, worldBottom, activeBiome);

    // 3. Destructible 2.5D Blocks
    this.renderBlocks(ctx, worldTop, worldBottom);

    // 4. Shockwaves & Loose Loot Pickups
    this.renderShockwaves(ctx);
    this.renderLootDrops(ctx);

    // 5. Aim Guide (READY) & Articulated Brass Tether + Relic Hammer Core
    if (this.phase === 'READY') {
      this.renderAimGuide(ctx);
    }
    this.renderTetherAndCore(ctx);

    // 6. Particles & Floating Numbers
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();

    // Subtle warm vignette around frame edges (never dark void)
    const vig = ctx.createRadialGradient(
      this.viewW / 2,
      this.viewH * 0.45,
      this.viewW * 0.28,
      this.viewW / 2,
      this.viewH * 0.5,
      Math.max(this.viewW, this.viewH) * 0.78
    );
    vig.addColorStop(0, 'rgba(28, 22, 17, 0)');
    vig.addColorStop(1, 'rgba(20, 14, 9, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Pre-collapse pulsing crimson/amber edge warning
    const urgency = this.getCollapseUrgency();
    if (urgency > 0) {
      const pulse = 0.55 + 0.45 * Math.sin(this.ambientTime * (7 + urgency * 7));
      const edgeAlpha = urgency * (0.24 + 0.2 * pulse);
      const dangerVig = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH * 0.5,
        this.viewW * 0.22,
        this.viewW / 2,
        this.viewH * 0.5,
        Math.max(this.viewW, this.viewH) * 0.72
      );
      dangerVig.addColorStop(0, 'rgba(220, 38, 38, 0)');
      dangerVig.addColorStop(1, `rgba(220, 38, 38, ${edgeAlpha.toFixed(3)})`);
      ctx.fillStyle = dangerVig;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    ctx.restore();
  }

  private getActiveBiomeForCamera(): BiomeDef {
    const baseStart = BIOMES[this.saveState.selectedBiome].startDepthMeters;
    const camDepth = baseStart + Math.max(0, this.camY) / PIXELS_PER_METER;
    let chosen = BIOMES.sandstone;
    for (const id of BIOME_ORDER) {
      if (camDepth >= BIOMES[id].unlockDepth) chosen = BIOMES[id];
    }
    return chosen;
  }

  private renderSurfaceDiorama(ctx: CanvasRenderingContext2D, biome: BiomeDef): void {
    // Daylight/twilight canyon sky above y = 0
    const skyGrad = ctx.createLinearGradient(0, -460, 0, 10);
    skyGrad.addColorStop(0, biome.skyTop);
    skyGrad.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-1400, -460, 2800, 470);

    // Warm sun disc
    ctx.fillStyle = 'rgba(255, 246, 214, 0.55)';
    ctx.beginPath();
    ctx.arc(170, -145, 34, 0, Math.PI * 2);
    ctx.fill();

    // Layered stylized mesa silhouettes
    ctx.fillStyle = 'rgba(92, 61, 39, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-1200, 0);
    ctx.lineTo(-420, -105);
    ctx.lineTo(-220, -68);
    ctx.lineTo(140, -118);
    ctx.lineTo(390, -76);
    ctx.lineTo(1200, 0);
    ctx.closePath();
    ctx.fill();

    // Quarry rim stone shelf left & right of shaft opening
    ctx.fillStyle = '#6B4E35';
    ctx.fillRect(-1200, -8, 1200 - SHAFT_HALF_WIDTH, 24);
    ctx.fillRect(SHAFT_HALF_WIDTH, -8, 1200, 24);

    // Timber crossbeam bridge across the shaft rim
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(-SHAFT_HALF_WIDTH - 18, -14, SHAFT_HALF_WIDTH * 2 + 36, 14);
    ctx.fillStyle = '#7A4E2D';
    ctx.fillRect(-SHAFT_HALF_WIDTH - 18, -14, SHAFT_HALF_WIDTH * 2 + 36, 5);

    const dLevel = this.bonuses.dioramaLevel;

    // Stage 0+: Timber Tripod & Canvas Sun-Tarp (Left camp)
    ctx.fillStyle = '#D6C098';
    ctx.beginPath();
    ctx.moveTo(-240, -56);
    ctx.lineTo(-140, -68);
    ctx.lineTo(-128, -48);
    ctx.lineTo(-245, -42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-236, -14);
    ctx.lineTo(-236, -56);
    ctx.moveTo(-142, -14);
    ctx.lineTo(-142, -68);
    ctx.stroke();

    // Stage 1+: Timber Winch House (Left side)
    if (dLevel >= 1) {
      ctx.fillStyle = '#53351F';
      ctx.fillRect(-210, -58, 72, 44);
      ctx.fillStyle = '#8A5630';
      ctx.beginPath();
      ctx.moveTo(-220, -56);
      ctx.lineTo(-174, -84);
      ctx.lineTo(-128, -56);
      ctx.closePath();
      ctx.fill();
      // Warm lit window
      ctx.fillStyle = '#FCD34D';
      ctx.fillRect(-186, -44, 18, 16);
    }

    // Stage 2+: Brass Steam Crane & Gear (Right side)
    if (dLevel >= 2) {
      ctx.fillStyle = '#8C6239';
      ctx.fillRect(148, -68, 14, 54);
      ctx.save();
      ctx.translate(155, -72);
      ctx.rotate(this.ambientTime * 0.9);
      ctx.fillStyle = '#D4A138';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#473222';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Stage 3+: String Lanterns & Ore Cart
    if (dLevel >= 3) {
      ctx.strokeStyle = '#3B281B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-130, -60);
      ctx.quadraticCurveTo(0, -40, 145, -66);
      ctx.stroke();
      for (const lx of [-80, -32, 32, 84]) {
        const ly = -50 + Math.abs(lx) * 0.04;
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ore cart on right rim
      ctx.fillStyle = '#64748B';
      ctx.fillRect(184, -30, 38, 16);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(198, -30, 8, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(210, -30, 6, Math.PI, 0);
      ctx.fill();
    }

    // Stage 4+: Brick Relic Smelter Stack with gentle smoke puffs
    if (dLevel >= 4) {
      ctx.fillStyle = '#8C4332';
      ctx.fillRect(226, -86, 22, 72);
      ctx.fillStyle = '#5C2C21';
      ctx.fillRect(222, -92, 30, 8);
      for (let i = 0; i < 3; i++) {
        const t = ((this.ambientTime * 0.55 + i * 0.33) % 1);
        ctx.fillStyle = `rgba(245, 232, 210, ${0.42 * (1 - t)})`;
        ctx.beginPath();
        ctx.arc(237 + Math.sin(t * 5 + i) * 7, -98 - t * 44, 6 + t * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Stage 5+: Grand Charter Banner Tower
    if (dLevel >= 5) {
      ctx.fillStyle = '#473222';
      ctx.fillRect(-102, -102, 12, 88);
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.moveTo(-90, -100);
      ctx.lineTo(-42, -90);
      ctx.lineTo(-90, -78);
      ctx.closePath();
      ctx.fill();
    }

    // Central Articulated Brass Winch Frame (Always visible at x=0)
    ctx.fillStyle = '#4B3221';
    ctx.fillRect(-46, -42, 12, 30);
    ctx.fillRect(34, -42, 12, 30);
    ctx.fillStyle = '#B47B38';
    ctx.fillRect(-52, -46, 104, 10);
    ctx.fillStyle = '#D9A04E';
    ctx.beginPath();
    ctx.arc(0, -28, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6E471E';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  private renderShaftWalls(ctx: CanvasRenderingContext2D, topY: number, bottomY: number, biome: BiomeDef): void {
    const startY = Math.max(0, Math.floor(topY));
    const endY = Math.ceil(bottomY);
    if (endY <= 0) return;

    // Shaft interior backdrop
    const bgGrad = ctx.createLinearGradient(0, startY, 0, endY);
    bgGrad.addColorStop(0, biome.wallDark);
    bgGrad.addColorStop(1, '#1A130F');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-SHAFT_HALF_WIDTH, startY, SHAFT_HALF_WIDTH * 2, endY - startY);

    // Subtle vertical strata ribs inside the shaft
    ctx.fillStyle = 'rgba(255, 232, 194, 0.03)';
    for (let x = -200; x <= 200; x += 100) {
      ctx.fillRect(x - 14, startY, 28, endY - startY);
    }

    // Left & Right Cliff Rock Walls
    ctx.fillStyle = biome.wallLight;
    ctx.fillRect(-1200, startY, 1200 - SHAFT_HALF_WIDTH, endY - startY);
    ctx.fillRect(SHAFT_HALF_WIDTH, startY, 1200, endY - startY);

    // Chiseled edge trim & timber bracing every 160px
    ctx.fillStyle = '#3B281B';
    ctx.fillRect(-SHAFT_HALF_WIDTH - 10, startY, 10, endY - startY);
    ctx.fillRect(SHAFT_HALF_WIDTH, startY, 10, endY - startY);

    const firstBrace = Math.floor(startY / 160) * 160;
    const baseDepth = BIOMES[this.saveState.selectedBiome].startDepthMeters;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';

    for (let y = firstBrace; y <= endY; y += 160) {
      if (y < 40) continue;
      // Timber beam notch
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(-SHAFT_HALF_WIDTH - 16, y - 6, 22, 12);
      ctx.fillRect(SHAFT_HALF_WIDTH - 6, y - 6, 22, 12);

      // Depth plaque
      const m = Math.round(baseDepth + Math.max(0, y - SHAFT_TOP_Y) / PIXELS_PER_METER);
      ctx.fillStyle = '#D9A04E';
      ctx.fillText(`${m}m`, -SHAFT_HALF_WIDTH - 22, y + 4);

      // Glowing seismic fracture cracks along walls before collapse
      const urgency = this.getCollapseUrgency();
      if (urgency > 0.15) {
        const glowAlpha = (0.35 + 0.5 * Math.abs(Math.sin(this.ambientTime * 8 + y))) * urgency;
        ctx.strokeStyle = `rgba(248, 113, 113, ${glowAlpha.toFixed(3)})`;
        ctx.lineWidth = 2 + urgency * 1.5;
        ctx.beginPath();
        ctx.moveTo(-SHAFT_HALF_WIDTH - 12, y + 36);
        ctx.lineTo(-SHAFT_HALF_WIDTH + 6, y + 52);
        ctx.lineTo(-SHAFT_HALF_WIDTH - 8, y + 70);
        ctx.moveTo(SHAFT_HALF_WIDTH + 12, y + 66);
        ctx.lineTo(SHAFT_HALF_WIDTH - 6, y + 84);
        ctx.lineTo(SHAFT_HALF_WIDTH + 8, y + 102);
        ctx.stroke();
      }
    }
  }

  private renderBlocks(ctx: CanvasRenderingContext2D, topY: number, bottomY: number): void {
    for (const b of this.blocks) {
      if (!b.active) continue;
      if (b.y + b.h < topY || b.y > bottomY) continue;

      const biome = BIOMES[b.biomeId];
      const dmgRatio = 1 - b.hp / b.maxHp;

      // 2.5D Bottom extrusion shadow
      ctx.fillStyle = 'rgba(12, 8, 6, 0.55)';
      ctx.fillRect(b.x + 2, b.y + 6, b.w, b.h);

      let mainColor = biome.rockPrimary;
      let topBevel = 'rgba(255, 240, 210, 0.22)';
      if (b.kind === 'hard_rock') mainColor = biome.rockHard;
      if (b.kind === 'ore_gold') mainColor = biome.rockSecondary;
      if (b.kind === 'ore_shard') mainColor = biome.rockHard;
      if (b.kind === 'crate') {
        mainColor = '#8C5832';
        topBevel = '#B87A48';
      }
      if (b.kind === 'keg') {
        mainColor = '#9E2A2B';
        topBevel = '#D14949';
      }
      if (b.kind === 'hazard') {
        mainColor = '#3F2329';
        topBevel = '#7F1D1D';
      }

      if (b.hitFlash > 0) {
        mainColor = '#FDE68A';
      }

      // Main block body
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h - 4, 6);
      ctx.fill();

      // Top highlight lip
      ctx.fillStyle = topBevel;
      ctx.fillRect(b.x + 3, b.y + 2, b.w - 6, 5);

      // Kind-specific handcrafted details
      if (b.kind === 'ore_gold') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(b.x + 18, b.y + 18, 6, 0, Math.PI * 2);
        ctx.arc(b.x + 42, b.y + 26, 7, 0, Math.PI * 2);
        ctx.arc(b.x + 28, b.y + 32, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'ore_shard') {
        ctx.fillStyle = biome.veinAccent;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2, b.y + 8);
        ctx.lineTo(b.x + b.w / 2 + 11, b.y + 22);
        ctx.lineTo(b.x + b.w / 2, b.y + 36);
        ctx.lineTo(b.x + b.w / 2 - 11, b.y + 22);
        ctx.closePath();
        ctx.fill();
      } else if (b.kind === 'crate') {
        ctx.strokeStyle = '#D4A138';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(b.x + 5, b.y + 5, b.w - 10, b.h - 14);
        ctx.beginPath();
        ctx.moveTo(b.x + 6, b.y + 6);
        ctx.lineTo(b.x + b.w - 6, b.y + b.h - 10);
        ctx.stroke();
      } else if (b.kind === 'keg') {
        ctx.fillStyle = '#D97706';
        ctx.fillRect(b.x + 4, b.y + 12, b.w - 8, 5);
        ctx.fillRect(b.x + 4, b.y + 28, b.w - 8, 5);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y + 22, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'hazard') {
        const pulse = 0.65 + 0.35 * Math.sin(this.ambientTime * 6 + b.seed);
        ctx.strokeStyle = `rgba(251, 113, 133, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(b.x + 12, b.y + 10);
        ctx.lineTo(b.x + 28, b.y + 24);
        ctx.lineTo(b.x + 20, b.y + 34);
        ctx.moveTo(b.x + 44, b.y + 12);
        ctx.lineTo(b.x + 34, b.y + 28);
        ctx.stroke();
      } else if (b.kind === 'hard_rock') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(b.x + 8, b.y + 14, b.w - 16, 4);
        ctx.fillRect(b.x + 14, b.y + 26, b.w - 28, 4);
      }

      // Fracture cracks when damaged
      if (dmgRatio > 0.15) {
        ctx.strokeStyle = 'rgba(20, 14, 10, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.35, b.y + 6);
        ctx.lineTo(b.x + b.w * 0.48, b.y + 20);
        ctx.lineTo(b.x + b.w * 0.38, b.y + 34);
        if (dmgRatio > 0.5) {
          ctx.moveTo(b.x + b.w * 0.48, b.y + 20);
          ctx.lineTo(b.x + b.w * 0.74, b.y + 28);
        }
        ctx.stroke();
      }
    }
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      ctx.strokeStyle = `rgba(251, 191, 36, ${s.alpha})`;
      ctx.lineWidth = 5 * s.alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private renderLootDrops(ctx: CanvasRenderingContext2D): void {
    for (const d of this.lootPool) {
      if (!d.active) continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      if (d.kind === 'gold') {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(-2, -2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'shard') {
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#D97706';
        ctx.fillRect(-8, -8, 16, 16);
        ctx.strokeStyle = '#FEF3C7';
        ctx.lineWidth = 2;
        ctx.strokeRect(-8, -8, 16, 16);
      }
      ctx.restore();
    }
  }

  private renderAimGuide(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(this.coreX, this.coreY);
    const guideLen = 175;
    ctx.lineTo(
      this.coreX + Math.sin(this.aimAngle) * guideLen,
      this.coreY + Math.cos(this.aimAngle) * guideLen
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Reticle ring at end
    ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
    ctx.beginPath();
    ctx.arc(
      this.coreX + Math.sin(this.aimAngle) * guideLen,
      this.coreY + Math.cos(this.aimAngle) * guideLen,
      5,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  private renderTetherAndCore(ctx: CanvasRenderingContext2D): void {
    const weightLv = this.saveState.upgrades.weight;
    const magnetLv = this.saveState.upgrades.magnet;
    const reachLv = this.saveState.upgrades.reach;

    // Visual evolution tiers (every ~3-4 upgrades)
    const coreTier =
      weightLv >= 22 ? 5 : weightLv >= 15 ? 4 : weightLv >= 10 ? 3 : weightLv >= 6 ? 2 : weightLv >= 3 ? 1 : 0;
    const magnetTier =
      magnetLv >= 15 ? 4 : magnetLv >= 10 ? 3 : magnetLv >= 6 ? 2 : magnetLv >= 3 ? 1 : 0;

    // Braided cable evolves slightly in sheen with reach upgrades
    const winchX = 0;
    const winchY = -28;
    const midX = (winchX + this.coreX) * 0.5 - this.coreVx * 0.03;
    const midY = (winchY + this.coreY) * 0.5;

    ctx.strokeStyle = reachLv >= 10 ? '#451A03' : '#6E471E';
    ctx.lineWidth = reachLv >= 12 ? 7 : 6;
    ctx.beginPath();
    ctx.moveTo(winchX, winchY);
    ctx.quadraticCurveTo(midX, midY, this.coreX, this.coreY);
    ctx.stroke();

    ctx.strokeStyle = reachLv >= 15 ? '#FDE047' : reachLv >= 6 ? '#F59E0B' : '#EAB308';
    ctx.lineWidth = reachLv >= 12 ? 3 : 2.5;
    ctx.beginPath();
    ctx.moveTo(winchX, winchY);
    ctx.quadraticCurveTo(midX, midY, this.coreX, this.coreY);
    ctx.stroke();

    // Magnet field aura (stronger & animated as Magnet Radius levels up)
    if (this.phase === 'DIVING' || magnetTier >= 1) {
      const fieldR = this.phase === 'DIVING' ? this.bonuses.magnetRadiusPx : 34 + magnetTier * 6;
      const pulse = (this.ambientTime * 1.4) % 1;

      if (magnetTier >= 1) {
        const waveR = fieldR * (1 - pulse * 0.65);
        ctx.strokeStyle =
          magnetTier >= 3
            ? `rgba(52, 211, 153, ${0.26 * (1 - pulse)})`
            : `rgba(251, 191, 36, ${0.22 * (1 - pulse)})`;
        ctx.lineWidth = magnetTier >= 3 ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(this.coreX, this.coreY, waveR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (this.phase === 'DIVING') {
        ctx.save();
        ctx.strokeStyle =
          magnetTier >= 3
            ? 'rgba(52, 211, 153, 0.28)'
            : magnetTier >= 1
              ? 'rgba(251, 191, 36, 0.22)'
              : 'rgba(251, 191, 36, 0.14)';
        ctx.lineWidth = magnetTier >= 2 ? 2 : 1.5;
        if (magnetTier >= 2) {
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -this.ambientTime * 28;
        }
        ctx.beginPath();
        ctx.arc(this.coreX, this.coreY, fieldR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Relic Hammer / Magnet Core body with squash-and-stretch
    ctx.save();
    ctx.translate(this.coreX, this.coreY);

    // Radiant glow halo behind ball as Core & Magnet upgrade
    if (coreTier >= 1 || magnetTier >= 1) {
      const glowRadius = this.coreRadius + 10 + coreTier * 5 + magnetTier * 3;
      const glowPulse = 0.85 + 0.15 * Math.sin(this.ambientTime * 4.5);
      const glow = ctx.createRadialGradient(0, 0, this.coreRadius * 0.5, 0, 0, glowRadius * glowPulse);
      const glowColor =
        coreTier >= 5
          ? 'rgba(251, 113, 133, 0.55)'
          : coreTier >= 3
            ? 'rgba(251, 191, 36, 0.48)'
            : magnetTier >= 2
              ? 'rgba(52, 211, 153, 0.35)'
              : 'rgba(245, 158, 11, 0.30)';
      glow.addColorStop(0, glowColor);
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius * glowPulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Orbiting Magnet Coils / Lodestone Nodes (visible even in READY state!)
    if (magnetTier >= 1) {
      const orbitR = this.coreRadius + 6 + magnetTier * 1.5;
      const orbitSpeed = 1.6 + magnetTier * 0.45;
      const nodeCount = magnetTier >= 4 ? 4 : magnetTier >= 3 ? 3 : 2;

      // Subtle magnetic orbit ring
      ctx.strokeStyle =
        magnetTier >= 3 ? 'rgba(110, 231, 183, 0.55)' : 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = magnetTier >= 3 ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < nodeCount; i++) {
        const ang = this.ambientTime * orbitSpeed + (i * Math.PI * 2) / nodeCount;
        const nx = Math.cos(ang) * orbitR;
        const ny = Math.sin(ang) * orbitR;
        ctx.fillStyle = magnetTier >= 2 ? '#6EE7B7' : '#FDE68A';
        ctx.beginPath();
        ctx.arc(nx, ny, magnetTier >= 3 ? 3.8 : 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Counter-rotating brass astrolabe ring on high Core tiers
    if (coreTier >= 4) {
      ctx.save();
      ctx.rotate(-this.ambientTime * 1.8);
      ctx.strokeStyle = coreTier >= 5 ? '#FDE047' : '#F59E0B';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, this.coreRadius + 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(this.coreRot);
    ctx.scale(this.squashX, this.squashY);

    // Outer cast shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.arc(2, 5, this.coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Tiered impact teeth / chisels around rim (Tier 2+)
    if (coreTier >= 2) {
      const teeth = coreTier >= 4 ? 8 : coreTier >= 3 ? 6 : 4;
      ctx.fillStyle = coreTier >= 5 ? '#FEF08A' : coreTier >= 3 ? '#FBBF24' : '#B47B38';
      for (let i = 0; i < teeth; i++) {
        const a = (i * Math.PI * 2) / teeth;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(this.coreRadius - 2, -4);
        ctx.lineTo(this.coreRadius + (coreTier >= 4 ? 6.5 : 4.5), 0);
        ctx.lineTo(this.coreRadius - 2, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Core sphere palette evolves per Core Weight tier
    const coreGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, this.coreRadius);
    if (coreTier >= 5) {
      coreGrad.addColorStop(0, '#FFFBEB');
      coreGrad.addColorStop(0.35, '#FDE047');
      coreGrad.addColorStop(0.75, '#E11D48');
      coreGrad.addColorStop(1, '#881337');
    } else if (coreTier >= 4) {
      coreGrad.addColorStop(0, '#FEF9C3');
      coreGrad.addColorStop(0.4, '#F59E0B');
      coreGrad.addColorStop(0.85, '#B45309');
      coreGrad.addColorStop(1, '#451A03');
    } else if (coreTier >= 3) {
      coreGrad.addColorStop(0, '#FEF08A');
      coreGrad.addColorStop(0.45, '#EAB308');
      coreGrad.addColorStop(1, '#854D0E');
    } else if (coreTier >= 1) {
      coreGrad.addColorStop(0, '#FDE68A');
      coreGrad.addColorStop(0.45, '#EA580C');
      coreGrad.addColorStop(1, '#7C2D12');
    } else {
      coreGrad.addColorStop(0, '#FDE68A');
      coreGrad.addColorStop(0.45, '#D97706');
      coreGrad.addColorStop(1, '#78350F');
    }

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, this.coreRadius, 0, Math.PI * 2);
    ctx.fill();

    // Brass / Gilded crossbands (Tier 1+)
    if (coreTier >= 1) {
      ctx.strokeStyle = coreTier >= 3 ? '#FEF08A' : '#78350F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-this.coreRadius + 3, 0);
      ctx.lineTo(this.coreRadius - 3, 0);
      if (coreTier >= 3) {
        ctx.moveTo(0, -this.coreRadius + 3);
        ctx.lineTo(0, this.coreRadius - 3);
      }
      ctx.stroke();
    }

    // Outer rim border
    ctx.strokeStyle = coreTier >= 5 ? '#FDE047' : coreTier >= 3 ? '#92400E' : '#451A03';
    ctx.lineWidth = coreTier >= 2 ? 3.2 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.coreRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner magnet jewel evolves in brilliance & facet shape
    const ready = this.slamCooldownTimer <= 0;
    const jewelR = 6.2 + Math.min(3, magnetTier * 0.7);
    ctx.fillStyle = ready
      ? magnetTier >= 2
        ? '#6EE7B7'
        : '#FEF08A'
      : '#78350F';

    if (magnetTier >= 2) {
      // Faceted diamond lodestone core
      ctx.beginPath();
      ctx.moveTo(0, -jewelR - 1.5);
      ctx.lineTo(jewelR + 1.5, 0);
      ctx.lineTo(0, jewelR + 1.5);
      ctx.lineTo(-jewelR - 1.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFBEB';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, jewelR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp specular highlight on upper-left of ball
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-6, -7, 4.5, 2.5, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particlePool) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = clamp(p.alpha, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.8);
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    for (const t of this.textPool) {
      if (!t.active) continue;
      const alpha = clamp(1 - t.life / t.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(14 * t.scale)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#1C1611';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
