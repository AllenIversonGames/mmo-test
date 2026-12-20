import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  CLASSES,
  DUNGEONS,
  ENEMIES,
  GATHER_NODES,
  ITEMS,
  LORE_MONUMENTS,
  MOUNTS,
  MOUNT_UNLOCK_LEVEL,
  NPCS,
  OVERWORLD_SPAWNS,
  ZONES,
  computeCharacterStats,
  getDungeonSpawns,
} from './data';
import type { MapMarker } from './minimap';
import type {
  EnemyKilledEvent,
  EnemyRespawnEvent,
  EnemySeedItem,
  RemoteEnemySnapshot,
  RemotePlayerSnapshot,
} from './network';
import {
  buildAetherFountain,
  buildCharacterRig,
  buildDungeonPortal,
  buildEnemyModel,
  buildGatherNodeModel,
  buildLoreMonumentModel,
  buildMedievalHouse,
  buildMountModel,
  buildNpcModel,
  buildPirateShip,
  buildStylizedTree,
  buildTreasureChest,
  buildWildflowerCluster,
  updateCharacterRigEquipment,
  type CharacterRig,
  type EnemyVisual,
  type MountVisual,
} from './models';
import {
  CHESTS,
  DUNGEON_HAZARDS,
  DUNGEON_RETURN_POS,
  DUNGEON_SPAWN_POS,
  OVERWORLD_COLLIDERS,
  WORLD_RADIUS,
  clampDungeonPosition,
  getBiomeAt,
  getDungeonRoomAt,
  getGroundHeight,
  getZoneAt,
  isRoad,
  riverCenterZOffset,
} from './terrain';
import { createGameTextures, type GameTextureSet } from './textures';
import type {
  AbilityDef,
  CharacterAppearance,
  CharacterSaveData,
  DamageNumberEvent,
  DungeonId,
  EnemyDef,
  EnemyKind,
  EquipSlot,
  GameSettings,
  GatherNodeDef,
  HudSnapshot,
  InteractPrompt,
  InventoryItem,
  LoreDef,
  MountId,
  ProjectedEntity,
  QuestMapArea,
  SceneId,
  WorldEventKind,
  WorldEventSnapshot,
} from './types';

export type EngineMode = 'menu' | 'creator' | 'playing';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onDamageNumber: (evt: DamageNumberEvent) => void;
  onEnemyKilled: (kind: EnemyKind, xp: number, gold: number, drops: { itemId: string; qty: number }[]) => void;
  onZoneDiscovered: (zoneId: string) => void;
  onInteractNpc: (npcId: string) => void;
  onChestOpened: (chestId: string, gold: number, items: { itemId: string; qty: number }[]) => void;
  onGatherNode: (nodeId: string, itemId: string, qty: number, label: string) => void;
  onLoreCollected: (loreId: string) => void;
  onSceneChanged: (sceneId: SceneId) => void;
  onDungeonCleared: (dungeonId: DungeonId) => void;
  onPlayerVitalsChanged: (hp: number, mp: number, posX: number, posZ: number) => void;
  onToast: (message: string, tone?: 'info' | 'loot' | 'warn') => void;
  getQuestMarker: (npcId: string) => '!' | '?' | 'active' | null;
  onEventCleared?: (ev: WorldEventSnapshot) => void;
  onBlockParry?: (interrupted: boolean) => void;
  onComboFinisher?: (combo: number) => void;
  onEnemySeedReady?: (sceneId: SceneId, enemies: EnemySeedItem[]) => void;
  onLocalEnemyHit?: (
    sceneId: SceneId,
    enemyId: string,
    damage: number,
    maxHp: number,
    respawnTime: number,
    x: number,
    z: number
  ) => void;
  onEnemyPosUpdate?: (enemyId: string, x: number, z: number) => void;
}

interface ActiveEnemy {
  id: string;
  def: EnemyDef;
  visual: EnemyVisual;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  y: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackTimer: number;
  hitFlashTimer: number;
  swingAnim: number;
  aggroed: boolean;
  room?: number;
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphRadius: number;
  telegraphMesh?: THREE.Mesh;
  strafeSign: number;
  phase: number;
  staggerTimer: number;
  castInterruptible: boolean;
  isEventEnemy?: boolean;
  netOwnerId?: string | null;
  targetX?: number;
  targetZ?: number;
  lastPosSentAt?: number;
}

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
  critChance: number;
  radius: number;
  color: string;
  targetId?: string;
}

interface Particle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface SlashArc {
  obj: THREE.Object3D;
  mat: THREE.MeshBasicMaterial;
  geo: THREE.BufferGeometry;
  life: number;
  maxLife: number;
}

interface ChestRuntime {
  id: string;
  x: number;
  z: number;
  scene: SceneId;
  rewardGold: number;
  rewardItems: { itemId: string; qty: number }[];
  opened: boolean;
  lid: THREE.Group;
  glow: THREE.Mesh;
  root: THREE.Group;
}

interface GatherRuntime {
  def: GatherNodeDef;
  group: THREE.Group;
  available: boolean;
  respawnTimer: number;
}

interface LoreRuntime {
  def: LoreDef;
  group: THREE.Group;
  crystal: THREE.Object3D | null;
}

const _vec3 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _targetBg = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetSun = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();

const BIOME_ATMOSPHERE: Record<
  string,
  { bg: string; fog: string; sun: string; sunInt: number; hemiSky: string; hemiGround: string; fogNear: number; fogFar: number }
