import * as THREE from 'three';
import { RiderStats, SnowboardStats, CourseConfig, WeatherType, PerformedTrick, AIRival } from '../types';
import { sound } from './sound';

export interface GameStateData {
  speedKmh: number;
  distanceTraveled: number;
  courseLength: number;
  timeElapsedMs: number;
  score: number;
  comboMultiplier: number;
  currentComboPoints: number;
  isAirborne: boolean;
  airTimeMs: number;
  altitudeMeters: number;
  currentTrickText: string;
  lastLandingQuality: 'PERFECT' | 'CLEAN' | 'SKETCHY' | 'WIPEOUT' | null;
  landingMessage: string;
  isWipedOut: boolean;
  wipeoutTimerMs: number;
  balance: number; // 0-100 (100 = centered)
  isGrinding: boolean;
  gatesPassed: number;
  totalGates: number;
  timeBonusSeconds: number;
  coinsCollected: number;
  rank: number;
  totalRiders: number;
}

export interface InputState {
  steerLeft: boolean;
  steerRight: boolean;
  tuckDown: boolean;
  carveUp: boolean;
  jumpHold: boolean;
  jumpReleased: boolean;
  grabIndy: boolean;
  grabMethod: boolean;
  grabMute: boolean;
  grabStalefish: boolean;
  spinLeft: boolean;
  spinRight: boolean;
  flipForward: boolean;
  flipBackward: boolean;
}

export class SnowboardGameEngine {
  private container: HTMLDivElement;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private clock: THREE.Clock;

  // Game Settings & Configuration
  private rider: RiderStats;
  private board: SnowboardStats;
  private course: CourseConfig;
  private weather: WeatherType;
  private gameMode: 'match_race' | 'trick_attack' | 'freeride' | 'academy';

  // Player 3D Group & Mesh references
  private playerGroup!: THREE.Group;
  private boardMesh!: THREE.Mesh;
  private riderBodyGroup!: THREE.Group;
  private leftArmGroup!: THREE.Group;
  private rightArmGroup!: THREE.Group;
  private snowTrailEmitter!: THREE.Points;
  private snowParticleGeo!: THREE.BufferGeometry;
  private snowParticlePositions!: Float32Array;

  // Physics State
  private posX = 0; // Lateral position (-25 to +25)
  private posY = 0; // Vertical height above slope
  private posZ = 0; // Downhill progress (0 to courseLength)
  private velX = 0;
  private velY = 0;
  private velZ = 0; // Speed downhill (m/s)

  private yawAngle = 0; // Board turn angle (rad)
  private pitchAngle = 0; // Flip rotation (rad)
  private rollAngle = 0; // Carve tilt / spin rotation (rad)
  private spinSpeed = 0;
  private flipSpeed = 0;

  private isAirborne = false;
  private isGrinding = false;
  private isWipedOut = false;
  private wipeoutTimer = 0;
  private jumpCharge = 0; // 0 to 1
  private balance = 100; // Balance meter

  // Trick Tracking in Air
  private airborneDegreesSpin = 0;
  private airborneDegreesFlip = 0;
  private activeGrabs: Set<string> = new Set();
  private currentAirTricks: string[] = [];
  private comboCount = 0;
  private airTimeCount = 0;

  // Race & Course Data
  private gates: { z: number; x: number; passed: boolean }[] = [];
  private rails: { z: number; x: number; length: number; height: number }[] = [];
  private jumpRamps: { z: number; x: number; width: number; height: number }[] = [];
  private coins: { z: number; x: number; y: number; mesh: THREE.Mesh; collected: boolean }[] = [];
  private aiRivals: AIRival[] = [];
  private aiMeshes: THREE.Group[] = [];

  // Weather Environment Nodes
  private weatherParticles!: THREE.Points;

  // Game Metrics
  private score = 0;
  private timeElapsed = 0;
  private gatesPassed = 0;
  private timeBonus = 0;
  private coinsCollected = 0;
  private lastLanding: 'PERFECT' | 'CLEAN' | 'SKETCHY' | 'WIPEOUT' | null = null;
  private landingMsg = '';
  private trickBanner = '';

  // Camera settings
  public cameraView: 'chase' | 'action' | 'top' | 'board' = 'chase';
  private cameraShake = 0;

  // Animation Loop
  private reqId: number | null = null;
  private onStateUpdate?: (data: GameStateData) => void;
  private onGameOver?: (finalScore: number, finalTimeMs: number, coinsCollected: number) => void;

  constructor(
    container: HTMLDivElement,
    rider: RiderStats,
    board: SnowboardStats,
    course: CourseConfig,
    weather: WeatherType,
    gameMode: 'match_race' | 'trick_attack' | 'freeride' | 'academy',
    onStateUpdate?: (data: GameStateData) => void,
    onGameOver?: (finalScore: number, finalTimeMs: number, coinsCollected: number) => void
  ) {
    this.container = container;
    this.rider = rider;
    this.board = board;
    this.course = course;
    this.weather = weather;
    this.gameMode = gameMode;
    this.clock = new THREE.Clock();
    this.onStateUpdate = onStateUpdate;
    this.onGameOver = onGameOver;

    this.initThree();
    this.buildTerrain();
    this.buildPlayer();
    this.buildCourseObjects();
    this.setupWeather();
    if (this.gameMode === 'match_race') {
      this.initAIRivals();
    }
  }