> = {
  meadow: { bg: '#7bc0f2', fog: '#9cd0f5', sun: '#fff2d1', sunInt: 1.65, hemiSky: '#a8dcff', hemiGround: '#4b6b32', fogNear: 48, fogFar: 148 },
  forest: { bg: '#5a8f7b', fog: '#6ca38c', sun: '#e3f7d4', sunInt: 1.32, hemiSky: '#88c9a8', hemiGround: '#243d2a', fogNear: 34, fogFar: 118 },
  snow: { bg: '#c5e2f7', fog: '#d7ebfa', sun: '#f2f8ff', sunInt: 1.75, hemiSky: '#e8f5ff', hemiGround: '#7a94ab', fogNear: 42, fogFar: 138 },
  volcano: { bg: '#3d2220', fog: '#4a2923', sun: '#ffae7a', sunInt: 1.35, hemiSky: '#b5543e', hemiGround: '#291512', fogNear: 30, fogFar: 112 },
  desert: { bg: '#eccb8d', fog: '#f0d6a3', sun: '#fff0bd', sunInt: 1.85, hemiSky: '#ffe7b3', hemiGround: '#99703c', fogNear: 46, fogFar: 148 },
  graveyard: { bg: '#2e2942', fog: '#3a3252', sun: '#b5a8e0', sunInt: 0.92, hemiSky: '#695c94', hemiGround: '#211c30', fogNear: 28, fogFar: 108 },
  coast: { bg: '#6ec8ed', fog: '#96daf5', sun: '#fff4d6', sunInt: 1.72, hemiSky: '#a8e4ff', hemiGround: '#668f8c', fogNear: 48, fogFar: 150 },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GameTextureSet;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private dungeonLight: THREE.PointLight;

  private overworldGroup = new THREE.Group();
  private dungeonGroup = new THREE.Group();
  private creatorGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  // Shared dungeon materials updated dynamically per DungeonId
  private dungeonFloorMat!: THREE.MeshStandardMaterial;
  private dungeonWallMat!: THREE.MeshStandardMaterial;
  private dungeonPillarMat!: THREE.MeshStandardMaterial;
  private dungeonHazardMats: THREE.MeshBasicMaterial[] = [];
  private dungeonFireMats: THREE.MeshBasicMaterial[] = [];

  private fountainFlame: THREE.Mesh | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private coveWaterMesh: THREE.Mesh | null = null;
  private lavaMeshes: THREE.Mesh[] = [];
  private portalSwirls: Map<DungeonId, THREE.Mesh> = new Map();
  private returnPortalSwirl: THREE.Mesh | null = null;
  private hazardMeshes: THREE.Mesh[] = [];
  private fireMeshes: THREE.Mesh[] = [];

  private playerRig: CharacterRig | null = null;
  private mountVisual: MountVisual | null = null;
  private mounted = false;
  private mountedId: MountId | null = null;
  private mountPhase = 0;
  private mountDustTimer = 0;
  private creatorRig: CharacterRig | null = null;
  private npcVisuals: Map<string, THREE.Group> = new Map();
  private remotePlayers: Map<string, { rig: CharacterRig; mountVisual: MountVisual | null; mountId: MountId | null; data: RemotePlayerSnapshot; x: number; y: number; z: number; yaw: number; walkPhase: number; visualKey: string; lastSeq: number }> = new Map();
  private multiplayerActive = false;
  private enemies: ActiveEnemy[] = [];
  private chests: ChestRuntime[] = [];
  private gatherNodes: GatherRuntime[] = [];
  private loreNodes: LoreRuntime[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private slashArcs: SlashArc[] = [];
  private openedChestIds: Set<string> = new Set();

  private mode: EngineMode = 'menu';
  private sceneId: SceneId = 'overworld';
  private paused = false;
  private character: CharacterSaveData | null = null;
  private settings: GameSettings = {
    musicVolume: 0.35,
    sfxVolume: 0.65,
    muted: false,
    cameraSensitivity: 1,
    invertY: false,
    showDamageNumbers: true,
    showKeyHints: true,
    showMinimap: true,
  };

  // Player kinematic state
  // NOTE: In models.ts character front/face is +Z.
  // Rotating local (0,0,1) by yaw around Y gives world forward (sin(yaw), 0, cos(yaw)).
  // Camera offset is (sin(camYaw), cos(camYaw)), so camYaw=0 puts camera at +Z (South) looking North (-Z),
  // and pYaw=PI points the player forward toward -Z (North, away from the camera).
  private px = 0;
  private pz = 7.5;
  private py = 0;
  private vy = 0;
  private pYaw = Math.PI;
  private isGrounded = true;
  private walkPhase = 0;
  private attackSwingTimer = 0;
  private attackComboStep = 0;
  private castAnimTimer = 0;
  private dodgeTimer = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = 0;
  private dodgeCooldown = 0;
  private invulnTimer = 0;
  private basicAtkCooldown = 0;
  private buffTimer = 0;
  private buffPower = 0;
  private hazardTickTimer = 0;
  private hp = 200;
  private maxHp = 200;
  private mp = 100;
  private maxMp = 100;
  private isDead = false;
  private respawnTimer = 0;
  private skillCooldowns: Record<string, number> = {};
  private targetedEnemyId: string | null = null;
  private currentZoneId = 'oakhaven';
  private currentBiome = 'meadow';
  private inCombatTimer = 0;
  private bossTelegraphText: string | null = null;
  private activeBossPhase = 1;
  private interruptPrompt: string | null = null;

  // Phase 3 Combat Depth: Block/Parry, Combo Counter, Camera Micro-shake
  private blockTimer = 0;
  private blockCooldown = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private comboBanner: string | null = null;
  private comboBannerTimer = 0;
  private shakeIntensity = 0;
  private blockAura: THREE.Mesh;

  // Phase 3 Ambient Motes & 3D Quest Waypoint Beacon
  private ambientPoints: THREE.Points | null = null;
  private ambientMat: THREE.PointsMaterial | null = null;
  private questBeaconGroup = new THREE.Group();
  private questBeaconRing!: THREE.Mesh;
  private questBeaconPillar!: THREE.Mesh;
  private activeQuestArea: QuestMapArea | null = null;

  // Phase 3 Live Dynamic World Events
  private activeEvent: WorldEventSnapshot | null = null;
  private eventNextTimer = 28;
  private eventPortalMesh: THREE.Mesh | null = null;
  private eventSeq = 1;

  // Camera orbit state
  private camYaw = 0; // Behind player looking North (-Z)
  private camPitch = 0.34;
  private camDist = 9.8;
  private targetCamDist = 9.8;
  private creatorYaw = 0.25;
  private menuAngle = 0;
  private isDragging = false;
  private dragButton = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private dmgSeq = 1;

  // Timing & pacing
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private vitalsEmitTimer = 0;
  private elapsed = 0;
  private raycaster = new THREE.Raycaster();
  private targetRing: THREE.Mesh;

  public minimapCanvas: HTMLCanvasElement | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7bc0f2');
    this.scene.fog = new THREE.Fog('#9cd0f5', 48, 148);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      54,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      320
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy?.() ?? 4;
    this.textures = createGameTextures(maxAniso);

    // 3-point warm/cool outdoor studio rig
    this.hemiLight = new THREE.HemisphereLight('#a8dcff', '#4b6b32', 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d1', 1.65);
    this.sunLight.position.set(34, 48, 28);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -45;
    this.sunLight.shadow.camera.right = 45;
    this.sunLight.shadow.camera.top = 45;
    this.sunLight.shadow.camera.bottom = -45;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#b0d4ff', 0.52);
    this.rimLight.position.set(-28, 22, -32);
    this.scene.add(this.rimLight);

    this.dungeonLight = new THREE.PointLight('#c98aff', 2.4, 40, 1.5);
    this.dungeonLight.visible = false;
    this.scene.add(this.dungeonLight);

    // Ground target selection ring
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.22, 28),
      new THREE.MeshBasicMaterial({ color: '#ff5d47', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    // Block/Parry translucent golden shield bubble
    this.blockAura = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 12),
      new THREE.MeshBasicMaterial({ color: '#ffd966', transparent: true, opacity: 0.28, wireframe: true })
    );
    this.blockAura.visible = false;
    this.scene.add(this.blockAura);

    // 3D Floating Quest / Event Beacon
    this.questBeaconRing = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.85, 32),
      new THREE.MeshBasicMaterial({ color: '#ffd24d', side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this.questBeaconRing.rotation.x = -Math.PI / 2;
    this.questBeaconRing.position.y = 0.22;
    this.questBeaconPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.95, 18, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffd24d', side: THREE.DoubleSide, transparent: true, opacity: 0.14, depthWrite: false })
    );
    this.questBeaconPillar.position.y = 9.0;
    this.questBeaconGroup.add(this.questBeaconRing, this.questBeaconPillar);
    this.questBeaconGroup.visible = false;
    this.scene.add(this.questBeaconGroup);

    this.scene.add(this.overworldGroup);
    this.scene.add(this.dungeonGroup);
    this.scene.add(this.creatorGroup);
    this.scene.add(this.fxGroup);

    this.buildOverworld();
    this.buildDungeon();
    this.buildCreatorStudio();
    this.buildAmbientParticles();
    this.setSceneVisibility('overworld', 'menu');

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.scheduleNext();
  }

  // ---- WORLD CONSTRUCTION ----
  private buildOverworld() {
    const g = this.overworldGroup;

    // Expanded heightfield covering all 12 interconnected regions & 6 new biomes
    const size = 296;
    const segs = 128;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = getGroundHeight(x, z, 'overworld');
      pos.setY(i, h);

      const dist = Math.hypot(x, z);
      const rx = riverCenterZOffset(z);
      const rDist = Math.abs(x - rx);
      const biome = getBiomeAt(x, z);

      if (dist > WORLD_RADIUS - 3) {
        c.set(h > 10 ? '#686e78' : biome === 'snow' ? '#c8dceb' : biome === 'desert' ? '#b08b53' : '#4a6136');
      } else if (z > -20 && z < 75 && rDist < 6.4 && h < -0.15) {
        c.set('#8f7d58'); // sandy riverbed
      } else if (isRoad(x, z)) {
        if (biome === 'snow') c.set('#96a8ba');
        else if (biome === 'desert') c.set('#c49f66');
        else if (biome === 'volcano') c.set('#5e433c');
        else if (biome === 'graveyard') c.set('#5b5466');
        else c.set(dist < 13.5 ? '#c4ab82' : '#ad8c60');
      } else if (biome === 'snow') {
        const tint = Math.sin(x * 0.1) * Math.cos(z * 0.1) * 0.04;
        c.setRGB(0.84 + tint, 0.90 + tint, 0.96 + tint * 0.5);
      } else if (biome === 'volcano') {
        const tint = Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.05;
        c.setRGB(0.24 + tint, 0.17 + tint * 0.6, 0.16 + tint * 0.5);
      } else if (biome === 'desert') {
        const tint = Math.sin(x * 0.09 + z * 0.04) * 0.06;
        c.setRGB(0.83 + tint, 0.70 + tint * 0.8, 0.43 + tint * 0.4);
      } else if (biome === 'graveyard') {
        const tint = Math.sin(x * 0.12) * Math.cos(z * 0.12) * 0.05;
        c.setRGB(0.27 + tint, 0.25 + tint * 0.8, 0.34 + tint);
      } else if (biome === 'coast') {
        c.set(h < 0.35 ? '#d9c48c' : '#6f9c54');
      } else if (biome === 'forest') {
        const tint = Math.sin(x * 0.15) * Math.cos(z * 0.15) * 0.05;
        c.setRGB(0.18 + tint, 0.39 + tint, 0.20 + tint * 0.6);
      } else if (Math.hypot(x - 4, z + 72) < 20) {
        c.set('#5c5a63'); // Ashen Ruins stone-grey soil
      } else if (Math.hypot(x + 44, z + 32) < 16) {
        c.set('#5f6d34'); // Briarwood dry turf
      } else {
        const tint = Math.sin(x * 0.14) * Math.cos(z * 0.14) * 0.06;
        c.setRGB(0.32 + tint, 0.56 + tint * 1.1, 0.21 + tint * 0.4);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.grass,
      bumpMap: this.textures.grassBump,
      bumpScale: 0.16,
      roughness: 0.92,
      metalness: 0.02,
    });
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    g.add(terrain);

    // Cobblestone plaza decal disk in Oakhaven Square
    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(13.4, 42),
      new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        bumpMap: this.textures.cobbleBump,
        bumpScale: 0.14,
        roughness: 0.82,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = 0.03;
    plaza.receiveShadow = true;
    g.add(plaza);

    // Whispering Stream water ribbon
    const waterGeo = new THREE.PlaneGeometry(14, 96, 8, 36);
    waterGeo.rotateX(-Math.PI / 2);
    const wp = waterGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wp.count; i++) {
      const z = wp.getZ(i) + 28;
      const x = wp.getX(i) + riverCenterZOffset(z);
      wp.setXYZ(i, x, -0.52, z);
    }
    waterGeo.computeVertexNormals();
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#3aa8db',
      emissive: '#144c70',
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84,
    });
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    g.add(this.waterMesh);

    // Saltwind Cove turquoise ocean bay
    const coveWater = new THREE.Mesh(
      new THREE.CircleGeometry(28, 36),
      new THREE.MeshStandardMaterial({
        color: '#22a3c4',
        emissive: '#0e4c63',
        emissiveIntensity: 0.28,
        roughness: 0.12,
        metalness: 0.38,
        transparent: true,
        opacity: 0.86,
      })
    );
    coveWater.rotation.x = -Math.PI / 2;
    coveWater.position.set(-80, -0.22, 86);
    this.coveWaterMesh = coveWater;
    g.add(coveWater);

    // Stone Arch Bridge crossing at z = 4.5
    const brX = riverCenterZOffset(4.5);
    const brStone = new THREE.MeshStandardMaterial({
      map: this.textures.stoneBrick,
      bumpMap: this.textures.stoneBump,
      bumpScale: 0.12,
      color: '#a3a8b0',
      roughness: 0.82,
    });
    const bridge = new THREE.Group();
    bridge.position.set(brX, 0.25, 4.5);
    for (let s = -4; s <= 4; s++) {
      const t = s / 4;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 7.0), brStone);
      deck.position.set(s * 1.4, (1 - t * t) * 0.92, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bridge.add(deck);

      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.55), brStone);
      postL.position.set(s * 1.4, (1 - t * t) * 0.92 + 0.82, -3.2);
      const postR = postL.clone();
      postR.position.z = 3.2;
      bridge.add(postL, postR);
    }
    g.add(bridge);

    // Waterfall cliff boulder & shimmering water sheet
    const cliffMat = new THREE.MeshStandardMaterial({ color: '#5b6166', roughness: 0.92 });
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(6.8, 1), cliffMat);
    cliff.position.set(30, 3.8, -17);
    cliff.scale.set(1.2, 1.4, 0.95);
    cliff.castShadow = true;
    cliff.receiveShadow = true;
    g.add(cliff);

    const fall = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 8.8),
      new THREE.MeshBasicMaterial({ color: '#9ce2ff', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    fall.position.set(26.5, 3.4, -12.6);
    fall.rotation.y = -0.35;
    g.add(fall);

    // Central Oakhaven Aether Fountain
    const fnt = buildAetherFountain(this.textures);
    fnt.group.position.set(0, 0, 0);
    this.fountainFlame = fnt.flame;
    g.add(fnt.group);

    // Timber-framed medieval town houses (Oakhaven)
    const houses: [number, number, number, number, number, number, string][] = [
      [-16, -14, 0.65, 8.2, 4.8, 6.8, '#2d3545'],
      [18, -14, -0.7, 7.8, 4.4, 6.2, '#3d2f2b'],
      [20, 12, -2.05, 6.4, 4.0, 5.4, '#2f3d35'],
      [-18, 18, 2.25, 7.2, 4.5, 6.2, '#363242'],
      [-4, 22, 3.05, 6.4, 4.0, 5.4, '#2f3542'],
    ];
    houses.forEach(([x, z, rot, w, h, d, rc]) => {
      const house = buildMedievalHouse(w, h, d, this.textures, rc);
      house.position.set(x, getGroundHeight(x, z), z);
      house.rotation.y = rot;
      g.add(house);
    });

    // Town street lanterns
    const lanternPositions: [number, number][] = [
      [-6.5, -6.5],
      [6.5, -6.5],
      [-7.2, 6.5],
      [7.2, 6.5],
      [12.5, 1.5],
      [-11.5, 1.5],
      [-2.5, -18],
      [2.5, -18],
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.85 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#ffdf88',
      emissive: '#ffaa38',
      emissiveIntensity: 1.2,
    });
    lanternPositions.forEach(([lx, lz]) => {
      const lGroup = new THREE.Group();
      lGroup.position.set(lx, getGroundHeight(lx, lz), lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 6), poleMat);
      pole.position.y = 1.7;
      pole.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), poleMat);
      arm.position.set(0.32, 3.25, 0);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), lampMat);
      bulb.position.set(0.62, 3.0, 0);
      lGroup.add(pole, arm, bulb);
      g.add(lGroup);
    });

    // Forge anvil & campfires
    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.72, 0.55),
      new THREE.MeshStandardMaterial({ color: '#3a3f45', metalness: 0.86, roughness: 0.32 })
    );
    anvil.position.set(14.5, getGroundHeight(14.5, -12), -12);
    anvil.castShadow = true;
    g.add(anvil);

    this.addCampfire(g, 16.5, -12.6, 0.65);
    this.addCampfire(g, -44, -32, 1.15);
    this.addCampfire(g, -35, 42, 0.9);

    // Wooden fences
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#6b472a', roughness: 0.9 });
    const addFenceSeg = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.12), fenceMat);
      rail.position.set(midX, getGroundHeight(midX, midZ) + 0.85, midZ);
      rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      const rail2 = rail.clone();
      rail2.position.y -= 0.4;
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), fenceMat);
      p1.position.set(x1, getGroundHeight(x1, z1) + 0.6, z1);
      const p2 = p1.clone();
      p2.position.set(x2, getGroundHeight(x2, z2) + 0.6, z2);
      g.add(rail, rail2, p1, p2);
    };
    addFenceSeg(-10, -19, -5.5, -19);
    addFenceSeg(5.5, -19, 11, -19);
    addFenceSeg(-24, 1, -24, 14);
    addFenceSeg(-24, 14, -14, 14);

    // Market stall awning beside Lyra
    const stall = new THREE.Group();
    stall.position.set(14.5, getGroundHeight(14.5, 11.8), 11.8);
    stall.rotation.y = -2.05;
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.2), new THREE.MeshStandardMaterial({ map: this.textures.wood }));
    table.position.y = 0.45;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.9), new THREE.MeshStandardMaterial({ color: '#b53d38', roughness: 0.78 }));
    awning.position.set(0, 2.5, 0.1);
    awning.rotation.x = 0.25;
    stall.add(table, awning);
    g.add(stall);

    // Briarwood goblin tents
    const tentMat = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.92 });
    [
      [-53, -29, 0.8],
      [-43, -42, -0.5],
    ].forEach(([tx, tz, rot]) => {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.6, 5), tentMat);
      tent.position.set(tx, getGroundHeight(tx, tz) + 1.8, tz);
      tent.rotation.y = rot;
      tent.castShadow = true;
      g.add(tent);
    });

    // Bandit wrecked trade wagon
    const wagon = new THREE.Group();
    wagon.position.set(-39, getGroundHeight(-39, 44), 44);
    wagon.rotation.set(0.08, 0.65, 0.22);
    const wBed = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.8), new THREE.MeshStandardMaterial({ map: this.textures.wood }));
    wBed.position.y = 0.9;
    wBed.castShadow = true;
    wagon.add(wBed);
    g.add(wagon);

    // Ashen Ruins obelisks
    const ruinStone = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#5b5868', roughness: 0.88 });
    [
      [-11, -64, 5.5],
      [16, -63, 4.8],
      [-9, -73, 6.2],
      [17, -72, 6.8],
    ].forEach(([ox, oz, oh]) => {
      const ob = new THREE.Mesh(new THREE.BoxGeometry(1.6, oh, 1.6), ruinStone);
      ob.position.set(ox, getGroundHeight(ox, oz) + oh * 0.45, oz);
      ob.rotation.z = (ox > 0 ? -1 : 1) * 0.08;
      ob.castShadow = true;
      g.add(ob);
    });

    // ---- BIOME LANDMARKS (PHASE 2 WORLD EXPANSION) ----
    // 1. Elderwood Ruins: moss-covered stone colonnades
    const elvenStone = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#6b8570', roughness: 0.86 });
    [
      [-74, -4, 6.5],
      [-74, 14, 5.6],
      [-86, -6, 7.2],
      [-86, 16, 4.8],
    ].forEach(([ex, ez, eh]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, eh, 10), elvenStone);
      col.position.set(ex, getGroundHeight(ex, ez) + eh * 0.45, ez);
      col.castShadow = true;
      g.add(col);
    });

    // 2. Frostpeak Village: snow-roofed lodges & watchfires
    const frostLodge1 = buildMedievalHouse(7.8, 4.4, 6.4, this.textures, '#dde8f2');
    frostLodge1.position.set(66, getGroundHeight(66, -42), -42);
    frostLodge1.rotation.y = -0.5;
    g.add(frostLodge1);
    const frostLodge2 = buildMedievalHouse(7.2, 4.0, 5.8, this.textures, '#d3e1ed');
    frostLodge2.position.set(88, getGroundHeight(88, -38), -38);
    frostLodge2.rotation.y = -1.8;
    g.add(frostLodge2);
    this.addCampfire(g, 76, -44, 0.95, '#6cd9ff');
    this.addCampfire(g, 92, -60, 0.95, '#6cd9ff');

    // 3. Cinderfall Wastes: glowing lava pools & obsidian spires
    const lavaMat = new THREE.MeshBasicMaterial({ color: '#ff5c1c', transparent: true, opacity: 0.9 });
    [
      [-72, -70, 5.8],
      [-92, -68, 6.4],
      [-78, -94, 5.2],
    ].forEach(([lx, lz, lr]) => {
      const pool = new THREE.Mesh(new THREE.CircleGeometry(lr, 22), lavaMat.clone());
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(lx, getGroundHeight(lx, lz) + 0.08, lz);
      this.lavaMeshes.push(pool);
      g.add(pool);
    });
    const obsidianMat = new THREE.MeshStandardMaterial({ color: '#1f1821', roughness: 0.35, metalness: 0.5 });
    [
      [-64, -84, 9],
      [-96, -80, 12],
      [-80, -60, 7.5],
    ].forEach(([sx, sz, sh]) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.8, sh, 6), obsidianMat);
      spire.position.set(sx, getGroundHeight(sx, sz) + sh * 0.42, sz);
      spire.rotation.z = (sx % 2 === 0 ? 1 : -1) * 0.1;
      spire.castShadow = true;
      g.add(spire);
    });

    // 4. Sunscourge Kingdom: Great Sandstone Pyramid & obelisks
    const sandMat = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#d4ae6a', roughness: 0.85 });
    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(14, 15.5, 4), sandMat);
    pyramid.position.set(96, getGroundHeight(96, 78) + 7.2, 78);
    pyramid.rotation.y = Math.PI / 4;
    pyramid.castShadow = true;
    pyramid.receiveShadow = true;
    g.add(pyramid);
    [
      [76, 56],
      [82, 76],
    ].forEach(([px, pz]) => {
      const ob = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.4), sandMat);
      ob.position.set(px, getGroundHeight(px, pz) + 3.0, pz);
      ob.castShadow = true;
      g.add(ob);
    });

    // 5. Blackhollow Castle: twin haunted towers, battlement wall & gravestones
    const dreadStone = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#393247', roughness: 0.88 });
    [-24, 0].forEach((tx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.4, 16, 10), dreadStone);
      tower.position.set(tx, getGroundHeight(tx, -116) + 7.8, -116);
      tower.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(4.8, 5.2, 10), new THREE.MeshStandardMaterial({ color: '#1e1929', roughness: 0.8 }));
      cap.position.set(tx, getGroundHeight(tx, -116) + 18.2, -116);
      g.add(tower, cap);
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(20, 8.5, 2.2), dreadStone);
    wall.position.set(-12, getGroundHeight(-12, -116) + 4.1, -116);
    g.add(wall);
    this.addCampfire(g, -18, -108, 0.85, '#9d6bff');
    this.addCampfire(g, -6, -108, 0.85, '#9d6bff');
    const graveMat = new THREE.MeshStandardMaterial({ color: '#6b6778', roughness: 0.92 });
    [
      [-28, -96],
      [-22, -92],
      [-18, -98],
      [-4, -92],
      [6, -96],
      [10, -102],
      [-26, -104],
    ].forEach(([gx, gz], idx) => {
      const hs = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.25), graveMat);
      hs.position.set(gx, getGroundHeight(gx, gz) + 0.7, gz);
      hs.rotation.z = ((idx % 3) - 1) * 0.14;
      g.add(hs);
    });

    // 6. Saltwind Cove: Tavern, Wooden Pier & Pirate Ship
    const coveTavern = buildMedievalHouse(7.2, 4.1, 5.8, this.textures, '#2b4754');
    coveTavern.position.set(-56, getGroundHeight(-56, 68), 68);
    coveTavern.rotation.y = 0.85;
    g.add(coveTavern);

    const pierMat = new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.88 });
    const pier = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 18), pierMat);
    pier.position.set(-68, 0.35, 76);
    pier.rotation.y = 0.65;
    pier.receiveShadow = true;
    g.add(pier);

    const ship = buildPirateShip(this.textures);
    ship.position.set(-80, -0.1, 86);
    ship.rotation.y = 0.72;
    g.add(ship);

    // ---- ALL 3 DUNGEON PORTALS ----
    (Object.keys(DUNGEONS) as DungeonId[]).forEach((did) => {
      const d = DUNGEONS[did];
      const portal = buildDungeonPortal(this.textures, d.accentHex);
      portal.group.position.set(d.portalX, getGroundHeight(d.portalX, d.portalZ), d.portalZ);
      this.portalSwirls.set(did, portal.swirl);
      g.add(portal.group);
    });

    // ---- INTERACTIVE GATHERING NODES ----
    this.gatherNodes = GATHER_NODES.map((def) => {
      const group = buildGatherNodeModel(def);
      group.position.set(def.x, getGroundHeight(def.x, def.z), def.z);
      g.add(group);
      return { def, group, available: true, respawnTimer: 0 };
    });

    // ---- LORE MONUMENTS ----
    this.loreNodes = LORE_MONUMENTS.map((def) => {
      const group = buildLoreMonumentModel();
      group.position.set(def.x, getGroundHeight(def.x, def.z), def.z);
      g.add(group);
      const crystal = group.children.find((ch) => ch.position.y > 1.8) ?? null;
      return { def, group, crystal };
    });

    // ---- BIOME-AWARE VEGETATION ----
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 165; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 24 + rand() * 94;
      const tx = Math.cos(angle) * dist;
      const tz = Math.sin(angle) * dist;
      if (isRoad(tx, tz)) continue;
      if (Math.abs(tx - riverCenterZOffset(tz)) < 7.5 && tz > -22 && tz < 78) continue;
      if (Math.hypot(tx + 80, tz - 86) < 28) continue; // Keep cove water clear
      if (Math.hypot(tx + 44, tz + 32) < 12) continue;
      if (Math.hypot(tx - 4, tz + 71) < 15) continue;
      if (Math.hypot(tx + 36, tz - 42) < 9) continue;
      if (Math.hypot(tx - 96, tz - 78) < 18) continue; // Pyramid clear
      if (Math.hypot(tx + 12, tz + 108) < 18) continue; // Castle courtyard
      if (OVERWORLD_COLLIDERS.some((c) => Math.hypot(tx - c.x, tz - c.z) < c.r + 3.2)) continue;
      if (Object.values(DUNGEONS).some((d) => Math.hypot(tx - d.portalX, tz - d.portalZ) < 6.5)) continue;

      const biome = getBiomeAt(tx, tz);
      if (biome === 'volcano' && rand() < 0.72) continue;
      if (biome === 'desert' && rand() < 0.65) continue;

      let variant: 'pine' | 'oak' | 'autumn' | 'snowpine' | 'palm' | 'dead' = 'oak';
      if (biome === 'snow') variant = 'snowpine';
      else if (biome === 'desert' || biome === 'coast') variant = 'palm';
      else if (biome === 'graveyard' || biome === 'volcano') variant = 'dead';
      else if (biome === 'forest') variant = rand() < 0.55 ? 'pine' : 'oak';
      else variant = tz < -10 && tx > 12 ? 'pine' : rand() < 0.24 ? 'autumn' : rand() < 0.62 ? 'pine' : 'oak';

      const tree = buildStylizedTree(variant, 0.85 + rand() * 0.6);
      tree.position.set(tx, getGroundHeight(tx, tz), tz);
      tree.rotation.y = rand() * Math.PI * 2;
      g.add(tree);
    }

    // Lush meadow wildflowers & grass tufts around Oakhaven for painterly warmth
    for (let i = 0; i < 62; i++) {
      const a = rand() * Math.PI * 2;
      const dist = 14.5 + rand() * 32;
      const fx = Math.cos(a) * dist;
      const fz = Math.sin(a) * dist;
      if (isRoad(fx, fz)) continue;
      if (Math.abs(fx - riverCenterZOffset(fz)) < 6.5 && fz > -20 && fz < 75) continue;
      const cluster = buildWildflowerCluster(i * 3.17);
      cluster.position.set(fx, getGroundHeight(fx, fz), fz);
      cluster.rotation.y = rand() * Math.PI * 2;
      cluster.scale.setScalar(0.85 + rand() * 0.55);
      g.add(cluster);
    }

    // Perimeter horizon mountain boulders
    const rockMat = new THREE.MeshStandardMaterial({ color: '#61666e', roughness: 0.92 });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const dist = WORLD_RADIUS + 4 + (i % 3) * 3;
      const rx = Math.cos(a) * dist;
      const rz = Math.sin(a) * dist;
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(7 + (i % 4) * 3, 0), rockMat);
      boulder.position.set(rx, getGroundHeight(rx, rz) + 2, rz);
      boulder.scale.set(1.25, 1.6, 1.15);
      g.add(boulder);
    }

    // All 10 Regional NPCs
    NPCS.forEach((npc) => {
      const model = buildNpcModel(npc, this.textures);
      model.position.set(npc.x, getGroundHeight(npc.x, npc.z), npc.z);
      model.userData = { npcId: npc.id };
      this.npcVisuals.set(npc.id, model);
      g.add(model);
    });
  }

  private buildDungeon() {
    const g = this.dungeonGroup;
    this.dungeonFloorMat = new THREE.MeshStandardMaterial({ map: this.textures.cryptFloor, roughness: 0.82, metalness: 0.08 });
    this.dungeonWallMat = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#39324a', roughness: 0.9 });
    this.dungeonPillarMat = new THREE.MeshStandardMaterial({ map: this.textures.stoneBrick, color: '#4d4163', roughness: 0.78 });

    const addBox = (x: number, y: number, z: number, w: number, h: number, d: number, mat = this.dungeonWallMat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      m.castShadow = !this.isSoftwareGl && h < 8;
      g.add(m);
      return m;
    };

    // Floor sections for 3 connected rooms + corridors
    addBox(0, -0.25, 3, 15, 0.5, 15, this.dungeonFloorMat);
    addBox(0, -0.25, -16, 29, 0.5, 25, this.dungeonFloorMat);
    addBox(0, -0.25, -33, 11, 0.5, 12, this.dungeonFloorMat);
    addBox(0, -0.25, -49, 31, 0.5, 24, this.dungeonFloorMat);
    addBox(0, -0.25, -65, 11, 0.5, 12, this.dungeonFloorMat);
    addBox(0, -0.25, -84, 36, 0.5, 30, this.dungeonFloorMat);

    // Sanctum raised boss dais
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.2, 0.34, 24), this.dungeonPillarMat);
    dais.position.set(0, 0.16, -86);
    dais.receiveShadow = true;
    g.add(dais);

    // Outer chamber walls
    const wh = 9;
    addBox(0, wh / 2, 10.5, 16, wh, 1.5);
    addBox(-7.5, wh / 2, 3, 1.5, wh, 15);
    addBox(7.5, wh / 2, 3, 1.5, wh, 15);

    addBox(-11, wh / 2, -4, 7.5, wh, 1.5);
    addBox(11, wh / 2, -4, 7.5, wh, 1.5);
    addBox(-14.8, wh / 2, -16, 1.5, wh, 25);
    addBox(14.8, wh / 2, -16, 1.5, wh, 25);
    addBox(-10, wh / 2, -28.5, 10.5, wh, 1.5);
    addBox(10, wh / 2, -28.5, 10.5, wh, 1.5);

    addBox(-5.8, wh / 2, -33, 1.5, wh, 11);
    addBox(5.8, wh / 2, -33, 1.5, wh, 11);

    addBox(-10.5, wh / 2, -38, 10.5, wh, 1.5);
    addBox(10.5, wh / 2, -38, 10.5, wh, 1.5);
    addBox(-15.8, wh / 2, -49, 1.5, wh, 24);
    addBox(15.8, wh / 2, -49, 1.5, wh, 24);
    addBox(-10.5, wh / 2, -60, 10.5, wh, 1.5);
    addBox(10.5, wh / 2, -60, 10.5, wh, 1.5);

    addBox(-5.8, wh / 2, -65, 1.5, wh, 11);
    addBox(5.8, wh / 2, -65, 1.5, wh, 11);

    addBox(-11.5, wh / 2, -70, 12.5, wh, 1.5);
    addBox(11.5, wh / 2, -70, 12.5, wh, 1.5);
    addBox(-18, wh / 2, -84, 1.5, wh, 30);
    addBox(18, wh / 2, -84, 1.5, wh, 30);
    addBox(0, wh / 2, -99, 37, wh, 1.5);

    // Ornate glowing braziers (re-tinted per dungeon)
    const brazierSpots: [number, number][] = [
      [-5, -6], [5, -6], [-10, -24], [10, -24],
      [-4, -33], [4, -33], [-10, -43], [10, -43],
      [-10, -56], [10, -56], [-12, -76], [12, -76],
      [-12, -92], [12, -92],
    ];
    brazierSpots.forEach(([bx, bz]) => {
      const fMat = this.addCampfire(g, bx, bz, 0.75, '#b66eff');
      this.dungeonFireMats.push(fMat);
    });

    // Glowing rune hazards on floor
    DUNGEON_HAZARDS.forEach((hz) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#ff426b',
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      });
      this.dungeonHazardMats.push(mat);
      const m = new THREE.Mesh(new THREE.CircleGeometry(hz.r, 24), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(hz.x, 0.04, hz.z);
      this.hazardMeshes.push(m);
      g.add(m);
    });

    // Return Portal at entrance
    const ret = buildDungeonPortal(this.textures, '#49c5ff');
    ret.group.position.set(DUNGEON_RETURN_POS.x, 0, DUNGEON_RETURN_POS.z);
    this.returnPortalSwirl = ret.swirl;
    g.add(ret.group);
  }

  private applyDungeonTheme(dungeonId: DungeonId) {
    const d = DUNGEONS[dungeonId];
    this.dungeonFloorMat.color.set(d.floorTint);
    this.dungeonWallMat.color.set(d.wallTint);
    this.dungeonPillarMat.color.set(d.accentHex).lerp(new THREE.Color(d.wallTint), 0.55);
    this.dungeonHazardMats.forEach((m) => m.color.set(d.hazardHex));
    this.dungeonFireMats.forEach((m) => m.color.set(d.fireHex));
    this.dungeonLight.color.set(d.accentHex);
  }

  private buildCreatorStudio() {
    const g = this.creatorGroup;
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 2.05, 0.35, 24),
      new THREE.MeshStandardMaterial({ map: this.textures.cobble, roughness: 0.72, metalness: 0.12 })
    );
    ped.position.y = -0.175;
    ped.receiveShadow = true;
    g.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.06, 8, 32),
      new THREE.MeshStandardMaterial({ color: '#d9b155', metalness: 0.85, roughness: 0.25 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    g.add(ring);
  }

  private buildAmbientParticles() {
    const count = this.isSoftwareGl ? 36 : 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = 0.8 + Math.random() * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.ambientMat = new THREE.PointsMaterial({
      map: this.textures.particleGlow,
      color: '#ffe88a',
      size: 0.55,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ambientPoints = new THREE.Points(geo, this.ambientMat);
    this.scene.add(this.ambientPoints);
  }

  private addCampfire(parent: THREE.Group, x: number, z: number, scale = 1, colorHex = '#ff8b33'): THREE.MeshBasicMaterial {
    const fg = new THREE.Group();
    const y = parent === this.overworldGroup ? getGroundHeight(x, z) : 0;
    fg.position.set(x, y, z);
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55 * scale, 0.35 * scale, 0.55 * scale, 8),
      new THREE.MeshStandardMaterial({ color: '#3b3733', roughness: 0.88 })
    );
    bowl.position.y = 0.27 * scale;
    const fMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42 * scale, 1.15 * scale, 6), fMat);
    flame.position.y = 0.95 * scale;
    fg.add(bowl, flame);
    this.fireMeshes.push(flame);
    parent.add(fg);
    return fMat;
  }

  private rebuildChests() {
    this.chests.forEach((c) => c.root.parent?.remove(c.root));
    this.chests = [];

    CHESTS.forEach((def) => {
      if (def.scene !== 'overworld' && def.scene !== this.sceneId) return;
      const opened = this.openedChestIds.has(def.id);
      const built = buildTreasureChest(opened);
      const y = def.scene === 'overworld' ? getGroundHeight(def.x, def.z) : 0;
      built.group.position.set(def.x, y, def.z);
      const target = def.scene === 'overworld' ? this.overworldGroup : this.dungeonGroup;
      target.add(built.group);
      this.chests.push({
        id: def.id,
        x: def.x,
        z: def.z,
        scene: def.scene,
        rewardGold: def.rewardGold,
        rewardItems: def.rewardItems,
        opened,
        lid: built.lid,
        glow: built.glow,
        root: built.group,
      });
    });
  }

  private spawnSceneEnemies(sceneId: SceneId) {
    this.enemies.forEach((e) => e.visual.root.parent?.remove(e.visual.root));
    this.enemies.forEach((e) => e.telegraphMesh?.parent?.remove(e.telegraphMesh));
    this.enemies = [];

    const list = sceneId === 'overworld' ? OVERWORLD_SPAWNS : getDungeonSpawns(sceneId);
    const parent = sceneId === 'overworld' ? this.overworldGroup : this.dungeonGroup;

    list.forEach((sp, i) => {
      const def = ENEMIES[sp.kind];
      if (!def) return;
      const visual = buildEnemyModel(sp.kind, this.textures);
      visual.root.scale.setScalar(def.scale);
      const y = getGroundHeight(sp.x, sp.z, sceneId);
      visual.root.position.set(sp.x, y, sp.z);
      visual.root.userData = { enemyId: sp.id };
      parent.add(visual.root);

      this.enemies.push({
        id: sp.id,
        def,
        visual,
        homeX: sp.x,
        homeZ: sp.z,
        x: sp.x,
        z: sp.z,
        y,
        yaw: (i * 1.1) % (Math.PI * 2),
        hp: def.hp,
        maxHp: def.hp,
        alive: true,
        respawnTimer: 0,
        attackTimer: 0.6,
        hitFlashTimer: 0,
        swingAnim: 0,
        aggroed: false,
        room: sp.room,
        telegraphTimer: 0,
        telegraphDuration: 1.45,
        telegraphRadius: def.tier === 'boss' || def.tier === 'worldboss' ? 8.2 : 4.6,
        strafeSign: i % 2 === 0 ? 1 : -1,
        phase: 1,
        staggerTimer: 0,
        castInterruptible: false,
      });
    });

    if (this.multiplayerActive) {
      this.callbacks.onEnemySeedReady?.(sceneId, this.getSceneEnemySeeds());
    }
  }

  private setSceneVisibility(sceneId: SceneId, mode: EngineMode) {
    this.sceneId = sceneId;
    this.mode = mode;

    this.overworldGroup.visible = mode !== 'creator' && sceneId === 'overworld';
    this.dungeonGroup.visible = mode === 'playing' && sceneId !== 'overworld';
    this.creatorGroup.visible = mode === 'creator';
    this.fxGroup.visible = mode === 'playing';
    this.targetRing.visible = false;

    if (mode === 'creator') {
      this.scene.background = new THREE.Color('#23202a');
      this.scene.fog = new THREE.Fog('#23202a', 14, 34);
      this.sunLight.intensity = 1.85;
      this.sunLight.color.set('#fff4dc');
      this.sunLight.position.set(4, 7, 6);
      this.hemiLight.color.set('#d9e4ff');
      this.hemiLight.groundColor.set('#3d3228');
      this.hemiLight.intensity = 1.0;
      this.dungeonLight.visible = false;
    } else if (sceneId !== 'overworld') {
      const d = DUNGEONS[sceneId];
      this.applyDungeonTheme(sceneId);
      this.scene.background = new THREE.Color(d.skyHex);
      this.scene.fog = new THREE.Fog(d.fogHex, 18, 66);
      this.sunLight.intensity = 0.68;
      this.sunLight.color.set(d.accentHex);
      this.hemiLight.color.set(d.accentHex);
      this.hemiLight.groundColor.set(d.floorTint);
      this.hemiLight.intensity = 0.85;
      this.dungeonLight.visible = true;
      soundEngine.playMusic('dungeon');
    } else {
      const atm = BIOME_ATMOSPHERE[this.currentBiome] ?? BIOME_ATMOSPHERE.meadow;
      this.scene.background = new THREE.Color(atm.bg);
      this.scene.fog = new THREE.Fog(atm.fog, atm.fogNear, atm.fogFar);
      this.sunLight.intensity = atm.sunInt;
      this.sunLight.color.set(atm.sun);
      this.hemiLight.color.set(atm.hemiSky);
      this.hemiLight.groundColor.set(atm.hemiGround);
      this.hemiLight.intensity = 0.92;
      this.dungeonLight.visible = false;
      soundEngine.playMusic(mode === 'menu' ? 'menu' : 'town');
    }
  }

  // ---- PUBLIC API FOR REACT SHELL ----
  setSettings(settings: GameSettings) {
    this.settings = { ...settings };
    soundEngine.setSettings(settings.musicVolume, settings.sfxVolume, settings.muted);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (paused) {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
      this.isDragging = false;
    }
  }

  setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  setModeMenu() {
    this.dismount(true);
    this.paused = false;
    this.keys.clear();
    this.setSceneVisibility('overworld', 'menu');
    soundEngine.playMusic('menu');
  }

  enterCreator(appearance: CharacterAppearance, classId: string) {
    this.paused = false;
    this.keys.clear();
    this.setSceneVisibility('overworld', 'creator');
    this.updateCreatorPreview(appearance, classId);
  }

  updateCreatorPreview(appearance: CharacterAppearance, classId: string) {
    if (this.creatorRig) {
      this.creatorGroup.remove(this.creatorRig.root);
      this.creatorRig.dispose();
    }
    const cls = CLASSES[classId as keyof typeof CLASSES] ?? CLASSES.warrior;
    const eq: Partial<Record<EquipSlot, InventoryItem>> = {
      mainHand: { uid: 'p1', itemId: cls.starterWeaponId, qty: 1, upgradeLevel: 0 },
      chest: { uid: 'p2', itemId: cls.starterChestId, qty: 1, upgradeLevel: 0 },
      gloves: { uid: 'p3', itemId: 'leather_gloves', qty: 1, upgradeLevel: 0 },
      boots: { uid: 'p4', itemId: 'leather_boots', qty: 1, upgradeLevel: 0 },
    };
    if (cls.starterOffHandId) eq.offHand = { uid: 'p5', itemId: cls.starterOffHandId, qty: 1, upgradeLevel: 0 };
    if (cls.starterHelmetId) eq.helmet = { uid: 'p6', itemId: cls.starterHelmetId, qty: 1, upgradeLevel: 0 };

    this.creatorRig = buildCharacterRig(appearance, eq, this.textures);
    this.creatorRig.root.position.set(0, 0, 0);
    this.creatorRig.root.rotation.y = this.creatorYaw;
    this.creatorGroup.add(this.creatorRig.root);
  }

  rotateCreator(deltaRad: number) {
    this.creatorYaw += deltaRad;
  }

  startGame(char: CharacterSaveData) {
    this.character = char;
    this.openedChestIds.clear();
    this.clearTransientFx();
    // Fix Bug #4: fully reset combat cooldowns, buffs, and death state on character load/switch
    this.skillCooldowns = {};
    this.dodgeCooldown = 0;
    this.dodgeTimer = 0;
    this.invulnTimer = 0;
    this.basicAtkCooldown = 0;
    this.buffTimer = 0;
    this.buffPower = 0;
    this.blockTimer = 0;
    this.blockCooldown = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboBanner = null;
    this.comboBannerTimer = 0;
    this.shakeIntensity = 0;
    this.inCombatTimer = 0;
    this.hazardTickTimer = 0;
    this.isDead = false;
    this.respawnTimer = 0;
    this.paused = false;
    this.keys.clear();
    this.targetedEnemyId = null;

    const st = computeCharacterStats(char);
    this.maxHp = st.maxHp;
    this.maxMp = st.maxMp;
    this.hp = Math.min(st.maxHp, Math.max(1, char.hp || st.maxHp));
    this.mp = Math.min(st.maxMp, Math.max(0, char.mp || st.maxMp));
    this.px = char.posX ?? 0;
    this.pz = char.posZ ?? 7.5;
    this.py = getGroundHeight(this.px, this.pz, char.sceneId);
    this.vy = 0;
    // Fix Bug #1: player faces North (-Z) with camera behind them at +Z
    this.pYaw = Math.PI;
    this.camYaw = 0;
    this.currentBiome = char.sceneId === 'overworld' ? getBiomeAt(this.px, this.pz) : 'meadow';

    this.dismount(true);
    this.rebuildPlayerRig();
    this.setSceneVisibility(char.sceneId, 'playing');
    this.spawnSceneEnemies(char.sceneId);
    this.rebuildChests();
    this.refreshLoreVisibility();
    this.callbacks.onSceneChanged(char.sceneId);
    this.emitHud();
  }

  syncCharacterData(char: CharacterSaveData) {
    this.character = char;
    const st = computeCharacterStats(char);
    const oldMaxHp = this.maxHp;
    this.maxHp = st.maxHp;
    this.maxMp = st.maxMp;
    if (this.maxHp > oldMaxHp) this.hp += this.maxHp - oldMaxHp;
    this.hp = Math.min(this.maxHp, Math.max(1, this.hp));
    this.mp = Math.min(this.maxMp, this.mp);
    if (this.playerRig) {
      updateCharacterRigEquipment(this.playerRig, char.appearance, char.equipped);
    }
    if (this.mounted && char.activeMountId && char.activeMountId !== this.mountedId && char.unlockedMounts.includes(char.activeMountId)) {
      this.attachLocalMount(char.activeMountId);
    } else if (this.mounted && (!char.activeMountId || !char.unlockedMounts.includes(char.activeMountId))) {
      this.dismount(true);
    }
    this.refreshLoreVisibility();
  }

  private attachLocalMount(mountId: MountId) {
    if (this.mountVisual) {
      this.mountVisual.root.parent?.remove(this.mountVisual.root);
      this.mountVisual.dispose();
      this.mountVisual = null;
    }
    const mv = buildMountModel(mountId, this.textures);
    mv.root.position.set(this.px, this.py, this.pz);
    mv.root.rotation.y = this.pYaw;
    this.scene.add(mv.root);
    this.mountVisual = mv;
    this.mounted = true;
    this.mountedId = mountId;
    this.mountDustTimer = 0;
  }

  dismount(silent = false) {
    if (!this.mounted && !this.mountVisual) return;
    if (this.mountVisual) {
      this.mountVisual.root.parent?.remove(this.mountVisual.root);
      this.mountVisual.dispose();
      this.mountVisual = null;
    }
    this.mounted = false;
    this.mountedId = null;
    if (this.playerRig) {
      this.playerRig.body.position.y = 0;
      this.playerRig.leftLeg.rotation.set(0, 0, 0);
      this.playerRig.rightLeg.rotation.set(0, 0, 0);
    }
    if (!silent) {
      this.spawnBurst(this.px, this.py + 0.8, this.pz, '#e8dcc0', 8, 2.4);
    }
  }

  toggleMount() {
    if (this.mode !== 'playing' || this.paused || this.isDead || !this.character) return;
    if (this.mounted) {
      this.dismount(false);
      soundEngine.sfxDodge();
      this.callbacks.onToast('Dismounted', 'info');
      return;
    }
    if (this.character.level < MOUNT_UNLOCK_LEVEL) {
      this.callbacks.onToast(`Mounts unlock at Level ${MOUNT_UNLOCK_LEVEL}! (Current: Lv ${this.character.level})`, 'warn');
      return;
    }
    if (this.sceneId !== 'overworld') {
      this.callbacks.onToast('Mounts cannot be summoned inside dungeons.', 'warn');
      return;
    }
    const mountId =
      this.character.activeMountId && this.character.unlockedMounts.includes(this.character.activeMountId)
        ? this.character.activeMountId
        : this.character.unlockedMounts[0] ?? 'oakhaven_steed';
    const def = MOUNTS[mountId] ?? MOUNTS.oakhaven_steed;
    this.attachLocalMount(mountId);
    soundEngine.sfxMagic();
    this.spawnRingPulse(this.px, this.py + 0.15, this.pz, 2.4, def.accentColor);
    this.spawnBurst(this.px, this.py + 0.9, this.pz, def.accentColor, 14, 3.8);
    this.callbacks.onToast(`Mounted ${def.name} (+${Math.round((def.speedMult - 1) * 100)}% speed)`, 'loot');
  }

  private refreshLoreVisibility() {
    if (!this.character) return;
    this.loreNodes.forEach((ln) => {
      if (ln.crystal) {
        const collected = this.character!.collectedLore.includes(ln.def.id);
        ln.crystal.visible = !collected;
      }
    });
  }

  healPlayer(hpAmount: number, mpAmount: number) {
    if (this.isDead) return;
    if (hpAmount > 0) {
      const gained = Math.min(hpAmount, this.maxHp - this.hp);
      this.hp = Math.min(this.maxHp, this.hp + hpAmount);
      if (gained > 0) this.pushDamageNumber(this.px, this.py + 2.2, this.pz, `+${Math.round(gained)}`, 'heal');
    }
    if (mpAmount > 0) {
      this.mp = Math.min(this.maxMp, this.mp + mpAmount);
    }
    soundEngine.sfxHeal();
    this.spawnBurst(this.px, this.py + 1.1, this.pz, '#5ef0a8', 12, 3.2);
  }

  teleportToZone(zoneId: string) {
    if (!this.character) return;
    if (this.sceneId !== 'overworld') this.enterOverworldAt(0, 7.5);
    const z = ZONES.find((zn) => zn.id === zoneId);
    if (!z) return;
    this.px = z.x;
    this.pz = z.z + (z.id === 'oakhaven' ? 7.5 : 4);
    this.py = getGroundHeight(this.px, this.pz, 'overworld');
    this.vy = 0;
    this.pYaw = Math.PI;
    this.camYaw = 0;
    this.targetedEnemyId = null;
    this.currentBiome = getBiomeAt(this.px, this.pz);
    this.spawnBurst(this.px, this.py + 1.0, this.pz, '#63c7ff', 18, 4.5);
    soundEngine.sfxMagic();
    this.callbacks.onToast(`Fast traveled to ${z.name}`, 'info');
  }

  setQuestBeacon(area: QuestMapArea | null) {
    this.activeQuestArea = area;
    if (!area || this.sceneId !== 'overworld') {
      this.questBeaconGroup.visible = false;
      return;
    }
    const col = area.kind === 'event' ? '#ff7a45' : area.kind === 'turnin' ? '#5ee69c' : '#ffd24d';
    (this.questBeaconRing.material as THREE.MeshBasicMaterial).color.set(col);
    (this.questBeaconPillar.material as THREE.MeshBasicMaterial).color.set(col);
    this.questBeaconGroup.position.set(area.x, getGroundHeight(area.x, area.z, 'overworld'), area.z);
    this.questBeaconGroup.visible = true;
  }

  setMultiplayerActive(active: boolean) {
    this.multiplayerActive = active;
    if (!active) {
      for (const e of this.enemies) {
        e.netOwnerId = null;
        e.targetX = undefined;
        e.targetZ = undefined;
      }
    }
  }

  getSceneEnemySeeds(): EnemySeedItem[] {
    const out: EnemySeedItem[] = [];
    for (const e of this.enemies) {
      if (e.def.kind === 'dummy' || e.isEventEnemy || e.id.startsWith('ev_')) continue;
      out.push({
        id: e.id,
        maxHp: e.maxHp,
        respawnTime: e.def.respawnTime,
        x: Number(e.homeX.toFixed(2)),
        z: Number(e.homeZ.toFixed(2)),
      });
    }
    return out;
  }

  applyRemoteEnemySnapshot(sceneId: SceneId, list: RemoteEnemySnapshot[]) {
    if (sceneId !== this.sceneId) return;
    const localId = this.character?.id ?? '';
    for (const snap of list) {
      const e = this.enemies.find((en) => en.id === snap.id);
      if (!e || e.def.kind === 'dummy' || e.isEventEnemy || e.id.startsWith('ev_')) continue;
      e.netOwnerId = snap.ownerId;
      e.hp = Math.min(e.maxHp, Math.max(0, snap.hp));
      if (!snap.alive && e.alive) {
        this.finalizeEnemyKill(e, false, false);
      } else if (snap.alive && !e.alive) {
        this.respawnEnemyVisual(e, snap.x, snap.z, snap.hp);
      } else if (snap.alive && snap.ownerId !== localId) {
        e.targetX = snap.x;
        e.targetZ = snap.z;
      }
    }
  }

  applyRemoteEnemyKilled(evt: EnemyKilledEvent) {
    if (evt.sceneId !== this.sceneId) return;
    const e = this.enemies.find((en) => en.id === evt.enemyId);
    if (!e || !e.alive) return;
    const localId = this.character?.id ?? '';
    const earned = localId !== '' && (evt.killerId === localId || evt.contributors.includes(localId));
    this.finalizeEnemyKill(e, earned, false);
  }

  applyRemoteEnemyRespawn(evt: EnemyRespawnEvent) {
    if (evt.sceneId !== this.sceneId) return;
    const e = this.enemies.find((en) => en.id === evt.enemyId);
    if (!e) return;
    this.respawnEnemyVisual(e, evt.x, evt.z, evt.hp);
  }

  private respawnEnemyVisual(e: ActiveEnemy, x: number, z: number, hp?: number) {
    e.alive = true;
    e.hp = hp !== undefined ? Math.min(e.maxHp, Math.max(1, hp)) : e.maxHp;
    e.x = x;
    e.z = z;
    e.y = getGroundHeight(e.x, e.z, this.sceneId);
    e.aggroed = false;
    e.netOwnerId = null;
    e.targetX = undefined;
    e.targetZ = undefined;
    e.hitFlashTimer = 0;
    e.respawnTimer = 0;
    e.visual.hitMaterials.forEach((m, i) => m.color.set(e.visual.baseColors[i]));
    e.visual.root.position.set(e.x, e.y, e.z);
    e.visual.root.visible = true;
  }

  syncRemotePlayers(players: RemotePlayerSnapshot[], localPlayerId: string) {
    const seen = new Set<string>();
    for (const p of players) {
      if (!p?.playerId || p.playerId === localPlayerId) continue;
      seen.add(p.playerId);
      const visualKey = `${p.appearance.gender}|${p.appearance.hairStyle}|${p.appearance.hairColor}|${p.appearance.skinTone}|${p.appearance.outfit}|${p.appearance.armorDye ?? ''}|${p.appearance.capeColor ?? ''}|${p.classId}`;
      const existing = this.remotePlayers.get(p.playerId);
      if (existing) {
        // Drop stale out-of-order position updates for this player
        if (typeof p.seq === 'number' && p.seq > 0 && p.seq < existing.lastSeq && p.sceneId === existing.data.sceneId) {
          continue;
        }
        if (typeof p.seq === 'number' && p.seq > 0) existing.lastSeq = p.seq;
        const sceneSwitched = p.sceneId !== existing.data.sceneId;
        if (existing.visualKey !== visualKey) {
          existing.rig.root.parent?.remove(existing.rig.root);
          existing.rig.dispose();
          const rig = buildCharacterRig(p.appearance, {}, this.textures);
          rig.root.position.set(p.x, p.y, p.z);
          rig.root.rotation.y = p.yaw;
          this.scene.add(rig.root);
          existing.rig = rig;
          existing.visualKey = visualKey;
        }
        if (sceneSwitched || Math.hypot(p.x - existing.x, p.z - existing.z) > 12) {
          existing.x = p.x;
          existing.y = p.y;
          existing.z = p.z;
          existing.yaw = p.yaw;
          existing.rig.root.position.set(p.x, p.y, p.z);
          existing.rig.root.rotation.y = p.yaw;
        }
        existing.data = p;
      } else {
        const rig = buildCharacterRig(p.appearance, {}, this.textures);
        rig.root.position.set(p.x, p.y, p.z);
        rig.root.rotation.y = p.yaw;
        rig.root.visible = p.sceneId === this.sceneId;
        this.scene.add(rig.root);
        this.remotePlayers.set(p.playerId, {
          rig,
          mountVisual: null,
          mountId: null,
          data: p,
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
          walkPhase: 0,
          visualKey,
          lastSeq: typeof p.seq === 'number' ? p.seq : 0,
        });
      }
    }
    for (const [id, entry] of this.remotePlayers) {
      if (!seen.has(id)) {
        entry.rig.root.parent?.remove(entry.rig.root);
        entry.rig.dispose();
        if (entry.mountVisual) {
          entry.mountVisual.root.parent?.remove(entry.mountVisual.root);
          entry.mountVisual.dispose();
        }
        this.remotePlayers.delete(id);
      }
    }
  }

  clearRemotePlayers() {
    for (const [, entry] of this.remotePlayers) {
      entry.rig.root.parent?.remove(entry.rig.root);
      entry.rig.dispose();
      if (entry.mountVisual) {
        entry.mountVisual.root.parent?.remove(entry.mountVisual.root);
        entry.mountVisual.dispose();
      }
    }
    this.remotePlayers.clear();
  }

  triggerBlock() {
    if (this.mode !== 'playing' || this.paused || this.isDead || this.blockCooldown > 0) return;
    soundEngine.unlock();
    this.blockTimer = 1.1;
    this.blockCooldown = 3.2;
    soundEngine.sfxShield();
    this.spawnRingPulse(this.px, this.py + 0.5, this.pz, 2.2, '#ffd966');

    // Immediate active interrupt check against nearby casting bosses/elites
    for (const e of this.enemies) {
      if (!e.alive || !e.castInterruptible || e.telegraphTimer <= 0) continue;
      if (Math.hypot(e.x - this.px, e.z - this.pz) <= 10.5) {
        this.interruptEnemyCast(e);
        return;
      }
    }
  }

  private interruptEnemyCast(e: ActiveEnemy) {
    e.telegraphTimer = 0;
    e.castInterruptible = false;
    e.staggerTimer = 2.4;
    if (e.telegraphMesh) e.telegraphMesh.visible = false;
    this.mp = Math.min(this.maxMp, this.mp + 12);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
    this.spawnRingPulse(e.x, e.y + 0.4, e.z, 5.2, '#ffd966');
    this.spawnBurst(e.x, e.y + 1.4, e.z, '#ffe580', 18, 5.6);
    this.pushDamageNumber(e.x, e.y + 2.5 * e.def.scale, e.z, 'PARRY!', 'crit');
    soundEngine.sfxHit(true);
    this.callbacks.onToast(`Interrupted ${e.def.name}! (+12 MP · Staggered)`, 'loot');
    this.callbacks.onBlockParry?.(true);
  }

  triggerWorldEvent(forcedKind?: WorldEventKind) {
    if (this.sceneId !== 'overworld') return;
    this.clearEventEntities();
    const kinds: WorldEventKind[] = ['invasion', 'village_defence', 'portal', 'merchant', 'rare_hunt', 'treasure'];
    const kind = forcedKind ?? kinds[Math.floor(Math.random() * kinds.length)];
    const zones = [
      { name: 'Briarwood Outskirts', x: -34, z: -26 },
      { name: 'Oakhaven Meadow', x: 24, z: 22 },
      { name: 'Elderwood Crossing', x: -48, z: 12 },
      { name: 'Frostpeak Pass', x: 56, z: -32 },
    ];
    const spot = kind === 'village_defence' ? { name: 'Oakhaven North Gate', x: 0, z: -24 } : zones[Math.floor(Math.random() * zones.length)];
    const meta: Record<WorldEventKind, { title: string; goal: number; gold: number; xp: number; enemy: EnemyKind; color: string }> = {
      invasion: { title: 'Goblin Raider Invasion', goal: 4, gold: 180, xp: 240, enemy: 'goblin', color: '#ff7a45' },
      village_defence: { title: 'Defend Oakhaven Gate', goal: 4, gold: 210, xp: 270, enemy: 'bandit', color: '#ff5c5c' },
      portal: { title: 'Aether Rift Surge', goal: 3, gold: 230, xp: 290, enemy: 'wisp', color: '#9e6bff' },
      merchant: { title: 'Caravan Guard Duty', goal: 3, gold: 200, xp: 220, enemy: 'wolf', color: '#ffd24d' },
      rare_hunt: { title: 'Alpha Hunt Bounty', goal: 1, gold: 260, xp: 340, enemy: 'alpha_wolf', color: '#ff4d6d' },
      treasure: { title: 'Sunken Hoard Discovery', goal: 2, gold: 240, xp: 220, enemy: 'skeleton', color: '#ffe570' },
    };
    const m = meta[kind];
    this.activeEvent = {
      id: `ev_${this.eventSeq++}`,
      kind,
      title: m.title,
      regionName: spot.name,
      x: spot.x,
      z: spot.z,
      timeLeft: 120,
      progress: 0,
      goal: m.goal,
      rewardGold: m.gold,
      rewardXp: m.xp,
    };

    // Visual Rift / Signal pillar at the event site
    this.eventPortalMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.22, 10, 28),
      new THREE.MeshBasicMaterial({ color: m.color, transparent: true, opacity: 0.85 })
    );
    this.eventPortalMesh.position.set(spot.x, getGroundHeight(spot.x, spot.z, 'overworld') + 2.6, spot.z);
    this.overworldGroup.add(this.eventPortalMesh);

    const def = ENEMIES[m.enemy];
    for (let i = 0; i < m.goal; i++) {
      const ang = (i / Math.max(1, m.goal)) * Math.PI * 2;
      const ex = spot.x + Math.cos(ang) * (m.goal === 1 ? 0 : 4.2);
      const ez = spot.z + Math.sin(ang) * (m.goal === 1 ? 0 : 4.2);
      const visual = buildEnemyModel(m.enemy, this.textures);
      const scale = kind === 'rare_hunt' ? def.scale * 1.25 : def.scale;
      visual.root.scale.setScalar(scale);
      const ey = getGroundHeight(ex, ez, 'overworld');
      visual.root.position.set(ex, ey, ez);
      const id = `ev_mob_${this.eventSeq}_${i}`;
      visual.root.userData = { enemyId: id };
      this.overworldGroup.add(visual.root);
      this.enemies.push({
        id,
        def: { ...def, tier: kind === 'rare_hunt' ? 'miniboss' : def.tier, respawnTime: 99999 },
        visual,
        homeX: ex,
        homeZ: ez,
        x: ex,
        z: ez,
        y: ey,
        yaw: ang,
        hp: Math.round(def.hp * (kind === 'rare_hunt' ? 1.45 : 1.05)),
        maxHp: Math.round(def.hp * (kind === 'rare_hunt' ? 1.45 : 1.05)),
        alive: true,
        respawnTimer: 99999,
        attackTimer: 0.8,
        hitFlashTimer: 0,
        swingAnim: 0,
        aggroed: false,
        telegraphTimer: 0,
        telegraphDuration: 1.4,
        telegraphRadius: 5.0,
        strafeSign: i % 2 === 0 ? 1 : -1,
        phase: 1,
        staggerTimer: 0,
        castInterruptible: false,
        isEventEnemy: true,
      });
    }

    soundEngine.sfxBossHorn();
    this.callbacks.onToast(`World Event: ${m.title} at ${spot.name}!`, 'warn');
  }

  teleportToEvent() {
    if (!this.activeEvent) return;
    if (this.sceneId !== 'overworld') this.enterOverworldAt(0, 7.5);
    this.px = this.activeEvent.x;
    this.pz = this.activeEvent.z + 7.5;
    this.py = getGroundHeight(this.px, this.pz, 'overworld');
    this.pYaw = Math.PI;
    this.camYaw = 0;
    this.spawnBurst(this.px, this.py + 1.0, this.pz, '#ffbe66', 16, 4.2);
    this.callbacks.onToast(`Arrived at ${this.activeEvent.title}`, 'info');
  }

  private clearEventEntities() {
    if (this.eventPortalMesh) {
      this.eventPortalMesh.parent?.remove(this.eventPortalMesh);
      (this.eventPortalMesh.material as THREE.Material).dispose();
      this.eventPortalMesh.geometry.dispose();
      this.eventPortalMesh = null;
    }
    this.enemies = this.enemies.filter((e) => {
      if (!e.isEventEnemy) return true;
      e.visual.root.parent?.remove(e.visual.root);
      e.telegraphMesh?.parent?.remove(e.telegraphMesh);
      return false;
    });
  }

  enterDungeon(dungeonId: DungeonId = 'hollow_crypt') {
    if (this.mounted) {
      this.dismount(true);
      this.callbacks.onToast('Dismounted inside the dungeon.', 'info');
    }
    this.targetedEnemyId = null;
    this.clearTransientFx();
    this.openedChestIds.delete('chest_dungeon_ward');
    this.openedChestIds.delete('chest_dungeon_final');
    this.openedChestIds.delete('chest_ember_ward');
    this.openedChestIds.delete('chest_ember_final');
    this.openedChestIds.delete('chest_tomb_ward');
    this.openedChestIds.delete('chest_tomb_final');
    this.px = DUNGEON_SPAWN_POS.x;
    this.pz = DUNGEON_SPAWN_POS.z;
    this.py = 0;
    this.vy = 0;
    // Fix Bug #2: spawn facing North (-Z) into the dungeon rooms, camera behind player at +Z
    this.pYaw = Math.PI;
    this.camYaw = 0;
    this.setSceneVisibility(dungeonId, 'playing');
    this.spawnSceneEnemies(dungeonId);
    this.rebuildChests();
    this.callbacks.onSceneChanged(dungeonId);
    this.callbacks.onToast(`Entered ${DUNGEONS[dungeonId].name}`, 'warn');
    soundEngine.sfxBossHorn();
  }

  enterOverworldAt(x: number, z: number) {
    this.targetedEnemyId = null;
    this.clearTransientFx();
    this.px = x;
    this.pz = z;
    this.py = getGroundHeight(x, z, 'overworld');
    this.vy = 0;
    this.pYaw = Math.PI;
    this.camYaw = 0;
    this.currentBiome = getBiomeAt(x, z);
    this.setSceneVisibility('overworld', 'playing');
    this.spawnSceneEnemies('overworld');
    this.rebuildChests();
    this.callbacks.onSceneChanged('overworld');
  }

  // ---- COMBAT & CLASS PASSIVES ----
  private getEffectiveAtk(): number {
    if (!this.character) return 10;
    const stats = computeCharacterStats(this.character);
    let atk = stats.atk * (this.buffTimer > 0 ? 1 + this.buffPower : 1);
    // Passive: Berserker Bloodlust (+up to 35% ATK as HP drops)
    if (this.character.classId === 'berserker') {
      const missingRatio = 1 - Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
      atk *= 1 + missingRatio * 0.35;
    }
    return atk;
  }

  triggerBasicAttack() {
    if (this.mode !== 'playing' || this.paused || !this.character || this.isDead || this.basicAtkCooldown > 0) return;
    if (this.mounted) this.dismount(true);
    soundEngine.unlock();
    const cls = CLASSES[this.character.classId];
    const stats = computeCharacterStats(this.character);
    const atkPower = this.getEffectiveAtk();

    this.basicAtkCooldown =
      this.character.classId === 'rogue' ? 0.35 :
      this.character.classId === 'mage' || this.character.classId === 'necromancer' ? 0.55 :
      this.character.classId === 'ranger' ? 0.44 : 0.48;
    this.attackSwingTimer = 0.28;
    this.attackComboStep = (this.attackComboStep + 1) % 2;

    // Passive: Spellblade Spellweave shaves 0.5s off cooldowns on basic attacks
    const isRanged =
      this.character.classId === 'mage' ||
      this.character.classId === 'ranger' ||
      this.character.classId === 'necromancer';

    if (isRanged) {
      const range = this.character.classId === 'ranger' ? 22 : 19;
      const target = this.getOrAcquireTarget(range);
      this.facePoint(
        target ? target.x : this.px + Math.sin(this.pYaw) * 8,
        target ? target.z : this.pz + Math.cos(this.pYaw) * 8
      );
      let crit = stats.crit;
      if (this.character.classId === 'ranger' && target && Math.hypot(target.x - this.px, target.z - this.pz) > 7) {
        crit += 15; // Deadeye passive
      }
      const mult = this.character.classId === 'mage' ? 1.12 : 1.05; // Aether Conduit passive
      this.spawnProjectile(cls.color, mult * atkPower, crit, this.character.classId === 'ranger' ? 1.6 : 2.3, target);
      if (this.character.classId === 'mage') this.mp = Math.min(this.maxMp, this.mp + 6);
      soundEngine.sfxMagic();
      return;
    }

    soundEngine.sfxSwing();
    this.spawnSlashArc(cls.accent, 2.8);
    const target = this.getOrAcquireTarget(4.6);
    if (target) this.facePoint(target.x, target.z);

    let hitAny = false;
    this.enemies.forEach((e) => {
      if (!e.alive) return;
      const dist = Math.hypot(e.x - this.px, e.z - this.pz);
      if (dist <= 4.35 + e.def.scale * 0.65) {
        const isCrit = Math.random() * 100 < stats.crit;
        const dmg = this.calcDamage(atkPower * (this.attackComboStep === 1 ? 1.12 : 1.0), e.def.def, isCrit);
        this.damageEnemy(e, dmg, isCrit, true);
        hitAny = true;
      }
    });
    if (hitAny) {
      this.mp = Math.min(this.maxMp, this.mp + 5);
      if (this.character.classId === 'spellblade') {
        for (const k of Object.keys(this.skillCooldowns)) {
          this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - 0.5);
        }
      }
    }
  }

  triggerAbility(slotIndex: number) {
    if (this.mode !== 'playing' || this.paused || !this.character || this.isDead) return;
    if (this.mounted) this.dismount(true);
    soundEngine.unlock();
    const cls = CLASSES[this.character.classId];
    const ability: AbilityDef | undefined = cls.abilities[slotIndex];
    if (!ability) return;
    const rank = this.character.classProgress[this.character.classId]?.rank ?? 1;
    if (rank < ability.unlockRank) {
      this.callbacks.onToast(`Requires ${cls.name} Rank ${ability.unlockRank}`, 'warn');
      return;
    }
    if ((this.skillCooldowns[ability.id] ?? 0) > 0) return;
    if (this.mp < ability.manaCost) {
      this.callbacks.onToast('Not enough mana', 'warn');
      return;
    }

    this.mp -= ability.manaCost;
    this.skillCooldowns[ability.id] = ability.cooldown;
    const stats = computeCharacterStats(this.character);
    const spellBonus = this.character.classId === 'mage' ? 1.12 : 1.0;
    const atkPower = this.getEffectiveAtk() * spellBonus;

    if (ability.kind === 'heal') {
      this.castAnimTimer = 0.4;
      const healAmt = Math.round(this.maxHp * ability.power);
      this.healPlayer(healAmt, 0);
      this.spawnRingPulse(this.px, this.py + 0.15, this.pz, 4.2, ability.color);
    } else if (ability.kind === 'buff') {
      this.castAnimTimer = 0.4;
      this.buffTimer = ability.duration ?? 8;
      this.buffPower = ability.power;
      this.healPlayer(Math.round(this.maxHp * (this.character.classId === 'sunblade' ? 0.25 : 0.18)), 0);
      this.spawnRingPulse(this.px, this.py + 0.15, this.pz, 4.5, ability.color);
      this.callbacks.onToast(`${ability.name} active`, 'info');
    } else if (ability.kind === 'drain') {
      this.castAnimTimer = 0.36;
      const rad = ability.radius ?? 6.5;
      this.spawnRingPulse(this.px, this.py + 0.2, this.pz, rad, ability.color);
      this.spawnBurst(this.px, this.py + 1.0, this.pz, ability.color, 18, 4.8);
      soundEngine.sfxMagic();
      let totalDmg = 0;
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        if (Math.hypot(e.x - this.px, e.z - this.pz) <= rad + e.def.scale * 0.6) {
          const isCrit = Math.random() * 100 < stats.crit + 8;
          const dmg = this.calcDamage(atkPower * ability.power, e.def.def, isCrit);
          this.damageEnemy(e, dmg, isCrit, false);
          totalDmg += dmg;
        }
      });
      if (totalDmg > 0) this.healPlayer(Math.round(totalDmg * 0.38), 0);
    } else if (ability.kind === 'projectile') {
      this.castAnimTimer = 0.32;
      const target = this.getOrAcquireTarget(ability.range);
      if (target) this.facePoint(target.x, target.z);
      let crit = stats.crit + 8;
      if (this.character.classId === 'ranger' && target && Math.hypot(target.x - this.px, target.z - this.pz) > 7) {
        crit += 15;
      }
      this.spawnProjectile(ability.color, atkPower * ability.power, crit, ability.radius ?? 3.5, target);
      soundEngine.sfxMagic();
    } else if (ability.kind === 'aoe') {
      this.attackSwingTimer = 0.36;
      const rad = ability.radius ?? 5.5;
      this.spawnRingPulse(this.px, this.py + 0.2, this.pz, rad, ability.color);
      this.spawnBurst(this.px, this.py + 1.0, this.pz, ability.color, 18, 5.2);
      soundEngine.sfxMagic();
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        const d = Math.hypot(e.x - this.px, e.z - this.pz);
        if (d <= rad + e.def.scale * 0.5) {
          const isCrit = Math.random() * 100 < stats.crit + 6;
          this.damageEnemy(e, this.calcDamage(atkPower * ability.power, e.def.def, isCrit), isCrit, false);
        }
      });
    } else if (ability.kind === 'dash') {
      const target = this.getOrAcquireTarget(ability.range + 3);
      let dx = Math.sin(this.pYaw);
      let dz = Math.cos(this.pYaw);
      if (target) {
        const tx = target.x - this.px;
        const tz = target.z - this.pz;
        const tl = Math.max(0.001, Math.hypot(tx, tz));
        dx = tx / tl;
        dz = tz / tl;
        this.pYaw = Math.atan2(dx, dz);
      }
      this.movePlayerBy(dx * 5.8, dz * 5.8);
      this.spawnRingPulse(this.px, this.py + 0.2, this.pz, ability.radius ?? 4.2, ability.color);
      this.spawnBurst(this.px, this.py + 1.0, this.pz, ability.color, 16, 4.4);
      soundEngine.sfxDodge();
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        if (Math.hypot(e.x - this.px, e.z - this.pz) <= (ability.radius ?? 4.5) + e.def.scale * 0.5) {
          const isCrit = Math.random() * 100 < stats.crit + 12;
          this.damageEnemy(e, this.calcDamage(atkPower * ability.power, e.def.def, isCrit), isCrit, true);
        }
      });
    } else {
      // Heavy melee strike
      this.attackSwingTimer = 0.34;
      soundEngine.sfxSwing();
      this.spawnSlashArc(ability.color, 3.6);
      const target = this.getOrAcquireTarget(ability.range + 1);
      if (target) this.facePoint(target.x, target.z);
      this.enemies.forEach((e) => {
        if (!e.alive) return;
        if (Math.hypot(e.x - this.px, e.z - this.pz) <= ability.range + e.def.scale * 0.7) {
          const isCrit = Math.random() * 100 < stats.crit + 12;
          this.damageEnemy(e, this.calcDamage(atkPower * ability.power, e.def.def, isCrit), isCrit, true);
        }
      });
    }
  }

  triggerJump() {
    if (this.mode !== 'playing' || this.paused || !this.isGrounded || this.isDead) return;
    this.vy = 10.6;
    this.isGrounded = false;
  }

  triggerDodge() {
    if (this.mode !== 'playing' || this.paused || this.dodgeCooldown > 0 || this.isDead) return;
    const { mx, mz } = this.getMoveVector();
    if (Math.hypot(mx, mz) > 0.1) {
      this.dodgeDirX = mx;
      this.dodgeDirZ = mz;
      this.pYaw = Math.atan2(mx, mz);
    } else {
      // Model forward is (+sin(yaw), +cos(yaw))
      this.dodgeDirX = Math.sin(this.pYaw);
      this.dodgeDirZ = Math.cos(this.pYaw);
    }
    this.dodgeTimer = 0.24;
    this.dodgeCooldown = 1.8;
    this.invulnTimer = 0.45;
    soundEngine.sfxDodge();
    this.spawnBurst(this.px, this.py + 0.5, this.pz, '#e8f4ff', 9, 2.8);
  }

  cycleTarget() {
    const alive = this.enemies
      .filter((e) => e.alive && Math.hypot(e.x - this.px, e.z - this.pz) < 30)
      .sort((a, b) => Math.hypot(a.x - this.px, a.z - this.pz) - Math.hypot(b.x - this.px, b.z - this.pz));
    if (alive.length === 0) {
      this.targetedEnemyId = null;
      return;
    }
    const idx = alive.findIndex((e) => e.id === this.targetedEnemyId);
    this.targetedEnemyId = alive[(idx + 1) % alive.length].id;
  }

  triggerInteract() {
    if (this.mode !== 'playing' || this.paused || this.isDead) return;
    const prompt = this.computeInteractPrompt();
    if (!prompt) return;

    if (prompt.kind === 'npc') {
      if (this.mounted) this.dismount(true);
      soundEngine.sfxNpc();
      this.callbacks.onInteractNpc(prompt.id);
    } else if (prompt.kind === 'portal') {
      this.enterDungeon(prompt.id as DungeonId);
    } else if (prompt.kind === 'returnPortal') {
      const d = this.sceneId !== 'overworld' ? DUNGEONS[this.sceneId] : DUNGEONS.hollow_crypt;
      this.enterOverworldAt(d.returnX, d.returnZ);
      this.callbacks.onToast(`Returned from ${d.name}`, 'info');
    } else if (prompt.kind === 'chest') {
      const ch = this.chests.find((c) => c.id === prompt.id);
      if (ch && !ch.opened) {
        ch.opened = true;
        this.openedChestIds.add(ch.id);
        ch.lid.rotation.x = -1.65;
        ch.glow.visible = false;
        soundEngine.sfxLoot();
        this.spawnBurst(ch.x, (ch.scene === 'overworld' ? getGroundHeight(ch.x, ch.z) : 0) + 1.0, ch.z, '#ffd966', 18, 4.4);
        this.callbacks.onChestOpened(ch.id, ch.rewardGold, ch.rewardItems);
      }
    } else if (prompt.kind === 'gather') {
      const node = this.gatherNodes.find((n) => n.def.id === prompt.id);
      if (node && node.available) {
        node.available = false;
        node.respawnTimer = node.def.respawnTime;
        node.group.visible = false;
        const qty = Math.floor(node.def.minQty + Math.random() * (node.def.maxQty - node.def.minQty + 1));
        soundEngine.sfxLoot();
        this.spawnBurst(node.def.x, getGroundHeight(node.def.x, node.def.z) + 0.9, node.def.z, '#8ef0a8', 14, 3.8);
        this.callbacks.onGatherNode(node.def.id, node.def.itemId, qty, node.def.label);
      }
    } else if (prompt.kind === 'lore') {
      const ln = this.loreNodes.find((l) => l.def.id === prompt.id);
      if (ln && this.character && !this.character.collectedLore.includes(ln.def.id)) {
        soundEngine.sfxLevelUp();
        this.spawnBurst(ln.def.x, getGroundHeight(ln.def.x, ln.def.z) + 1.8, ln.def.z, '#ffe599', 22, 4.6);
        this.callbacks.onLoreCollected(ln.def.id);
      }
    }
  }

  // ---- INTERNAL COMBAT & FX ----
  private rebuildPlayerRig() {
    if (this.playerRig) {
      this.playerRig.root.parent?.remove(this.playerRig.root);
      this.playerRig.dispose();
    }
    if (!this.character) return;
    this.playerRig = buildCharacterRig(this.character.appearance, this.character.equipped, this.textures);
    this.playerRig.root.position.set(this.px, this.py, this.pz);
    this.playerRig.root.rotation.y = this.pYaw;
    this.scene.add(this.playerRig.root);
  }

  private getOrAcquireTarget(maxDist: number): ActiveEnemy | null {
    if (this.targetedEnemyId) {
      const t = this.enemies.find((e) => e.id === this.targetedEnemyId && e.alive);
      if (t && Math.hypot(t.x - this.px, t.z - this.pz) <= maxDist + 3) return t;
    }
    let best: ActiveEnemy | null = null;
    let bestDist = maxDist;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (best) this.targetedEnemyId = best.id;
    return best;
  }

  private facePoint(x: number, z: number) {
    // Character forward is +Z -> yaw = atan2(dx, dz)
    this.pYaw = Math.atan2(x - this.px, z - this.pz);
  }

  private calcDamage(atk: number, enemyDef: number, isCrit: boolean): number {
    const raw = atk * (0.9 + Math.random() * 0.22) - enemyDef * 0.45;
    const clamped = Math.max(4, raw);
    return Math.round(isCrit ? clamped * 1.72 : clamped);
  }

  private damageEnemy(e: ActiveEnemy, amount: number, isCrit: boolean, isMelee = false) {
    if (!e.alive) return;
    const bonusMult = e.staggerTimer > 0 ? 1.3 : 1;
    const finalAmt = Math.round(amount * bonusMult);
    const isSharedEnemy =
      this.multiplayerActive && e.def.kind !== 'dummy' && !e.isEventEnemy && !e.id.startsWith('ev_');

    let totalHitDmg = finalAmt;
    e.hitFlashTimer = 0.14;
    e.aggroed = e.def.kind !== 'dummy';
    this.inCombatTimer = 5;
    this.targetedEnemyId = e.id;

    // Combo Counter (×1 → ×5) with class finisher bonus at 5 hits
    if (e.def.kind !== 'dummy') {
      this.comboCount = Math.min(5, this.comboCount + 1);
      this.comboTimer = 4.5;
      if (this.comboCount >= 5 && this.character) {
        const clsName = CLASSES[this.character.classId].name;
        this.comboBanner = `${clsName} Finisher!`;
        this.comboBannerTimer = 1.6;
        this.comboCount = 0;
        const finDmg = Math.round(finalAmt * 0.55);
        totalHitDmg += finDmg;
        this.mp = Math.min(this.maxMp, this.mp + 10);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
        this.spawnRingPulse(e.x, e.y + 0.3, e.z, 3.8, CLASSES[this.character.classId].accent);
        this.pushDamageNumber(e.x, e.y + 2.35 * e.def.scale, e.z, `FINISHER +${finDmg}!`, 'crit');
        this.callbacks.onComboFinisher?.(5);
      }
    }

    // Apply optimistic HP locally; in multiplayer never drop below 1 until server confirms kill
    e.hp = isSharedEnemy ? Math.max(1, e.hp - totalHitDmg) : Math.max(0, e.hp - totalHitDmg);

    // Skill-based interrupt check if enemy is casting
    if (!isMelee && e.castInterruptible && e.telegraphTimer > 0 && Math.random() < 0.65) {
      this.interruptEnemyCast(e);
    }

    // Boss Phase 2 enrage transition at 50% HP
    const isBossUnit = e.def.tier === 'boss' || e.def.tier === 'worldboss';
    if (isBossUnit && e.phase === 1 && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
      e.phase = 2;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
      this.spawnRingPulse(e.x, e.y + 0.35, e.z, 9.0, '#ff3366');
      this.spawnBurst(e.x, e.y + 1.8, e.z, '#ff3366', 28, 6.2);
      soundEngine.sfxBossHorn();
      this.callbacks.onToast(`${e.def.name} enters Phase 2 — ENRAGED!`, 'warn');
    }

    // Crit-based class passives
    if (isCrit && this.character) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      if (this.character.classId === 'rogue') {
        this.mp = Math.min(this.maxMp, this.mp + 8); // Lethal Tempo
      } else if (this.character.classId === 'paladin') {
        this.healPlayer(Math.max(4, Math.round(this.maxHp * 0.06)), 0); // Aegis of Light
      }
    }

    soundEngine.sfxHit(isCrit);
    this.pushDamageNumber(e.x, e.y + 1.8 * e.def.scale, e.z, isCrit ? `${finalAmt}!` : `${finalAmt}`, isCrit ? 'crit' : 'normal');
    this.spawnBurst(e.x, e.y + 1.1 * e.def.scale, e.z, isCrit ? '#ffdd57' : '#ff7b54', isCrit ? 12 : 6, 3.8);

    // Subtle knockback on non-bosses (only when locally owned or offline)
    const ownedByOther = Boolean(e.netOwnerId && this.character && e.netOwnerId !== this.character.id);
    if (e.def.tier === 'normal' && e.def.kind !== 'dummy' && !ownedByOther) {
      const dx = e.x - this.px;
      const dz = e.z - this.pz;
      const dl = Math.max(0.01, Math.hypot(dx, dz));
      e.x += (dx / dl) * 0.45;
      e.z += (dz / dl) * 0.45;
    }

    if (isSharedEnemy) {
      // Authoritative kill/loot is handled exclusively when the realm server emits enemy:killed
      this.callbacks.onLocalEnemyHit?.(this.sceneId, e.id, totalHitDmg, e.maxHp, e.def.respawnTime, e.x, e.z);
      return;
    }

    if (e.hp <= 0) {
      this.finalizeEnemyKill(e, true, isMelee);
    }
  }

  private finalizeEnemyKill(e: ActiveEnemy, grantRewards: boolean, isMelee = false) {
    if (!e.alive) return;
    e.alive = false;
    e.hp = 0;
    e.respawnTimer = e.def.respawnTime;
    e.hitFlashTimer = 0;
    e.phase = 1;
    e.staggerTimer = 0;
    e.castInterruptible = false;
    e.netOwnerId = null;
    e.targetX = undefined;
    e.targetZ = undefined;
    e.visual.hitMaterials.forEach((m, i) => m.color.set(e.visual.baseColors[i]));
    e.visual.root.visible = false;
    if (e.telegraphMesh) {
      e.telegraphMesh.visible = false;
      e.telegraphTimer = 0;
    }
    if (this.targetedEnemyId === e.id) this.targetedEnemyId = null;

    const isBig = e.def.tier === 'boss' || e.def.tier === 'worldboss';
    this.spawnBurst(e.x, e.y + 1.1, e.z, isBig ? '#c98aff' : '#ffd26b', isBig ? 34 : 16, 5.4);

    if (grantRewards) {
      // On-kill class passives
      if (this.character && e.def.kind !== 'dummy') {
        if (this.character.classId === 'warrior' && isMelee) {
          this.healPlayer(12, 0);
        } else if (this.character.classId === 'necromancer') {
          this.healPlayer(Math.round(this.maxHp * 0.1), Math.round(this.maxMp * 0.12));
        }
      }

      const gold =
        e.def.goldMax > 0 ? Math.floor(e.def.goldMin + Math.random() * (e.def.goldMax - e.def.goldMin + 1)) : 0;
      const drops: { itemId: string; qty: number }[] = [];
      e.def.drops.forEach((d) => {
        if (Math.random() <= d.chance) {
          const qty = d.min && d.max ? Math.floor(d.min + Math.random() * (d.max - d.min + 1)) : 1;
          drops.push({ itemId: d.itemId, qty });
        }
      });
      this.callbacks.onEnemyKilled(e.def.kind, e.def.xp, gold, drops);
      if (e.isEventEnemy && this.activeEvent) {
        this.activeEvent = {
          ...this.activeEvent,
          progress: Math.min(this.activeEvent.goal, this.activeEvent.progress + 1),
        };
        if (this.activeEvent.progress >= this.activeEvent.goal) {
          const finished = { ...this.activeEvent };
          this.activeEvent = null;
          this.eventNextTimer = 75;
          this.clearEventEntities();
          soundEngine.sfxLevelUp();
          this.callbacks.onToast(`World Event Cleared: ${finished.title}!`, 'loot');
          this.callbacks.onEventCleared?.(finished);
        }
      }
      if (this.sceneId !== 'overworld' && e.def.kind === DUNGEONS[this.sceneId].bossKind) {
        this.callbacks.onDungeonCleared(this.sceneId);
      }
    }
  }

  private damagePlayer(rawAtk: number, sourceLabel?: string) {
    if (this.isDead || this.invulnTimer > 0 || !this.character) return;
    const stats = computeCharacterStats(this.character);
    let dmg = Math.max(2, rawAtk * (0.9 + Math.random() * 0.2) - stats.def * 0.42);
    // Mitigation passives & Active Block/Parry (65% reduction!)
    if (this.blockTimer > 0) {
      dmg *= 0.35;
      this.mp = Math.min(this.maxMp, this.mp + 6);
      this.pushDamageNumber(this.px, this.py + 2.6, this.pz, 'BLOCK!', 'heal');
      soundEngine.sfxShield();
      this.callbacks.onBlockParry?.(false);
    }
    if (this.character.classId === 'warrior') dmg *= 0.9; // Iron Resolve
    else if (this.character.classId === 'guardian' && this.hp > this.maxHp * 0.3) dmg *= 0.82; // Stonewall
    const finalDmg = Math.max(2, Math.round(dmg));
    this.hp = Math.max(0, this.hp - finalDmg);
    this.inCombatTimer = 5;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
    this.pushDamageNumber(this.px, this.py + 2.2, this.pz, `-${finalDmg}`, 'player');
    soundEngine.sfxHit(false);
    if (sourceLabel) this.callbacks.onToast(sourceLabel, 'warn');

    if (this.hp <= 0) {
      this.isDead = true;
      this.respawnTimer = 4.2;
      this.callbacks.onToast('You have fallen! Returning to Oakhaven...', 'warn');
    }
  }

  private spawnProjectile(color: string, atkPower: number, critChance: number, radius: number, target: ActiveEnemy | null) {
    const startX = this.px;
    const startY = this.py + 1.35;
    const startZ = this.pz;
    // Model forward is (+sin(yaw), +cos(yaw))
    let dx = Math.sin(this.pYaw);
    let dz = Math.cos(this.pYaw);
    let dy = 0;
    if (target) {
      const tx = target.x - startX;
      const ty = target.y + 1.1 * target.def.scale - startY;
      const tz = target.z - startZ;
      const len = Math.max(0.01, Math.hypot(tx, ty, tz));
      dx = tx / len;
      dy = ty / len;
      dz = tz / len;
    }
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.character?.classId === 'ranger' ? 0.16 : 0.32, 10, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    mesh.position.set(startX, startY, startZ);
    this.fxGroup.add(mesh);
    this.projectiles.push({
      mesh,
      x: startX,
      y: startY,
      z: startZ,
      vx: dx * 24,
      vy: dy * 24,
      vz: dz * 24,
      life: 1.5,
      damage: atkPower,
      critChance,
      radius,
      color,
      targetId: target?.id,
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: string, count: number, speed: number) {
    // Soft glowing additive sprites — zero blocky cube particles!
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.particleGlow,
        color,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      const baseScale = 0.42 + Math.random() * 0.52;
      sp.scale.setScalar(baseScale);
      sp.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.8) * speed;
      this.fxGroup.add(sp);
      this.particles.push({
        sprite: sp,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * speed * 0.72,
        vz: Math.sin(a) * spd,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
        baseScale,
      });
    }
  }

  private spawnSlashArc(color: string, radius: number) {
    // Wrap ring in group rotated by pYaw so arc ALWAYS sweeps in front (+Z local) of the hero
    const group = new THREE.Group();
    group.position.set(this.px, this.py + 1.15, this.pz);
    group.rotation.y = this.pYaw;

    const geo = new THREE.RingGeometry(radius * 0.55, radius, 16, 1, Math.PI * 0.08, Math.PI * 0.84);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
    const mesh = new THREE.Mesh(geo, mat);
    // Rotate +X around X by +PI/2 so local +Y maps to +Z (hero front!)
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = 0.45;
    group.add(mesh);

    this.fxGroup.add(group);
    this.slashArcs.push({ obj: group, mat, geo, life: 0.22, maxLife: 0.22 });
  }

  private spawnRingPulse(x: number, y: number, z: number, radius: number, color: string) {
    const geo = new THREE.RingGeometry(radius * 0.75, radius, 32);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    this.fxGroup.add(m);
    this.slashArcs.push({ obj: m, mat, geo, life: 0.36, maxLife: 0.36 });
  }

  private clearTransientFx() {
    this.projectiles.forEach((p) => {
      this.fxGroup.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
      p.mesh.geometry.dispose();
    });
    this.projectiles = [];
    this.particles.forEach((p) => {
      this.fxGroup.remove(p.sprite);
      p.sprite.material.dispose();
    });
    this.particles = [];
    this.slashArcs.forEach((s) => {
      this.fxGroup.remove(s.obj);
      s.mat.dispose();
      s.geo.dispose();
    });
    this.slashArcs = [];
  }

  private pushDamageNumber(wx: number, wy: number, wz: number, text: string, kind: DamageNumberEvent['kind']) {
    if (!this.settings.showDamageNumbers) return;
    _proj.set(wx, wy, wz).project(this.camera);
    if (_proj.z > 1) return;
    const x = (_proj.x * 0.5 + 0.5) * (this.container.clientWidth || window.innerWidth);
    const y = (-_proj.y * 0.5 + 0.5) * (this.container.clientHeight || window.innerHeight);
    this.callbacks.onDamageNumber({
      id: this.dmgSeq++,
      x: x + (Math.random() - 0.5) * 24,
      y,
      text,
      kind,
    });
  }

  // ---- MOVEMENT & INPUT ----
  private getMoveVector(): { mx: number; mz: number } {
    if (this.paused) return { mx: 0, mz: 0 };
    let f = 0;
    let r = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) f += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) f -= 1;
    if (this.keys.has('KeyD')) r += 1;
    if (this.keys.has('KeyA')) r -= 1;

    f += -this.joyY;
    r += this.joyX;

    if (Math.abs(f) < 0.01 && Math.abs(r) < 0.01) return { mx: 0, mz: 0 };
    // With camYaw=0 camera is at +Z looking -Z, so forward is (0,-1) and right is (+1,0)
    const forwardX = -Math.sin(this.camYaw);
    const forwardZ = -Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    let mx = forwardX * f + rightX * r;
    let mz = forwardZ * f + rightZ * r;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    return { mx, mz };
  }

  private movePlayerBy(dx: number, dz: number) {
    let nx = this.px + dx;
    let nz = this.pz + dz;

    if (this.sceneId !== 'overworld') {
      const cl = clampDungeonPosition(nx, nz);
      nx = cl.x;
      nz = cl.z;
    } else {
      const dist = Math.hypot(nx, nz);
      if (dist > WORLD_RADIUS - 3.5) {
        const s = (WORLD_RADIUS - 3.5) / dist;
        nx *= s;
        nz *= s;
      }
      for (const c of OVERWORLD_COLLIDERS) {
        const vx = nx - c.x;
        const vz = nz - c.z;
        const d = Math.hypot(vx, vz);
        const minR = c.r + 0.65;
        if (d < minR && d > 0.0001) {
          nx = c.x + (vx / d) * minR;
          nz = c.z + (vz / d) * minR;
        }
      }
    }

    this.px = nx;
    this.pz = nz;
  }

  private computeInteractPrompt(): InteractPrompt | null {
    if (this.sceneId === 'overworld') {
      let closestNpc: { id: string; name: string; title: string; d: number } | null = null;
      for (const npc of NPCS) {
        const d = Math.hypot(npc.x - this.px, npc.z - this.pz);
        if (d < 4.5 && (!closestNpc || d < closestNpc.d)) {
          closestNpc = { id: npc.id, name: npc.name, title: npc.title, d };
        }
      }
      if (closestNpc) {
        return { id: closestNpc.id, kind: 'npc', label: `Talk to ${closestNpc.name}`, sublabel: closestNpc.title };
      }

      for (const dDef of Object.values(DUNGEONS)) {
        if (Math.hypot(dDef.portalX - this.px, dDef.portalZ - this.pz) < 5.2) {
          return { id: dDef.id, kind: 'portal', label: `Enter ${dDef.name}`, sublabel: `Dungeon · ${dDef.levelRange}` };
        }
      }

      for (const ln of this.loreNodes) {
        if (this.character && !this.character.collectedLore.includes(ln.def.id)) {
          if (Math.hypot(ln.def.x - this.px, ln.def.z - this.pz) < 4.2) {
            return { id: ln.def.id, kind: 'lore', label: `Read ${ln.def.title}`, sublabel: `Lore Monument · +${ln.def.rewardXp} XP` };
          }
        }
      }

      for (const gn of this.gatherNodes) {
        if (gn.available && Math.hypot(gn.def.x - this.px, gn.def.z - this.pz) < 3.8) {
          return { id: gn.def.id, kind: 'gather', label: `Gather ${gn.def.label}`, sublabel: ITEMS[gn.def.itemId]?.name };
        }
      }
    } else {
      const rd = Math.hypot(DUNGEON_RETURN_POS.x - this.px, DUNGEON_RETURN_POS.z - this.pz);
      if (rd < 4.8) {
        return { id: 'exit_dungeon', kind: 'returnPortal', label: 'Leave Dungeon', sublabel: 'Return to Valenreach' };
      }
    }

    for (const ch of this.chests) {
      if (ch.scene === this.sceneId && !ch.opened && Math.hypot(ch.x - this.px, ch.z - this.pz) < 4.0) {
        return { id: ch.id, kind: 'chest', label: 'Open Treasure Chest', sublabel: 'Loot & Gold' };
      }
    }

    return null;
  }

  // ---- MAIN LOOP ----
  private scheduleNext() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick() {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Gentle shared world animations
    if (this.fountainFlame) {
      this.fountainFlame.rotation.y += dt * 1.4;
      this.fountainFlame.position.y = 5.15 + Math.sin(this.elapsed * 2.5) * 0.22;
    }
    if (this.waterMesh) this.waterMesh.position.y = Math.sin(this.elapsed * 1.4) * 0.04;
    if (this.coveWaterMesh) this.coveWaterMesh.position.y = -0.22 + Math.sin(this.elapsed * 1.2) * 0.05;
    this.lavaMeshes.forEach((lm, i) => {
      (lm.material as THREE.MeshBasicMaterial).opacity = 0.78 + Math.sin(this.elapsed * 2.5 + i) * 0.14;
    });
    this.portalSwirls.forEach((swirl) => {
      swirl.rotation.z += dt * 1.8;
    });
    if (this.returnPortalSwirl) this.returnPortalSwirl.rotation.z -= dt * 1.8;

    this.loreNodes.forEach((ln, i) => {
      if (ln.crystal && ln.crystal.visible) {
        ln.crystal.rotation.y += dt * 1.6;
        ln.crystal.position.y = 2.6 + Math.sin(this.elapsed * 2.4 + i) * 0.18;
      }
    });

    this.fireMeshes.forEach((f, i) => {
      const s = 0.88 + Math.sin(this.elapsed * 9 + i * 2) * 0.14;
      f.scale.set(s, 0.9 + Math.cos(this.elapsed * 11 + i) * 0.18, s);
    });
    this.hazardMeshes.forEach((h, i) => {
      const m = h.material as THREE.MeshBasicMaterial;
      m.opacity = 0.2 + (Math.sin(this.elapsed * 2.8 + i) * 0.5 + 0.5) * 0.28;
    });

    if (this.mode === 'menu') {
      this.menuAngle += dt * 0.16;
      this.camera.position.set(Math.sin(this.menuAngle) * 20, 7.8, Math.cos(this.menuAngle) * 20);
      this.camera.lookAt(0, 2.2, -1);
    } else if (this.mode === 'creator') {
      if (this.creatorRig) {
        this.creatorRig.root.rotation.y = THREE.MathUtils.damp(this.creatorRig.root.rotation.y, this.creatorYaw, 8, dt);
        this.creatorRig.torsoGroup.position.y = 1.06 + Math.sin(this.elapsed * 2.1) * 0.022;
        this.creatorRig.headGroup.position.y = 1.66 + Math.sin(this.elapsed * 2.1) * 0.018;
      }
      this.camera.position.set(0, 1.65, 4.6);
      this.camera.lookAt(0, 1.12, 0);
    } else if (this.mode === 'playing') {
      this.updatePlaying(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  }

  private updatePlaying(dt: number) {
    if (!this.character || !this.playerRig) return;

    // Gathering node respawn timers
    this.gatherNodes.forEach((gn) => {
      if (!gn.available) {
        gn.respawnTimer -= dt;
        if (gn.respawnTimer <= 0) {
          gn.available = true;
          gn.group.visible = true;
        }
      }
    });

    // Cooldowns & passive regen
    this.basicAtkCooldown = Math.max(0, this.basicAtkCooldown - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.buffTimer = Math.max(0, this.buffTimer - dt);
    this.blockTimer = Math.max(0, this.blockTimer - dt);
    this.blockCooldown = Math.max(0, this.blockCooldown - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.comboCount = 0;
    this.comboBannerTimer = Math.max(0, this.comboBannerTimer - dt);
    if (this.comboBannerTimer <= 0) this.comboBanner = null;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);
    this.inCombatTimer = Math.max(0, this.inCombatTimer - dt);
    for (const k of Object.keys(this.skillCooldowns)) {
      this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
    }

    // Dynamic World Event rotation & countdown
    if (this.sceneId === 'overworld' && !this.paused) {
      if (this.activeEvent) {
        this.activeEvent = { ...this.activeEvent, timeLeft: Math.max(0, this.activeEvent.timeLeft - dt) };
        if (this.eventPortalMesh) {
          this.eventPortalMesh.rotation.y += dt * 1.6;
          this.eventPortalMesh.rotation.z += dt * 1.2;
        }
        if (this.activeEvent.timeLeft <= 0) {
          this.callbacks.onToast(`World Event ended: ${this.activeEvent.title}`, 'info');
          this.activeEvent = null;
          this.eventNextTimer = 70;
          this.clearEventEntities();
        }
      } else {
        this.eventNextTimer -= dt;
        if (this.eventNextTimer <= 0) {
          this.triggerWorldEvent();
        }
      }
    }

    if (this.isDead) {
      this.respawnTimer -= dt;
      this.playerRig.body.rotation.x = THREE.MathUtils.damp(this.playerRig.body.rotation.x, -Math.PI * 0.45, 7, dt);
      if (this.respawnTimer <= 0) {
        this.isDead = false;
        this.playerRig.body.rotation.x = 0;
        this.hp = this.maxHp;
        this.mp = this.maxMp;
        this.enterOverworldAt(0, 7.5);
        this.callbacks.onToast('Revived at Oakhaven Fountain', 'info');
      }
      this.emitHudPeriodic(dt);
      return;
    }

    // Regen out of combat
    const regenRate = this.inCombatTimer > 0 ? 0.012 : 0.065;
    this.mp = Math.min(this.maxMp, this.mp + this.maxMp * (this.inCombatTimer > 0 ? 0.032 : 0.11) * dt);
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * regenRate * dt);

    // Keyboard camera turn (ignored while modal paused)
    if (!this.paused) {
      if (this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) this.camYaw += dt * 1.9 * this.settings.cameraSensitivity;
      if (this.keys.has('KeyE') || this.keys.has('ArrowRight')) this.camYaw -= dt * 1.9 * this.settings.cameraSensitivity;
    }

    // Movement
    const stats = computeCharacterStats(this.character);
    const activeMountDef = this.mounted && this.mountedId ? MOUNTS[this.mountedId] : null;
    const effectiveSpeed = activeMountDef ? stats.speed * activeMountDef.speedMult : stats.speed;
    let moving = false;
    let turnRate = 0;
    if (this.dodgeTimer > 0) {
      if (this.mounted) this.dismount(true);
      this.dodgeTimer -= dt;
      this.movePlayerBy(this.dodgeDirX * 19.5 * dt, this.dodgeDirZ * 19.5 * dt);
      moving = true;
    } else if (!this.paused) {
      const { mx, mz } = this.getMoveVector();
      if (Math.hypot(mx, mz) > 0.05) {
        moving = true;
        this.movePlayerBy(mx * effectiveSpeed * dt, mz * effectiveSpeed * dt);
        // CRITICAL FIX: character front is +Z, so desiredYaw = atan2(mx, mz)
        const desiredYaw = Math.atan2(mx, mz);
        let diff = desiredYaw - this.pYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turnRate = Math.max(-1, Math.min(1, diff));
        this.pYaw += diff * Math.min(1, dt * (activeMountDef ? 9.5 : 12));
      }
    }

    // Vertical gravity & ground height clamping
    const groundY = getGroundHeight(this.px, this.pz, this.sceneId);
    if (!this.isGrounded || this.py > groundY + 0.02) {
      this.vy -= 26 * dt;
      this.py += this.vy * dt;
      if (this.py <= groundY) {
        this.py = groundY;
        this.vy = 0;
        this.isGrounded = true;
      }
    } else {
      this.py = THREE.MathUtils.damp(this.py, groundY, 18, dt);
    }

    // Animate mounted rider + 3D mount OR on-foot character rig
    if (this.mounted && this.mountVisual && activeMountDef) {
      const mv = this.mountVisual;
      mv.root.position.set(this.px, this.py, this.pz);
      mv.root.rotation.y = this.pYaw;
      mv.body.rotation.z = THREE.MathUtils.damp(mv.body.rotation.z, -turnRate * 0.14, 10, dt);

      if (moving) {
        this.mountPhase += dt * (effectiveSpeed * 1.15);
        const gal = Math.sin(this.mountPhase);
        const galOpp = Math.sin(this.mountPhase + Math.PI);
        const galDiag = Math.sin(this.mountPhase + 0.6);
        const galDiagOpp = Math.sin(this.mountPhase + Math.PI + 0.6);
        mv.legs[0].rotation.x = gal * 0.62;
        mv.legs[1].rotation.x = galDiag * 0.62;
        mv.legs[2].rotation.x = galDiagOpp * 0.58;
        mv.legs[3].rotation.x = galOpp * 0.58;
        mv.body.rotation.x = Math.cos(this.mountPhase) * 0.08;
        mv.head.rotation.x = Math.sin(this.mountPhase) * 0.08;
        mv.tail.rotation.y = Math.sin(this.mountPhase * 0.5) * 0.28;
        if (mv.wingL && mv.wingR) {
          mv.wingL.rotation.z = 0.28 + Math.sin(this.mountPhase * 1.1) * 0.35;
          mv.wingR.rotation.z = -0.28 - Math.sin(this.mountPhase * 1.1) * 0.35;
        }
        // Subtle gallop hoof-dust puffs
        this.mountDustTimer -= dt;
        if (this.isGrounded && this.mountDustTimer <= 0) {
          this.mountDustTimer = 0.16;
          this.spawnBurst(this.px, this.py + 0.12, this.pz, activeMountDef.dustColor, 3, 1.5);
        }
      } else {
        mv.legs.forEach((l) => (l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 10, dt)));
        mv.body.rotation.x = THREE.MathUtils.damp(mv.body.rotation.x, 0, 10, dt);
        mv.head.rotation.x = Math.sin(this.elapsed * 2.0) * 0.05;
        mv.tail.rotation.y = Math.sin(this.elapsed * 2.6) * 0.18;
        if (mv.wingL && mv.wingR) {
          mv.wingL.rotation.z = Math.sin(this.elapsed * 2.2) * 0.08;
          mv.wingR.rotation.z = -Math.sin(this.elapsed * 2.2) * 0.08;
        }
      }
      if (mv.auraRing) {
        mv.auraRing.rotation.z += dt * 1.1;
      }

      const gallopBob = moving ? Math.abs(Math.sin(this.mountPhase)) * 0.07 : Math.sin(this.elapsed * 2.0) * 0.02;
      this.playerRig.root.position.set(this.px, this.py + mv.saddleY - 0.78 + gallopBob, this.pz);
      this.playerRig.root.rotation.y = this.pYaw;
      this.playerRig.body.rotation.x = moving ? 0.14 : 0.04;
      this.playerRig.body.rotation.z = mv.body.rotation.z * 0.7;
      this.playerRig.leftLeg.rotation.set(-0.55, 0, 0.42);
      this.playerRig.rightLeg.rotation.set(-0.55, 0, -0.42);
      this.playerRig.leftArm.rotation.x = -0.58;
      this.playerRig.rightArm.rotation.x = -0.58;
      this.playerRig.body.position.y = 0;
      this.playerRig.capeMesh.rotation.x = moving ? -0.62 - Math.sin(this.mountPhase) * 0.09 : -0.22;
    } else {
      this.playerRig.root.position.set(this.px, this.py, this.pz);
      this.playerRig.root.rotation.y = this.pYaw;
      // Lean forward (+X tilts +Y toward +Z) during dodge roll
      this.playerRig.body.rotation.x = this.dodgeTimer > 0 ? 0.45 : THREE.MathUtils.damp(this.playerRig.body.rotation.x, 0, 12, dt);
      this.playerRig.body.rotation.z = THREE.MathUtils.damp(this.playerRig.body.rotation.z, 0, 10, dt);
      this.playerRig.leftLeg.rotation.z = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.z, 0, 12, dt);
      this.playerRig.rightLeg.rotation.z = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.z, 0, 12, dt);

      if (moving) {
        this.walkPhase += dt * (stats.speed * 1.45);
        const sw = Math.sin(this.walkPhase) * 0.65;
        this.playerRig.leftLeg.rotation.x = sw;
        this.playerRig.rightLeg.rotation.x = -sw;
        this.playerRig.leftArm.rotation.x = -sw * 0.5;
        this.playerRig.rightArm.rotation.x = this.attackSwingTimer > 0 ? -1.8 : sw * 0.5;
        this.playerRig.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.09;
        this.playerRig.capeMesh.rotation.x = -0.34 - Math.sin(this.walkPhase) * 0.08; // trail backwards (-Z)
      } else {
        this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, 0, 10, dt);
        this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, 0, 10, dt);
        this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, 0, 10, dt);
        this.playerRig.body.position.y = Math.sin(this.elapsed * 2.2) * 0.025;
        this.playerRig.capeMesh.rotation.x = -0.14 - Math.sin(this.elapsed * 2.0) * 0.04;
      }
    }

    if (this.attackSwingTimer > 0) {
      this.attackSwingTimer -= dt;
      const t = 1 - this.attackSwingTimer / 0.28;
      this.playerRig.rightArm.rotation.x = -2.2 + t * 2.9;
      this.playerRig.rightArm.rotation.z = this.attackComboStep === 0 ? -0.55 + t * 1.1 : 0.55 - t * 1.1;
    } else if (this.castAnimTimer > 0) {
      this.castAnimTimer -= dt;
      this.playerRig.rightArm.rotation.x = -2.0;
      this.playerRig.leftArm.rotation.x = -1.6;
      this.playerRig.rightArm.rotation.z = 0;
    } else if (!moving && !this.mounted) {
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.x, -0.15, 10, dt);
      this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 10, dt);
    }

    // Smoothly interpolate & animate connected remote multiplayer players (and their mounts!)
    if (this.remotePlayers.size > 0) {
      for (const [, rp] of this.remotePlayers) {
        const sameScene = rp.data.sceneId === this.sceneId;
        rp.rig.root.visible = sameScene;
        if (rp.mountVisual) rp.mountVisual.root.visible = sameScene;
        if (!sameScene) continue;

        const wantMount = rp.data.mountId && MOUNTS[rp.data.mountId] ? rp.data.mountId : null;
        if (wantMount !== rp.mountId) {
          if (rp.mountVisual) {
            rp.mountVisual.root.parent?.remove(rp.mountVisual.root);
            rp.mountVisual.dispose();
            rp.mountVisual = null;
          }
          rp.mountId = wantMount;
          if (wantMount) {
            const mv = buildMountModel(wantMount, this.textures);
            mv.root.position.set(rp.x, rp.y, rp.z);
            mv.root.rotation.y = rp.yaw;
            this.scene.add(mv.root);
            rp.mountVisual = mv;
          }
        }

        const dx = rp.data.x - rp.x;
        const dz = rp.data.z - rp.z;
        const dist = Math.hypot(dx, dz);
        const movingRemote = dist > 0.08;
        if (dist > 12) {
          rp.x = rp.data.x;
          rp.y = rp.data.y;
          rp.z = rp.data.z;
          rp.yaw = rp.data.yaw;
        } else {
          // Adaptive damping prevents jitter near other players while staying responsive
          const k = dist > 3 ? 14 : 10;
          rp.x = THREE.MathUtils.damp(rp.x, rp.data.x, k, dt);
          rp.y = THREE.MathUtils.damp(rp.y, rp.data.y, 12, dt);
          rp.z = THREE.MathUtils.damp(rp.z, rp.data.z, k, dt);
          let dyaw = rp.data.yaw - rp.yaw;
          while (dyaw > Math.PI) dyaw -= Math.PI * 2;
          while (dyaw < -Math.PI) dyaw += Math.PI * 2;
          rp.yaw += dyaw * Math.min(1, dt * 12);
        }

        if (rp.mountVisual) {
          const mv = rp.mountVisual;
          mv.root.position.set(rp.x, rp.y, rp.z);
          mv.root.rotation.y = rp.yaw;
          if (movingRemote) {
            rp.walkPhase += dt * 11.5;
            mv.legs[0].rotation.x = Math.sin(rp.walkPhase) * 0.58;
            mv.legs[1].rotation.x = Math.sin(rp.walkPhase + 0.6) * 0.58;
            mv.legs[2].rotation.x = Math.sin(rp.walkPhase + Math.PI + 0.6) * 0.55;
            mv.legs[3].rotation.x = Math.sin(rp.walkPhase + Math.PI) * 0.55;
            mv.body.rotation.x = Math.cos(rp.walkPhase) * 0.06;
            if (mv.wingL && mv.wingR) {
              mv.wingL.rotation.z = 0.25 + Math.sin(rp.walkPhase) * 0.3;
              mv.wingR.rotation.z = -0.25 - Math.sin(rp.walkPhase) * 0.3;
            }
          } else {
            mv.legs.forEach((l) => (l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 10, dt)));
            mv.body.rotation.x = THREE.MathUtils.damp(mv.body.rotation.x, 0, 10, dt);
          }
          if (mv.auraRing) mv.auraRing.rotation.z += dt * 1.1;
          rp.rig.root.position.set(rp.x, rp.y + mv.saddleY - 0.78, rp.z);
          rp.rig.root.rotation.y = rp.yaw;
          rp.rig.leftLeg.rotation.set(-0.55, 0, 0.42);
          rp.rig.rightLeg.rotation.set(-0.55, 0, -0.42);
          rp.rig.leftArm.rotation.x = -0.55;
          rp.rig.rightArm.rotation.x = -0.55;
          rp.rig.capeMesh.rotation.x = movingRemote ? -0.56 : -0.22;
        } else {
          rp.rig.root.position.set(rp.x, rp.y, rp.z);
          rp.rig.root.rotation.y = rp.yaw;
          rp.rig.leftLeg.rotation.z = 0;
          rp.rig.rightLeg.rotation.z = 0;
          if (movingRemote) {
            rp.walkPhase += dt * 9.5;
            const sw = Math.sin(rp.walkPhase) * 0.58;
            rp.rig.leftLeg.rotation.x = sw;
            rp.rig.rightLeg.rotation.x = -sw;
            rp.rig.leftArm.rotation.x = -sw * 0.45;
            rp.rig.rightArm.rotation.x = sw * 0.45;
            rp.rig.body.position.y = Math.abs(Math.sin(rp.walkPhase)) * 0.07;
            rp.rig.capeMesh.rotation.x = -0.32 - Math.sin(rp.walkPhase) * 0.07;
          } else {
            rp.rig.leftLeg.rotation.x = THREE.MathUtils.damp(rp.rig.leftLeg.rotation.x, 0, 10, dt);
            rp.rig.rightLeg.rotation.x = THREE.MathUtils.damp(rp.rig.rightLeg.rotation.x, 0, 10, dt);
            rp.rig.leftArm.rotation.x = THREE.MathUtils.damp(rp.rig.leftArm.rotation.x, 0, 10, dt);
            rp.rig.rightArm.rotation.x = THREE.MathUtils.damp(rp.rig.rightArm.rotation.x, -0.1, 10, dt);
            rp.rig.body.position.y = Math.sin(this.elapsed * 2.1 + rp.x) * 0.02;
            rp.rig.capeMesh.rotation.x = -0.14;
          }
        }
      }
    }

    // Overworld biome atmosphere smooth transition & zone discovery
    if (this.sceneId === 'overworld') {
      const biome = getBiomeAt(this.px, this.pz);
      if (biome !== this.currentBiome) this.currentBiome = biome;
      const atm = BIOME_ATMOSPHERE[biome] ?? BIOME_ATMOSPHERE.meadow;
      const k = Math.min(1, dt * 2.2);
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(_targetBg.set(atm.bg), k);
      }
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.lerp(_targetFog.set(atm.fog), k);
        this.scene.fog.near = THREE.MathUtils.damp(this.scene.fog.near, atm.fogNear, 2.5, dt);
        this.scene.fog.far = THREE.MathUtils.damp(this.scene.fog.far, atm.fogFar, 2.5, dt);
      }
      this.sunLight.color.lerp(_targetSun.set(atm.sun), k);
      this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, atm.sunInt, 2.5, dt);
      this.hemiLight.color.lerp(_targetHemiSky.set(atm.hemiSky), k);
      this.hemiLight.groundColor.lerp(_targetHemiGround.set(atm.hemiGround), k);

      const zone = getZoneAt(this.px, this.pz, this.sceneId);
      if (zone.id !== this.currentZoneId) {
        this.currentZoneId = zone.id;
        if (zone.id !== 'valen_wilds' && !this.character.discoveredZones.includes(zone.id)) {
          this.callbacks.onZoneDiscovered(zone.id);
        }
        if (this.inCombatTimer <= 0) {
          soundEngine.playMusic(zone.id === 'oakhaven' ? 'town' : 'wilds');
        }
      }
    } else {
      // Dungeon floor hazard check
      this.dungeonLight.position.set(this.px, this.py + 5.5, this.pz);
      this.hazardTickTimer = Math.max(0, this.hazardTickTimer - dt);
      const d = DUNGEONS[this.sceneId];
      for (const hz of DUNGEON_HAZARDS) {
        if (Math.hypot(this.px - hz.x, this.pz - hz.z) < hz.r && this.hazardTickTimer <= 0) {
          this.hazardTickTimer = 1.1;
          const hzDmg = this.sceneId === 'embercore' ? 28 : this.sceneId === 'sunken_tomb' ? 26 : 18;
          this.damagePlayer(hzDmg, `Scorched by ${d.name} rune!`);
        }
      }
    }

    // Update block aura, 3D quest beacon & ambient biome particles
    this.blockAura.visible = this.blockTimer > 0;
    if (this.blockTimer > 0) {
      this.blockAura.position.set(this.px, this.py + 1.05, this.pz);
      this.blockAura.rotation.y += dt * 2.5;
    }
    if (this.questBeaconGroup.visible && this.activeQuestArea) {
      this.questBeaconGroup.visible = this.sceneId === 'overworld';
      this.questBeaconRing.scale.setScalar(1 + Math.sin(this.elapsed * 3.0) * 0.14);
      this.questBeaconPillar.rotation.y += dt * 0.7;
    }
    if (this.ambientPoints && this.ambientMat) {
      this.ambientPoints.position.set(this.px, this.py, this.pz);
      const isSnow = this.sceneId === 'overworld' && this.currentBiome === 'snow';
      const isFire = this.sceneId === 'overworld' && this.currentBiome === 'volcano';
      const isGrave = this.sceneId === 'overworld' && this.currentBiome === 'graveyard';
      this.ambientMat.color.set(isSnow ? '#eef8ff' : isFire ? '#ff8b42' : isGrave ? '#b59eff' : '#ffe88a');
      const attr = this.ambientPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let ay = attr.getY(i) + (isSnow ? -1.4 : 0.48) * dt;
        if (ay > 11) ay = 0.6;
        if (ay < 0.4) ay = 10.5;
        attr.setY(i, ay);
        attr.setX(i, attr.getX(i) + Math.sin(this.elapsed * 0.8 + i) * 0.25 * dt);
      }
      attr.needsUpdate = true;
    }

    // Update enemies & AI
    this.bossTelegraphText = null;
    this.interruptPrompt = null;
    this.activeBossPhase = 1;
    if (!this.paused) {
      this.enemies.forEach((e) => this.updateEnemy(e, dt));
    }

    // Target ring tracking
    const tgt = this.targetedEnemyId ? this.enemies.find((e) => e.id === this.targetedEnemyId && e.alive) : null;
    if (tgt) {
      this.targetRing.visible = true;
      this.targetRing.position.set(tgt.x, tgt.y + 0.08, tgt.z);
      this.targetRing.scale.setScalar(tgt.def.scale * 1.1);
      this.targetRing.rotation.z += dt * 1.6;
      if (tgt.def.tier === 'boss' || tgt.def.tier === 'worldboss') {
        this.activeBossPhase = tgt.phase;
      }
    } else {
      this.targetRing.visible = false;
    }

    // Update projectiles & particles
    this.updateProjectiles(dt);
    this.updateFx(dt);

    // Smooth third-person camera orbit + mount pullback & gallop FOV polish + combat micro-shake
    const mountZoomOffset = this.mounted ? 2.1 : 0;
    const targetFov = this.mounted && moving ? 63 : this.mounted ? 59 : 56;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }
    this.camDist = THREE.MathUtils.damp(this.camDist, this.targetCamDist + mountZoomOffset, 9, dt);
    const camX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    const camZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
    let camY = this.py + (this.mounted ? 2.85 : 2.3) + Math.sin(this.camPitch) * this.camDist;
    const floorUnderCam = getGroundHeight(camX, camZ, this.sceneId);
    camY = Math.max(floorUnderCam + 0.9, camY);
    const sx = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const sy = this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    this.camera.position.lerp(_vec3.set(camX + sx, camY + sy, camZ), Math.min(1, dt * 12));
    this.camera.lookAt(this.px, this.py + (this.mounted ? 2.05 : 1.55), this.pz);

    // Keep shadow frustum centered near player
    this.sunLight.position.set(this.px + 28, this.py + 44, this.pz + 24);
    this.sunLight.target.position.set(this.px, this.py, this.pz);

    if (this.inCombatTimer > 0 && this.sceneId === 'overworld') {
      soundEngine.playMusic('combat');
    }

    this.emitHudPeriodic(dt);
  }

  private updateEnemy(e: ActiveEnemy, dt: number) {
    const isSharedEnemy =
      this.multiplayerActive && e.def.kind !== 'dummy' && !e.isEventEnemy && !e.id.startsWith('ev_');

    if (!e.alive) {
      e.respawnTimer -= dt;
      // In multiplayer wait for server enemy:respawn (safety fallback after 15s overdue)
      const readyToRespawn = isSharedEnemy ? e.respawnTimer <= -15 : e.respawnTimer <= 0;
      if (readyToRespawn && e.def.respawnTime < 500) {
        this.respawnEnemyVisual(e, e.homeX, e.homeZ);
      }
      return;
    }

    if (e.hitFlashTimer > 0) {
      e.hitFlashTimer -= dt;
      e.visual.hitMaterials.forEach((m, i) => {
        m.color.set(e.hitFlashTimer > 0 ? '#ffffff' : e.visual.baseColors[i]);
      });
    }

    if (e.def.kind === 'dummy') {
      e.visual.body.rotation.z = e.hitFlashTimer > 0 ? Math.sin(this.elapsed * 45) * 0.22 : THREE.MathUtils.damp(e.visual.body.rotation.z, 0, 10, dt);
      return;
    }

    if (e.staggerTimer > 0) {
      e.staggerTimer -= dt;
      e.visual.body.rotation.z = Math.sin(this.elapsed * 22) * 0.1;
      return;
    }
    e.visual.body.rotation.z = THREE.MathUtils.damp(e.visual.body.rotation.z, 0, 10, dt);

    // Follow authoritative owner's synced creature position to prevent desync when fighting together
    const ownedByOther =
      isSharedEnemy && Boolean(e.netOwnerId && this.character && e.netOwnerId !== this.character.id);
    if (ownedByOther && e.targetX !== undefined && e.targetZ !== undefined) {
      const sdx = e.targetX - e.x;
      const sdz = e.targetZ - e.z;
      const sdist = Math.hypot(sdx, sdz);
      if (sdist > 12) {
        e.x = e.targetX;
        e.z = e.targetZ;
      } else if (sdist > 0.08) {
        e.x = THREE.MathUtils.damp(e.x, e.targetX, 10, dt);
        e.z = THREE.MathUtils.damp(e.z, e.targetZ, 10, dt);
        e.yaw = Math.atan2(sdx, sdz);
        const anim = Math.sin(this.elapsed * 9 + e.homeX);
        if (e.def.kind === 'slime') {
          e.visual.body.scale.set(1 + anim * 0.08, 1 - anim * 0.12, 1 + anim * 0.08);
          e.visual.body.position.y = Math.max(0, anim * 0.25);
        } else {
          if (e.visual.leftLeg) e.visual.leftLeg.rotation.x = anim * 0.55;
          if (e.visual.rightLeg) e.visual.rightLeg.rotation.x = -anim * 0.55;
        }
      }
      e.y = getGroundHeight(e.x, e.z, this.sceneId);
      e.visual.root.position.set(e.x, e.y, e.z);
      e.visual.root.rotation.y = e.yaw;
      return;
    }

    // Active Boss / World Boss / Miniboss telegraphed slam ring (interruptible!)
    if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      this.bossTelegraphText = `Dodge ${e.def.name}’s Shockwave!`;
      if (e.castInterruptible && Math.hypot(this.px - e.x, this.pz - e.z) < 12) {
        this.interruptPrompt = `Interrupt ${e.def.name}! [R]`;
      }
      if (e.telegraphMesh) {
        e.telegraphMesh.visible = true;
        const p = 1 - e.telegraphTimer / e.telegraphDuration;
        e.telegraphMesh.scale.setScalar(Math.max(0.15, p));
      }
      if (e.telegraphTimer <= 0) {
        e.castInterruptible = false;
        if (e.telegraphMesh) e.telegraphMesh.visible = false;
        this.spawnRingPulse(e.x, e.y + 0.25, e.z, e.telegraphRadius, '#ff4567');
        this.spawnBurst(e.x, e.y + 0.8, e.z, '#ff4567', 22, 6.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.32);
        soundEngine.sfxBossHorn();
        if (Math.hypot(this.px - e.x, this.pz - e.z) <= e.telegraphRadius) {
          this.damagePlayer(e.def.atk * (e.phase === 2 ? 1.65 : 1.45));
        }
        e.attackTimer = e.def.attackCooldown * (e.phase === 2 ? 0.72 : 1);
      }
      return;
    }

    const dx = this.px - e.x;
    const dz = this.pz - e.z;
    const dist = Math.hypot(dx, dz);
    const homeDist = Math.hypot(e.x - e.homeX, e.z - e.homeZ);

    if (dist < e.def.aggroRange && !this.isDead) e.aggroed = true;
    if (homeDist > 26 || this.isDead) e.aggroed = false;

    let movedLocally = false;
    if (e.aggroed) {
      e.yaw = Math.atan2(dx, dz);
      if (dist > e.def.attackRange) {
        const moveD = e.def.speed * dt;
        e.x += (dx / Math.max(0.01, dist)) * moveD;
        e.z += (dz / Math.max(0.01, dist)) * moveD;
        movedLocally = true;
        if (this.sceneId !== 'overworld') {
          const cl = clampDungeonPosition(e.x, e.z);
          e.x = cl.x;
          e.z = cl.z;
        }
        const anim = Math.sin(this.elapsed * 9 + e.homeX);
        if (e.def.kind === 'slime') {
          e.visual.body.scale.set(1 + anim * 0.08, 1 - anim * 0.12, 1 + anim * 0.08);
          e.visual.body.position.y = Math.max(0, anim * 0.25);
        } else {
          if (e.visual.leftLeg) e.visual.leftLeg.rotation.x = anim * 0.55;
          if (e.visual.rightLeg) e.visual.rightLeg.rotation.x = -anim * 0.55;
        }
      } else {
        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          const isBig = e.def.tier === 'boss' || e.def.tier === 'miniboss' || e.def.tier === 'worldboss';
          if (isBig && Math.random() < (e.phase === 2 ? 0.56 : 0.42)) {
            e.telegraphTimer = e.telegraphDuration;
            e.castInterruptible = true;
            if (!e.telegraphMesh) {
              e.telegraphMesh = new THREE.Mesh(
                new THREE.CircleGeometry(e.telegraphRadius, 32),
                new THREE.MeshBasicMaterial({ color: '#ff3658', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
              );
              e.telegraphMesh.rotation.x = -Math.PI / 2;
              this.fxGroup.add(e.telegraphMesh);
            }
            e.telegraphMesh.position.set(e.x, e.y + 0.14, e.z);
            e.telegraphMesh.visible = true;
            soundEngine.sfxBossHorn();
          } else {
            e.swingAnim = 0.28;
            e.attackTimer = e.def.attackCooldown * (e.phase === 2 ? 0.72 : 1);
            this.damagePlayer(e.def.atk * (e.phase === 2 ? 1.2 : 1));
          }
        }
      }
    } else if (homeDist > 1.2) {
      const hx = e.homeX - e.x;
      const hz = e.homeZ - e.z;
      const hl = Math.max(0.01, Math.hypot(hx, hz));
      e.x += (hx / hl) * e.def.speed * 0.65 * dt;
      e.z += (hz / hl) * e.def.speed * 0.65 * dt;
      e.yaw = Math.atan2(hx, hz);
      movedLocally = true;
      if (!isSharedEnemy) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.15 * dt);
      }
    }

    if (isSharedEnemy && movedLocally && (!e.netOwnerId || (this.character && e.netOwnerId === this.character.id))) {
      const now = performance.now();
      if (!e.lastPosSentAt || now - e.lastPosSentAt >= 120) {
        e.lastPosSentAt = now;
        this.callbacks.onEnemyPosUpdate?.(e.id, e.x, e.z);
      }
    }

    if (e.def.kind === 'wisp' || e.def.kind === 'ghost') {
      e.visual.body.position.y = Math.sin(this.elapsed * 3.2 + e.homeX) * 0.28;
      e.visual.body.rotation.y += dt * 0.6;
    }

    if (e.swingAnim > 0) {
      e.swingAnim -= dt;
      if (e.visual.rightArm) e.visual.rightArm.rotation.x = -1.6 + (1 - e.swingAnim / 0.28) * 2.2;
    } else if (e.visual.rightArm) {
      e.visual.rightArm.rotation.x = THREE.MathUtils.damp(e.visual.rightArm.rotation.x, 0, 8, dt);
    }

    e.y = getGroundHeight(e.x, e.z, this.sceneId);
    e.visual.root.position.set(e.x, e.y, e.z);
    e.visual.root.rotation.y = e.yaw;
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      let exploded = p.life <= 0;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - p.x, e.z - p.z) < 1.3 + e.def.scale * 0.55) {
          exploded = true;
          break;
        }
      }

      if (exploded) {
        this.spawnBurst(p.x, p.y, p.z, p.color, 12, 4.2);
        this.spawnRingPulse(p.x, getGroundHeight(p.x, p.z, this.sceneId) + 0.2, p.z, p.radius, p.color);
        this.enemies.forEach((e) => {
          if (!e.alive) return;
          if (Math.hypot(e.x - p.x, e.z - p.z) <= p.radius + e.def.scale * 0.6) {
            const isCrit = Math.random() * 100 < p.critChance;
            this.damageEnemy(e, this.calcDamage(p.damage, e.def.def, isCrit), isCrit, false);
          }
        });
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        p.mesh.geometry.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateFx(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.sprite);
        pt.sprite.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 7.8 * dt;
      pt.sprite.position.x += pt.vx * dt;
      pt.sprite.position.y += pt.vy * dt;
      pt.sprite.position.z += pt.vz * dt;
      const ratio = Math.max(0, pt.life / pt.maxLife);
      pt.sprite.material.opacity = ratio;
      pt.sprite.scale.setScalar(pt.baseScale * (0.45 + ratio * 0.75));
    }

    for (let i = this.slashArcs.length - 1; i >= 0; i--) {
      const s = this.slashArcs[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.fxGroup.remove(s.obj);
        s.mat.dispose();
        s.geo.dispose();
        this.slashArcs.splice(i, 1);
        continue;
      }
      const p = 1 - s.life / s.maxLife;
      s.obj.scale.setScalar(1 + p * 0.35);
      s.mat.opacity = (1 - p) * 0.9;
    }
  }

  private emitHudPeriodic(dt: number) {
    this.hudEmitTimer += dt;
    this.vitalsEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
    if (this.vitalsEmitTimer >= 1.2) {
      this.vitalsEmitTimer = 0;
      this.callbacks.onPlayerVitalsChanged(Math.round(this.hp), Math.round(this.mp), this.px, this.pz);
    }
  }

  public getMapMarkers(): MapMarker[] {
    const out: MapMarker[] = [];
    this.enemies.forEach((e) => {
      if (!e.alive || e.def.kind === 'dummy') return;
      const isBoss = e.def.tier === 'boss' || e.def.tier === 'miniboss' || e.def.tier === 'worldboss';
      out.push({ x: e.x, z: e.z, kind: isBoss ? 'boss' : 'enemy' });
    });
    this.chests.forEach((c) => {
      if (c.scene === this.sceneId && !c.opened) out.push({ x: c.x, z: c.z, kind: 'chest' });
    });
    if (this.sceneId === 'overworld') {
      this.gatherNodes.forEach((gn) => {
        if (gn.available) out.push({ x: gn.def.x, z: gn.def.z, kind: 'gather' });
      });
      this.loreNodes.forEach((ln) => {
        if (!this.character?.collectedLore.includes(ln.def.id)) {
          out.push({ x: ln.def.x, z: ln.def.z, kind: 'lore' });
        }
      });
    }
    return out;
  }

  private emitHud() {
    if (!this.character) return;
    const vw = this.container.clientWidth || window.innerWidth;
    const vh = this.container.clientHeight || window.innerHeight;
    const zone = getZoneAt(this.px, this.pz, this.sceneId);
    const projected: ProjectedEntity[] = [];

    if (this.sceneId === 'overworld') {
      NPCS.forEach((npc) => {
        const d = Math.hypot(npc.x - this.px, npc.z - this.pz);
        if (d > 40) return;
        const ny = getGroundHeight(npc.x, npc.z) + 2.45;
        _proj.set(npc.x, ny, npc.z).project(this.camera);
        if (_proj.z > 1) return;
        projected.push({
          id: npc.id,
          name: npc.name,
          subtitle: npc.role,
          x: (_proj.x * 0.5 + 0.5) * vw,
          y: (-_proj.y * 0.5 + 0.5) * vh,
          hp: 1,
          maxHp: 1,
          level: 0,
          isEnemy: false,
          isNpc: true,
          isBoss: false,
          isElite: false,
          isTarget: false,
          questMarker: this.callbacks.getQuestMarker(npc.id),
          distance: d,
        });
      });
    }

    this.enemies.forEach((e) => {
      if (!e.alive) return;
      const d = Math.hypot(e.x - this.px, e.z - this.pz);
      if (d > 38) return;
      const isBoss = e.def.tier === 'boss' || e.def.tier === 'miniboss' || e.def.tier === 'worldboss';
      _proj.set(e.x, e.y + 2.25 * e.def.scale + (isBoss ? 0.45 : 0), e.z).project(this.camera);
      if (_proj.z > 1) return;
      projected.push({
        id: e.id,
        name: e.def.name,
        x: (_proj.x * 0.5 + 0.5) * vw,
        y: (-_proj.y * 0.5 + 0.5) * vh,
        hp: Math.round(e.hp),
        maxHp: e.maxHp,
        level: e.def.level,
        isEnemy: true,
        isNpc: false,
        isBoss,
        isElite: e.def.tier === 'elite',
        isTarget: this.targetedEnemyId === e.id,
        distance: d,
      });
    });

    this.remotePlayers.forEach((rp) => {
      if (rp.data.sceneId !== this.sceneId) return;
      const d = Math.hypot(rp.x - this.px, rp.z - this.pz);
      if (d > 48) return;
      _proj.set(rp.x, rp.y + (rp.mountVisual ? 3.15 : 2.45), rp.z).project(this.camera);
      if (_proj.z > 1) return;
      projected.push({
        id: `rp_${rp.data.playerId}`,
        name: rp.data.name,
        subtitle: `Lv ${rp.data.level} ${CLASSES[rp.data.classId]?.name ?? rp.data.classId}`,
        x: (_proj.x * 0.5 + 0.5) * vw,
        y: (-_proj.y * 0.5 + 0.5) * vh,
        hp: rp.data.hp,
        maxHp: rp.data.maxHp,
        level: rp.data.level,
        isEnemy: false,
        isNpc: false,
        isRemotePlayer: true,
        isBoss: false,
        isElite: false,
        isTarget: false,
        distance: d,
      });
    });

    const tgt = this.targetedEnemyId ? this.enemies.find((e) => e.id === this.targetedEnemyId && e.alive) : null;
    const isDungeon = this.sceneId !== 'overworld';
    const room = isDungeon ? getDungeonRoomAt(this.pz) : 0;
    const dungeonEnemiesLeft = isDungeon ? this.enemies.filter((e) => e.alive).length : 0;
    const dungeonBossAlive =
      isDungeon && this.enemies.some((e) => e.def.kind === DUNGEONS[this.sceneId as DungeonId].bossKind && e.alive);

    this.callbacks.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.maxMp,
      dodgeCooldown: this.dodgeCooldown,
      dodgeMaxCooldown: 1.8,
      skillCooldowns: { ...this.skillCooldowns },
      buffTimer: this.buffTimer,
      sceneId: this.sceneId,
      zoneName: zone.name,
      zoneSubtitle: zone.subtitle,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pYaw,
      target: tgt
        ? {
            id: tgt.id,
            name: tgt.def.name,
            level: tgt.def.level,
            hp: Math.round(tgt.hp),
            maxHp: tgt.maxHp,
            tier: tgt.def.tier,
            distance: Math.round(Math.hypot(tgt.x - this.px, tgt.z - this.pz)),
          }
        : null,
      interactPrompt: this.computeInteractPrompt(),
      projected,
      dungeonRoom: room,
      dungeonEnemiesLeft,
      dungeonBossAlive,
      inCombat: this.inCombatTimer > 0,
      isDead: this.isDead,
      respawnTimer: Math.max(0, this.respawnTimer),
      bossTelegraphText: this.bossTelegraphText,
      bossPhase: this.activeBossPhase,
      interruptPrompt: this.interruptPrompt,
      blockActive: this.blockTimer > 0,
      blockCooldown: this.blockCooldown,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      comboBanner: this.comboBanner,
      activeEvent: this.activeEvent,
      mounted: this.mounted,
      activeMountId: this.mounted ? this.mountedId : this.character.activeMountId,
    });
  }

  // ---- DOM EVENTS ----
  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (this.paused) return;
    this.keys.add(e.code);
    if (this.mode !== 'playing') return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.triggerDodge();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      this.cycleTarget();
    } else if (e.code === 'KeyF') {
      this.triggerInteract();
    } else if (e.code === 'KeyR') {
      this.triggerBlock();
    } else if (e.code === 'KeyZ') {
      this.toggleMount();
    } else if (e.code === 'Digit1') {
      this.triggerAbility(0);
    } else if (e.code === 'Digit2') {
      this.triggerAbility(1);
    } else if (e.code === 'Digit3') {
      this.triggerAbility(2);
    } else if (e.code === 'Digit4') {
      this.triggerAbility(3);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.paused) return;
    soundEngine.unlock();
    this.isDragging = true;
    this.dragButton = e.button;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.paused) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.mode === 'creator') {
      this.creatorYaw += dx * 0.012;
      return;
    }
    if (this.mode === 'playing') {
      this.camYaw -= dx * 0.0065 * this.settings.cameraSensitivity;
      const pitchSign = this.settings.invertY ? -1 : 1;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045 * pitchSign * this.settings.cameraSensitivity, 0.14, 0.92);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    this.isDragging = false;
    if (this.mode !== 'playing' || this.paused || moved > 8) return;

    if (this.dragButton === 0) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);

      // Check NPC clicks
      if (this.sceneId === 'overworld') {
        const npcHits = this.raycaster.intersectObjects(Array.from(this.npcVisuals.values()), true);
        if (npcHits.length > 0) {
          let obj: THREE.Object3D | null = npcHits[0].object;
          while (obj && !obj.userData?.npcId) obj = obj.parent;
          const npcId = obj?.userData?.npcId as string | undefined;
          if (npcId) {
            const npc = NPCS.find((n) => n.id === npcId);
            if (npc && Math.hypot(npc.x - this.px, npc.z - this.pz) < 10) {
              soundEngine.sfxNpc();
              this.callbacks.onInteractNpc(npcId);
              return;
            }
          }
        }
      }

      // Check enemy clicks
      const aliveRoots = this.enemies.filter((en) => en.alive).map((en) => en.visual.root);
      const enemyHits = this.raycaster.intersectObjects(aliveRoots, true);
      if (enemyHits.length > 0) {
        let obj: THREE.Object3D | null = enemyHits[0].object;
        while (obj && !obj.userData?.enemyId) obj = obj.parent;
        const eid = obj?.userData?.enemyId as string | undefined;
        if (eid) {
          this.targetedEnemyId = eid;
          this.triggerBasicAttack();
          return;
        }
      }

      this.triggerBasicAttack();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.mode !== 'playing' || this.paused) return;
    this.targetCamDist = THREE.MathUtils.clamp(this.targetCamDist + e.deltaY * 0.008, 5.2, 16.5);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    const el = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('wheel', this.handleWheel, { passive: true });
    el.addEventListener('contextmenu', this.handleContextMenu);
    el.addEventListener('webglcontextlost', this.handleContextLost);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    const el = this.renderer.domElement;
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    el.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    el.removeEventListener('wheel', this.handleWheel);
    el.removeEventListener('contextmenu', this.handleContextMenu);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    this.clearRemotePlayers();
    this.dismount(true);
    this.playerRig?.dispose();
    this.creatorRig?.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}

export function getItemSummaryColor(itemId: string): string {
  return ITEMS[itemId]?.color ?? '#c8c2b4';
}