  // --- Initialize 3D Scene ---
  private initThree() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();

    // Fog & Background based on Weather
    this.applyWeatherStyle();

    this.camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 1000);
    this.camera.position.set(0, 4, -8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.container.appendChild(this.renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff5ea, 1.2);
    sunLight.position.set(50, 100, -50);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 300;
    const d = 40;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    this.scene.add(sunLight);

    window.addEventListener('resize', this.handleResize);
  }

  private applyWeatherStyle() {
    if (this.weather === 'sunny') {
      this.scene.background = new THREE.Color(0x7dd3fc);
      this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.003);
    } else if (this.weather === 'sunset') {
      this.scene.background = new THREE.Color(0xf97316);
      this.scene.fog = new THREE.FogExp2(0xfdba74, 0.004);
    } else if (this.weather === 'night') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x1e293b, 0.005);
    } else if (this.weather === 'blizzard') {
      this.scene.background = new THREE.Color(0xcbd5e1);
      this.scene.fog = new THREE.FogExp2(0x94a3b8, 0.015);
    } else {
      this.scene.background = new THREE.Color(0x93c5fd);
      this.scene.fog = new THREE.FogExp2(0xbfdbfe, 0.004);
    }
  }

  // --- Terrain Generator ---
  private buildTerrain() {
    const courseLen = this.course.lengthMeters;
    const width = 60;
    const segmentsX = 40;
    const segmentsZ = Math.min(300, Math.floor(courseLen / 10));

    const geo = new THREE.PlaneGeometry(width, courseLen, segmentsX, segmentsZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Downhill slope gradient calculation
      const slopeAngle = (this.course.slopeAngleDeg * Math.PI) / 180;
      let y = -z * Math.tan(slopeAngle);

      // Add mountain undulating ridges on borders
      const borderDist = Math.abs(x) / (width / 2);
      if (borderDist > 0.6) {
        y += Math.pow((borderDist - 0.6) * 2.5, 2) * 12; // High snow walls
      } else {
        // Subtle powder bumps
        y += Math.sin(x * 0.3) * Math.cos(z * 0.05) * 0.4;
      }

      // Halfpipe Section in Middle of Track if enabled
      if (this.course.hasHalfpipe && z > 300 && z < 700) {
        const pipeRadius = 18;
        const normX = x / pipeRadius;
        if (Math.abs(normX) < 1) {
          // U-shaped halfpipe curve
          const pipeY = -Math.cos(normX * Math.PI * 0.5) * 6;
          y += pipeY;
        }
      }

      pos.setY(i, y);
    }

    geo.computeVertexNormals();

    const snowTex = this.createSnowTexture();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.8,
      metalness: 0.1,
      map: snowTex,
    });

    const terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    terrainMesh.position.set(0, 0, courseLen / 2);
    this.scene.add(terrainMesh);
  }

  private createSnowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle noise sparkle pattern
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = Math.random() * 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(8, 50);
    return texture;
  }

  // --- Player 3D Mesh ---
  private buildPlayer() {
    this.playerGroup = new THREE.Group();

    // 1. Snowboard Mesh
    const boardGeo = new THREE.BoxGeometry(0.5, 0.06, 1.8);
    // Bevel front and tail of board
    const boardMat = new THREE.MeshStandardMaterial({
      color: this.board.color,
      roughness: 0.3,
      metalness: 0.5,
    });
    this.boardMesh = new THREE.Mesh(boardGeo, boardMat);
    this.boardMesh.castShadow = true;
    this.boardMesh.position.set(0, 0.03, 0);

    // Board Stencil / Graphic accent stripe
    const stripeGeo = new THREE.BoxGeometry(0.3, 0.07, 1.2);
    const stripeMat = new THREE.MeshStandardMaterial({ color: this.board.accentColor });
    const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    this.boardMesh.add(stripeMesh);

    // Bindings
    const bindingGeo = new THREE.BoxGeometry(0.35, 0.1, 0.25);
    const bindingMat = new THREE.MeshStandardMaterial({ color: 0x111827 });
    const b1 = new THREE.Mesh(bindingGeo, bindingMat);
    b1.position.set(0, 0.08, -0.45);
    const b2 = new THREE.Mesh(bindingGeo, bindingMat);
    b2.position.set(0, 0.08, 0.45);
    this.boardMesh.add(b1);
    this.boardMesh.add(b2);

    this.playerGroup.add(this.boardMesh);

    // 2. Rider Group
    this.riderBodyGroup = new THREE.Group();
    this.riderBodyGroup.position.set(0, 0.1, 0);

    // Pants / Boots
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const bootGeo = new THREE.BoxGeometry(0.25, 0.3, 0.35);
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

    const leftBoot = new THREE.Mesh(bootGeo, bootMat);
    leftBoot.position.set(0, 0.15, -0.45);
    const rightBoot = new THREE.Mesh(bootGeo, bootMat);
    rightBoot.position.set(0, 0.15, 0.45);
    this.riderBodyGroup.add(leftBoot);
    this.riderBodyGroup.add(rightBoot);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.12, 0.1, 0.6);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(0, 0.5, -0.4);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0, 0.5, 0.4);
    this.riderBodyGroup.add(leftLeg);
    this.riderBodyGroup.add(rightLeg);

    // Torso / Jacket
    const jacketMat = new THREE.MeshStandardMaterial({ color: this.rider.suitColor, roughness: 0.5 });
    const jacketGeo = new THREE.BoxGeometry(0.5, 0.75, 0.8);
    const jacketMesh = new THREE.Mesh(jacketGeo, jacketMat);
    jacketMesh.castShadow = true;
    jacketMesh.position.set(0, 1.1, 0);
    this.riderBodyGroup.add(jacketMesh);

    // Arms
    const armGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.6);
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x000000 });

    this.leftArmGroup = new THREE.Group();
    const leftArmMesh = new THREE.Mesh(armGeo, jacketMat);
    leftArmMesh.position.set(0, -0.25, 0);
    const leftGlove = new THREE.Mesh(new THREE.SphereGeometry(0.1), gloveMat);
    leftGlove.position.set(0, -0.55, 0);
    this.leftArmGroup.add(leftArmMesh);
    this.leftArmGroup.add(leftGlove);
    this.leftArmGroup.position.set(0, 1.35, -0.45);
    this.riderBodyGroup.add(this.leftArmGroup);

    this.rightArmGroup = new THREE.Group();
    const rightArmMesh = new THREE.Mesh(armGeo, jacketMat);
    rightArmMesh.position.set(0, -0.25, 0);
    const rightGlove = new THREE.Mesh(new THREE.SphereGeometry(0.1), gloveMat);
    rightGlove.position.set(0, -0.55, 0);
    this.rightArmGroup.add(rightArmMesh);
    this.rightArmGroup.add(rightGlove);
    this.rightArmGroup.position.set(0, 1.35, 0.45);
    this.riderBodyGroup.add(this.rightArmGroup);

    // Head, Helmet & Goggles
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.6, 0);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbd38d });
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), skinMat);
    headGroup.add(headMesh);

    // Helmet / Beanie
    const helmetMat = new THREE.MeshStandardMaterial({ color: this.rider.color });
    const helmetMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), helmetMat);
    helmetMesh.position.set(0, 0.03, 0);
    headGroup.add(helmetMesh);

    // Goggles
    const goggleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.1, metalness: 0.9 });
    const goggleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.32), goggleMat);
    goggleMesh.position.set(0.14, 0.02, 0);
    headGroup.add(goggleMesh);

    this.riderBodyGroup.add(headGroup);

    this.playerGroup.add(this.riderBodyGroup);
    this.scene.add(this.playerGroup);

    // 3. Snow Particle Trail Emitter
    const particleCount = 120;
    this.snowParticleGeo = new THREE.BufferGeometry();
    this.snowParticlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i++) {
      this.snowParticlePositions[i] = 0;
    }
    this.snowParticleGeo.setAttribute('position', new THREE.BufferAttribute(this.snowParticlePositions, 3));

    const snowParticleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.25,
      transparent: true,
      opacity: 0.8,
    });
    this.snowTrailEmitter = new THREE.Points(this.snowParticleGeo, snowParticleMat);
    this.scene.add(this.snowTrailEmitter);
  }

  // --- Course Objects (Ramps, Rails, Trees, Gates, Coins) ---
  private buildCourseObjects() {
    const totalDist = this.course.lengthMeters;

    // 1. Trees & Rocks along track
    const treeGeo = new THREE.ConeGeometry(2, 6, 8);
    const trunkGeo = new THREE.CylinderGeometry(0.4, 0.5, 2);
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03 });

    for (let z = 50; z < totalDist - 50; z += 18) {
      // Tree clusters on left and right borders
      const side = Math.random() > 0.5 ? 1 : -1;
      const x = (14 + Math.random() * 12) * side;
      const y = this.getTerrainHeight(x, z);

      const treeGroup = new THREE.Group();
      const leaves = new THREE.Mesh(treeGeo, treeMat);
      leaves.position.set(0, 4, 0);
      leaves.castShadow = true;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(0, 1, 0);

      treeGroup.add(leaves);
      treeGroup.add(trunk);
      treeGroup.position.set(x, y, z);
      const scale = 0.8 + Math.random() * 0.5;
      treeGroup.scale.set(scale, scale, scale);
      this.scene.add(treeGroup);
    }

    // 2. Slalom Gates (Red & Blue Flag Poles)
    if (this.course.hasGates) {
      for (let z = 100; z < totalDist - 100; z += 80) {
        const gateX = (Math.random() * 12 - 6);
        this.gates.push({ z, x: gateX, passed: false });

        const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 3);
        const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444 });
        const blueMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6 });

        const isRed = (this.gates.length % 2 === 0);
        const mat = isRed ? redMat : blueMat;
        const y = this.getTerrainHeight(gateX, z);

        const p1 = new THREE.Mesh(poleGeo, mat);
        p1.position.set(gateX - 3.5, y + 1.5, z);
        const p2 = new THREE.Mesh(poleGeo, mat);
        p2.position.set(gateX + 3.5, y + 1.5, z);

        // Banner between poles
        const bannerGeo = new THREE.BoxGeometry(6.8, 0.6, 0.05);
        const banner = new THREE.Mesh(bannerGeo, mat);
        banner.position.set(gateX, y + 2.6, z);

        this.scene.add(p1);
        this.scene.add(p2);
        this.scene.add(banner);
      }
    }

    // 3. Kickers / Jump Ramps
    for (let z = 120; z < totalDist - 120; z += 110) {
      const rampX = (Math.random() * 14 - 7);
      const y = this.getTerrainHeight(rampX, z);

      const rampGeo = new THREE.BoxGeometry(6, 1.8, 8);
      // Slope ramp geometry
      const rampMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
      const rampMesh = new THREE.Mesh(rampGeo, rampMat);
      rampMesh.rotation.x = -0.22;
      rampMesh.position.set(rampX, y + 0.6, z);
      rampMesh.receiveShadow = true;
      rampMesh.castShadow = true;
      this.scene.add(rampMesh);

      this.jumpRamps.push({ z, x: rampX, width: 6, height: 1.8 });
    }

    // 4. Grind Rails & Wooden Logs
    for (let z = 180; z < totalDist - 150; z += 160) {
      const railX = (Math.random() * 10 - 5);
      const y = this.getTerrainHeight(railX, z);

      const length = 15;
      const height = 1.2;
      const railGeo = new THREE.CylinderGeometry(0.12, 0.12, length);
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
      const railMesh = new THREE.Mesh(railGeo, railMat);
      railMesh.rotation.x = Math.PI / 2;
      railMesh.position.set(railX, y + height, z + length / 2);

      // Support posts
      const postGeo = new THREE.CylinderGeometry(0.1, 0.1, height);
      const postMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
      const post1 = new THREE.Mesh(postGeo, postMat);
      post1.position.set(railX, y + height / 2, z + 2);
      const post2 = new THREE.Mesh(postGeo, postMat);
      post2.position.set(railX, y + height / 2, z + length - 2);

      this.scene.add(railMesh);
      this.scene.add(post1);
      this.scene.add(post2);

      this.rails.push({ z, x: railX, length, height });
    }

    // 5. Gold Coins floating
    for (let z = 80; z < totalDist - 50; z += 45) {
      const coinX = (Math.random() * 16 - 8);
      const y = this.getTerrainHeight(coinX, z) + 1.2 + Math.random() * 1.5;

      const coinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16);
      const coinMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.1 });
      const coinMesh = new THREE.Mesh(coinGeo, coinMat);
      coinMesh.rotation.x = Math.PI / 2;
      coinMesh.position.set(coinX, y, z);
      this.scene.add(coinMesh);

      this.coins.push({ z, x: coinX, y, mesh: coinMesh, collected: false });
    }
  }

  // --- Weather Particles ---
  private setupWeather() {
    const count = this.weather === 'blizzard' ? 1200 : 400;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = Math.random() * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: this.weather === 'blizzard' ? 0.35 : 0.2,
      transparent: true,
      opacity: 0.85,
    });

    this.weatherParticles = new THREE.Points(geo, mat);
    this.scene.add(this.weatherParticles);
  }

  // --- AI Rivals Init ---
  private initAIRivals() {
    const aiData: AIRival[] = [
      {
        id: 'ai_1',
        rider: { id: 'bot1', name: 'Rival Kensuke', nickname: '', country: '', avatar: '', color: '#3b82f6', suitColor: '#2563eb', topSpeed: 8, acceleration: 8, carving: 8, jumpPop: 7, spinRate: 7, description: '' },
        distanceProgress: 10,
        lateralPos: -4,
        speed: 12,
        rank: 2,
      },
      {
        id: 'ai_2',
        rider: { id: 'bot2', name: 'Rival Dion', nickname: '', country: '', avatar: '', color: '#ef4444', suitColor: '#dc2626', topSpeed: 9, acceleration: 9, carving: 6, jumpPop: 6, spinRate: 6, description: '' },
        distanceProgress: 5,
        lateralPos: 4,
        speed: 13,
        rank: 3,
      },
      {
        id: 'ai_3',
        rider: { id: 'bot3', name: 'Rival Akari', nickname: '', country: '', avatar: '', color: '#ec4899', suitColor: '#db2777', topSpeed: 7, acceleration: 8, carving: 9, jumpPop: 8, spinRate: 8, description: '' },
        distanceProgress: 0,
        lateralPos: 0,
        speed: 11.5,
        rank: 4,
      }
    ];

    this.aiRivals = aiData;

    aiData.forEach((rival) => {
      const group = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.06, 1.8),
        new THREE.MeshStandardMaterial({ color: rival.rider.suitColor })
      );
      const rider = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 1.4, 0.6),
        new THREE.MeshStandardMaterial({ color: rival.rider.color })
      );
      rider.position.set(0, 0.7, 0);
      group.add(board);
      group.add(rider);
      this.scene.add(group);
      this.aiMeshes.push(group);
    });
  }

  // --- Terrain Height Lookup ---
  private getTerrainHeight(x: number, z: number): number {
    const slopeAngle = (this.course.slopeAngleDeg * Math.PI) / 180;
    let y = -z * Math.tan(slopeAngle);

    // Border snowbanks
    const borderDist = Math.abs(x) / 30;
    if (borderDist > 0.6) {
      y += Math.pow((borderDist - 0.6) * 2.5, 2) * 12;
    }

    // Halfpipe dip
    if (this.course.hasHalfpipe && z > 300 && z < 700) {
      const pipeRadius = 18;
      const normX = x / pipeRadius;
      if (Math.abs(normX) < 1) {
        y += -Math.cos(normX * Math.PI * 0.5) * 6;
      }
    }

    return y;
  }

  // --- Main Start & Physics Loop ---
  public start() {
    this.clock.start();
    sound.startContinuousSounds();
    sound.startMusic();
    this.loop();
  }

  public stop() {
    if (this.reqId !== null) {
      cancelAnimationFrame(this.reqId);
      this.reqId = null;
    }
    sound.stopMusic();
  }

  public updateInputs(input: InputState) {
    if (this.isWipedOut) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    this.timeElapsed += dt * 1000;

    // --- 1. Downhill & Steering Physics ---
    const topSpeedBase = (this.rider.topSpeed + this.board.speedBonus) * 2.8; // m/s
    const accelBase = (this.rider.acceleration + 5) * 0.8;
    const carvePower = (this.rider.carving + this.board.carveBonus) * 0.35;

    // Special Ability: Dion / Speed Demon Nitro Stance
    const hasNitroStance = this.rider.id === 'dion' || this.rider.specialAbility === 'Nitro Speed Thrust';
    const tuckMultiplier = hasNitroStance ? 1.55 : 1.3;
    const targetTopSpeed = input.tuckDown ? topSpeedBase * tuckMultiplier : topSpeedBase;

    if (!this.isAirborne && !this.isWipedOut) {
      // Accelerate forward
      if (this.velZ < targetTopSpeed) {
        this.velZ += accelBase * dt;
      }

      // Steering
      let turnAmount = 0;
      if (input.steerLeft) turnAmount = -1;
      if (input.steerRight) turnAmount = 1;

      if (turnAmount !== 0) {
        this.yawAngle = THREE.MathUtils.lerp(this.yawAngle, turnAmount * 0.6, dt * carvePower * 8);
        this.velX += turnAmount * carvePower * 14 * dt;
        
        // Special Ability: Akari / Super Carve Grip (zero carving speed loss)
        const hasCarveGrip = this.rider.id === 'akari' || this.rider.specialAbility === 'Super Carve Grip';
        if (!hasCarveGrip) {
          this.velZ -= Math.abs(turnAmount) * 1.2 * dt;
        }
      } else {
        this.yawAngle = THREE.MathUtils.lerp(this.yawAngle, 0, dt * 6);
        this.velX *= 0.92; // Lateral friction
      }

      // Roll carving angle
      this.rollAngle = THREE.MathUtils.lerp(this.rollAngle, -turnAmount * 0.35, dt * 8);

      // Sound feedback for carving
      sound.updateCarveAndWind(this.velZ / topSpeedBase, turnAmount, false);
    } else if (this.isAirborne) {
      // Airborne Rotation Control (Left/Right Spin & Up/Down Flip)
      let spinDir = 0;
      if (input.spinLeft || input.steerLeft) spinDir = -1;
      if (input.spinRight || input.steerRight) spinDir = 1;

      // Special Ability: Ricky / 1080 Spin Surge or Carbon Matrix Board (+35% faster spin)
      const hasSpinSurge = this.rider.id === 'ricky' || this.board.id === 'carbon_light' || this.rider.specialAbility === '1080 Spin Surge';
      const spinBoost = hasSpinSurge ? 1.35 : 1.0;
      const spinRateMultiplier = (this.rider.spinRate + this.board.spinBonus) * 1.2 * spinBoost;

      this.rollAngle += spinDir * spinRateMultiplier * 8.5 * dt;
      this.airborneDegreesSpin += Math.abs(spinDir * spinRateMultiplier * 8.5 * dt * (180 / Math.PI));

      let flipDir = 0;
      if (input.flipForward || input.carveUp) flipDir = 1;
      if (input.flipBackward || input.tuckDown) flipDir = -1;

      this.pitchAngle += flipDir * 6.5 * dt;
      this.airborneDegreesFlip += Math.abs(flipDir * 6.5 * dt * (180 / Math.PI));

      // Airborne Grab Tricks
      if (input.grabIndy) this.triggerGrab('Indy Grab');
      if (input.grabMethod) this.triggerGrab('Method Grab');
      if (input.grabMute) this.triggerGrab('Mute Grab');
      if (input.grabStalefish) this.triggerGrab('Stalefish Grab');

      sound.updateCarveAndWind(this.velZ / topSpeedBase, 0, true);
    }

    // --- 2. Jump Charge & Launch ---
    if (!this.isAirborne && input.jumpHold) {
      this.jumpCharge = Math.min(1, this.jumpCharge + dt * 2.5);
      // Crouch legs visual
      this.riderBodyGroup.position.y = 0.1 - this.jumpCharge * 0.15;
    }

    if (!this.isAirborne && (input.jumpReleased || (!input.jumpHold && this.jumpCharge > 0.1))) {
      // Special Ability: Rob / G-Force Jump Pop (+40% pop jump height)
      const hasGForcePop = this.rider.id === 'rob' || this.rider.specialAbility === 'G-Force Jump Pop';
      const popMultiplier = hasGForcePop ? 1.4 : 1.0;

      const popBonus = (this.rider.jumpPop + this.board.popBonus) * 0.8 * popMultiplier;
      const jumpVel = (6.5 + this.jumpCharge * 5.5) * popMultiplier + popBonus;
      this.velY = jumpVel;
      this.isAirborne = true;
      this.jumpCharge = 0;
      this.airTimeCount = 0;
      this.airborneDegreesSpin = 0;
      this.airborneDegreesFlip = 0;
      this.currentAirTricks = [];
      this.riderBodyGroup.position.y = 0.1;

      sound.playJump();
    }

    // --- 3. Gravity & Terrain Contact ---
    this.posZ += this.velZ * dt;
    this.posX += this.velX * dt;
    // Bound lateral movement within course walls
    this.posX = Math.max(-25, Math.min(25, this.posX));

    const groundY = this.getTerrainHeight(this.posX, this.posZ);

    if (this.isAirborne) {
      const gravity = 18; // m/s^2
      this.velY -= gravity * dt;
      this.posY += this.velY * dt;
      this.airTimeCount += dt * 1000;

      // Halfpipe vertical boost check
      if (this.course.hasHalfpipe && this.posZ > 300 && this.posZ < 700) {
        if (Math.abs(this.posX) > 12 && this.velX * Math.sign(this.posX) > 0) {
          // Launching off halfpipe lip!
          this.velY += 4.5 * dt;
        }
      }

      // Check Rail Contact
      this.checkRailGrind(dt);

      // Landing Check
      if (this.posY <= groundY && !this.isGrinding) {
        this.handleLanding(groundY);
      }
    } else {
      // On ground
      this.posY = groundY;
      this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, 0, dt * 10);
    }

    // --- 4. Wipeout Timer & Recovery ---
    if (this.isWipedOut) {
      this.wipeoutTimer -= dt * 1000;
      this.velZ = Math.max(0, this.velZ - 15 * dt);
      if (this.wipeoutTimer <= 0) {
        this.isWipedOut = false;
        this.rollAngle = 0;
        this.pitchAngle = 0;
      }
    }

    // --- 5. Course Interactions (Gates & Coins) ---
    this.checkGates();
    this.checkCoins();

    // --- 6. AI Rivals Progress ---
    if (this.gameMode === 'match_race') {
      this.updateAIRivals(dt);
    }

    // --- 7. Check Finish Line ---
    if (this.posZ >= this.course.lengthMeters && this.gameMode !== 'freeride') {
      if (this.onGameOver) {
        this.onGameOver(this.score, this.timeElapsed, this.coinsCollected);
      }
    }
  }

  private triggerGrab(grabName: string) {
    if (!this.activeGrabs.has(grabName)) {
      this.activeGrabs.add(grabName);
      if (!this.currentAirTricks.includes(grabName)) {
        this.currentAirTricks.push(grabName);
        this.score += 400;
        sound.playTrickGrab();
      }
    }
  }

  private checkRailGrind(dt: number) {
    for (const rail of this.rails) {
      if (Math.abs(this.posZ - rail.z) < rail.length / 2 && Math.abs(this.posX - rail.x) < 1.2) {
        const railGroundY = this.getTerrainHeight(rail.x, rail.z);
        const railTopY = railGroundY + rail.height;

        if (Math.abs(this.posY - railTopY) < 0.6 && this.velY <= 0) {
          // Snap onto rail grind!
          this.isAirborne = true;
          this.isGrinding = true;
          this.posY = railTopY;
          this.velY = 0;

          this.score += Math.floor(1000 * dt);
          this.trickBanner = '50-50 RAIL GRIND 🔥';
          sound.playRailGrind();
          return;
        }
      }
    }
    this.isGrinding = false;
  }

  private handleLanding(groundY: number) {
    this.posY = groundY;
    this.velY = 0;
    this.isAirborne = false;
    this.isGrinding = false;

    // Check Landing Alignment
    const normalizedRoll = Math.abs((this.rollAngle * 180) / Math.PI) % 360;
    const normalizedPitch = Math.abs((this.pitchAngle * 180) / Math.PI) % 360;

    const rollDev = Math.min(normalizedRoll, Math.abs(360 - normalizedRoll));
    const pitchDev = Math.min(normalizedPitch, Math.abs(360 - normalizedPitch));

    // Combine spin and flip calculation
    const totalSpin = Math.floor(this.airborneDegreesSpin / 180) * 180;
    const totalFlip = Math.floor(this.airborneDegreesFlip / 360);

    let landingQuality: 'PERFECT' | 'CLEAN' | 'SKETCHY' | 'WIPEOUT' = 'CLEAN';

    if (rollDev > 55 || pitchDev > 55) {
      landingQuality = 'WIPEOUT';
    } else if (rollDev < 15 && pitchDev < 15) {
      landingQuality = 'PERFECT';
    } else if (rollDev < 35 && pitchDev < 35) {
      landingQuality = 'CLEAN';
    } else {
      landingQuality = 'SKETCHY';
    }

    this.lastLanding = landingQuality;

    if (landingQuality === 'WIPEOUT') {
      this.isWipedOut = true;
      this.wipeoutTimer = 2200;
      this.landingMsg = 'WIPEOUT! POWDER TUMBLE!';
      this.trickBanner = 'CRASHED!';
      this.comboCount = 0;
      sound.playLanding('WIPEOUT');
    } else {
      // Calculate Trick Points
      let trickScore = 0;

      // 1. Spin score
      if (totalSpin >= 1080) {
        trickScore += 6000;
        this.currentAirTricks.push('1080° SPIN!!');
        sound.play1080Combo();
      } else if (totalSpin >= 720) {
        trickScore += 2400;
        this.currentAirTricks.push('720° Spin');
      } else if (totalSpin >= 540) {
        trickScore += 1300;
        this.currentAirTricks.push('540° Spin');
      } else if (totalSpin >= 360) {
        trickScore += 600;
        this.currentAirTricks.push('360° Spin');
      } else if (totalSpin >= 180) {
        trickScore += 250;
        this.currentAirTricks.push('180° Spin');
      }

      // 2. Flip score
      if (totalFlip > 0) {
        trickScore += totalFlip * 1600;
        this.currentAirTricks.push(`Backflip x${totalFlip}`);
      }

      // Landing Multipliers
      let multiplier = 1.0;
      if (landingQuality === 'PERFECT') {
        multiplier = 2.0;
        this.landingMsg = 'PERFECT LANDING! +SPEED BOOST!';
        this.velZ *= 1.25; // Speed boost!
        this.cameraShake = 0.5;
      } else if (landingQuality === 'CLEAN') {
        multiplier = 1.2;
        this.landingMsg = 'CLEAN LANDING!';
      } else {
        multiplier = 0.6;
        this.landingMsg = 'SKETCHY LANDING!';
        this.balance = Math.max(20, this.balance - 30);
      }

      this.comboCount += 1;
      const totalPoints = Math.floor(trickScore * multiplier * this.comboCount);
      this.score += totalPoints;

      if (this.currentAirTricks.length > 0) {
        this.trickBanner = `${this.currentAirTricks.join(' + ')} [${totalPoints} PTS]`;
      }

      sound.playLanding(landingQuality);
    }

    // Reset air state
    this.activeGrabs.clear();
    this.rollAngle = 0;
    this.pitchAngle = 0;
  }

  private checkGates() {
    for (const gate of this.gates) {
      if (!gate.passed && Math.abs(this.posZ - gate.z) < 2.5) {
        gate.passed = true;
        if (Math.abs(this.posX - gate.x) < 3.5) {
          // Passed inside gate!
          this.gatesPassed += 1;
          this.timeBonus += 2; // -2 seconds bonus
          this.score += 1000;
          this.velZ *= 1.1; // Speed boost!
          sound.playChime(1000, 0.15);
          this.trickBanner = 'GATE PASSED! +2s TIME BONUS!';
        }
      }
    }
  }

  private checkCoins() {
    for (const coin of this.coins) {
      if (!coin.collected && Math.abs(this.posZ - coin.z) < 2 && Math.abs(this.posX - coin.x) < 1.8) {
        coin.collected = true;
        coin.mesh.visible = false;
        this.coinsCollected += 1;
        this.score += 500;
        sound.playChime(1200, 0.12);
      }
    }
  }

  private updateAIRivals(dt: number) {
    this.aiRivals.forEach((rival, idx) => {
      rival.distanceProgress += rival.speed * dt;
      // Slight lateral sway
      rival.lateralPos += Math.sin(this.timeElapsed * 0.002 + idx) * 2 * dt;

      const mesh = this.aiMeshes[idx];
      if (mesh) {
        const groundY = this.getTerrainHeight(rival.lateralPos, rival.distanceProgress);
        mesh.position.set(rival.lateralPos, groundY + 0.1, rival.distanceProgress);
      }
    });

    // Calculate player rank among rivals
    const allDistances = [
      { id: 'player', dist: this.posZ },
      ...this.aiRivals.map((r) => ({ id: r.id, dist: r.distanceProgress })),
    ];
    allDistances.sort((a, b) => b.dist - a.dist);
    const playerRank = allDistances.findIndex((d) => d.id === 'player') + 1;

    this.aiRivals[0].rank = playerRank; // Stored metric
  }

  // --- Main Animation Loop & Rendering ---
  private loop = () => {
    this.reqId = requestAnimationFrame(this.loop);

    // 1. Particle System Updates
    this.updateParticles();

    // 2. Animate Player 3D Mesh
    this.playerGroup.position.set(this.posX, this.posY, this.posZ);
    this.playerGroup.rotation.y = this.yawAngle;
    this.playerGroup.rotation.x = this.pitchAngle;
    this.playerGroup.rotation.z = this.rollAngle;

    // Arm positioning based on grabs
    if (this.activeGrabs.size > 0) {
      this.leftArmGroup.rotation.z = -1.2;
      this.rightArmGroup.rotation.z = 1.2;
    } else {
      this.leftArmGroup.rotation.z = THREE.MathUtils.lerp(this.leftArmGroup.rotation.z, 0, 0.1);
      this.rightArmGroup.rotation.z = THREE.MathUtils.lerp(this.rightArmGroup.rotation.z, 0, 0.1);
    }

    // 3. Camera Chase Dynamics
    this.updateCamera();

    // 4. Render 3D Scene
    this.renderer.render(this.scene, this.camera);

    // 5. Callback to React UI State
    if (this.onStateUpdate) {
      const topSpeedBase = (this.rider.topSpeed + this.board.speedBonus) * 2.8;
      this.onStateUpdate({
        speedKmh: Math.floor(this.velZ * 3.6),
        distanceTraveled: Math.floor(this.posZ),
        courseLength: this.course.lengthMeters,
        timeElapsedMs: Math.max(0, this.timeElapsed - this.timeBonus * 1000),
        score: this.score,
        comboMultiplier: this.comboCount,
        currentComboPoints: 0,
        isAirborne: this.isAirborne,
        airTimeMs: this.airTimeCount,
        altitudeMeters: Math.max(0, parseFloat((this.posY - this.getTerrainHeight(this.posX, this.posZ)).toFixed(1))),
        currentTrickText: this.trickBanner,
        lastLandingQuality: this.lastLanding,
        landingMessage: this.landingMsg,
        isWipedOut: this.isWipedOut,
        wipeoutTimerMs: this.wipeoutTimer,
        balance: this.balance,
        isGrinding: this.isGrinding,
        gatesPassed: this.gatesPassed,
        totalGates: this.gates.length,
        timeBonusSeconds: this.timeBonus,
        coinsCollected: this.coinsCollected,
        rank: this.getRank(),
        totalRiders: 4,
      });
    }
  };

  private getRank(): number {
    if (this.gameMode !== 'match_race') return 1;
    let rank = 1;
    for (const rival of this.aiRivals) {
      if (rival.distanceProgress > this.posZ) rank++;
    }
    return rank;
  }

  private updateParticles() {
    // Snow Spray on Carving
    if (!this.isAirborne && Math.abs(this.yawAngle) > 0.15 && this.velZ > 5) {
      const positions = this.snowParticleGeo.attributes.position.array as Float32Array;
      for (let i = positions.length - 3; i >= 3; i -= 3) {
        positions[i] = positions[i - 3];
        positions[i + 1] = positions[i - 2];
        positions[i + 2] = positions[i - 1];
      }
      positions[0] = this.posX + (Math.random() - 0.5) * 0.8;
      positions[1] = this.posY + 0.1;
      positions[2] = this.posZ - 0.5;
      this.snowParticleGeo.attributes.position.needsUpdate = true;
    }

    // Weather Particles motion
    if (this.weatherParticles) {
      const positions = this.weatherParticles.geometry.attributes.position.array as Float32Array;
      for (let i = 1; i < positions.length; i += 3) {
        positions[i] -= 0.4;
        if (positions[i] < 0) positions[i] = 30;
      }
      this.weatherParticles.position.set(this.posX, this.posY, this.posZ);
      this.weatherParticles.geometry.attributes.position.needsUpdate = true;
    }

    // Floating Coins Spin
    for (const coin of this.coins) {
      if (!coin.collected) {
        coin.mesh.rotation.z += 0.05;
      }
    }
  }

  private updateCamera() {
    const targetOffset = new THREE.Vector3();

    if (this.cameraView === 'chase') {
      targetOffset.set(-this.yawAngle * 3, 3.8 + (this.velZ / 25) * 1.2, -7 - (this.velZ / 20) * 2);
    } else if (this.cameraView === 'action') {
      targetOffset.set(2, 1.2, -4);
    } else if (this.cameraView === 'top') {
      targetOffset.set(0, 15, -2);
    } else {
      // Board POV
      targetOffset.set(0, 1.6, 0.8);
    }

    const camTarget = new THREE.Vector3(
      this.posX + targetOffset.x,
      this.posY + targetOffset.y,
      this.posZ + targetOffset.z
    );

    // Camera Shake on Landing Impact
    if (this.cameraShake > 0) {
      camTarget.x += (Math.random() - 0.5) * this.cameraShake;
      camTarget.y += (Math.random() - 0.5) * this.cameraShake;
      this.cameraShake = Math.max(0, this.cameraShake - 0.05);
    }

    this.camera.position.lerp(camTarget, 0.1);
    this.camera.lookAt(this.posX, this.posY + 1.2, this.posZ + 6);

    // Dynamic FOV stretch based on speed
    const speedRatio = this.velZ / 25;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 65 + speedRatio * 15, 0.05);
    this.camera.updateProjectionMatrix();
  }

  private handleResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    this.stop();
    window.removeEventListener('resize', this.handleResize);
    if (this.renderer && this.renderer.domElement) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
