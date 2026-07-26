import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BallPhysics, SimulationParams, SceneControl } from '../types';

interface FestivityCanvasProps {
  key?: string | number;
  onInteract: (isInteracting: boolean) => void;
  onReady: () => void;
  mousePosRef: React.RefObject<{ x: number; y: number; isDown: boolean }>;
  controlRef: React.RefObject<SceneControl>;
  ballColor: string;
}

// --- small math helpers -----------------------------------------------------
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export default function FestivityCanvas({
  onInteract,
  onReady,
  mousePosRef,
  controlRef,
  ballColor,
}: FestivityCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;

    // --- SCENE SETUP ---
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 11);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // --- LIGHTS ---
    const hemiLight = new THREE.HemisphereLight(0xffffff, new THREE.Color(ballColor), 1.6);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(-6, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0003;
    keyLight.shadow.radius = 12.0;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.25);
    rimLight.position.set(8, 7, -8);
    scene.add(rimLight);

    const frontLight = new THREE.DirectionalLight(0xffffff, 0.4);
    frontLight.position.set(0, 0, 11);
    scene.add(frontLight);

    const sideBounceLight = new THREE.DirectionalLight(0xffffff, 0.3);
    sideBounceLight.position.set(-9, -2, 4);
    scene.add(sideBounceLight);

    // --- SCREEN BOUNDARY PROJECTION VALUES ---
    let viewportWidth = 10;
    let viewportHeight = 6;

    const updateFrustumBounds = () => {
      const fovRad = THREE.MathUtils.degToRad(camera.fov);
      viewportHeight = 2 * Math.tan(fovRad / 2) * camera.position.z;
      viewportWidth = viewportHeight * (container.clientWidth / container.clientHeight);
    };
    updateFrustumBounds();

    // Fewer spheres on small screens for buttery performance.
    const isMobile = window.innerWidth < 768;
    const ballCount = isMobile ? 54 : 96;

    // --- PALETTE ---
    const getDynamicColors = (baseColor: string) => {
      const hex = baseColor.toLowerCase();
      if (hex === '#34d399') {
        return {
          pastel: new THREE.Color('#ECFDF5'), light: new THREE.Color('#A7F3D0'),
          medium: new THREE.Color('#34D399'), deep: new THREE.Color('#059669'),
          glass: new THREE.Color('#6EE7B7'),
        };
      } else if (hex === '#fdba74' || hex === '#fb923c') {
        return {
          pastel: new THREE.Color('#FFF7ED'), light: new THREE.Color('#FFEDD5'),
          medium: new THREE.Color('#FB923C'), deep: new THREE.Color('#EA580C'),
          glass: new THREE.Color('#FDBA74'),
        };
      } else if (hex === '#818cf8') {
        return {
          pastel: new THREE.Color('#F0F4FF'), light: new THREE.Color('#C7D2FE'),
          medium: new THREE.Color('#818CF8'), deep: new THREE.Color('#4F46E5'),
          glass: new THREE.Color('#A5B4FC'),
        };
      } else if (hex === '#7c3aed') {
        return {
          pastel: new THREE.Color('#F5F0FF'), light: new THREE.Color('#DDD6FE'),
          medium: new THREE.Color('#7C3AED'), deep: new THREE.Color('#5B21B6'),
          glass: new THREE.Color('#A78BFA'),
        };
      } else if (hex === '#e1fc03') {
        return {
          pastel: new THREE.Color('#FBFFE2'), light: new THREE.Color('#EFFE69'),
          medium: new THREE.Color('#E1FC03'), deep: new THREE.Color('#B1E200'),
          glass: new THREE.Color('#DCFF32'),
        };
      } else if (hex === '#ffc5c2' || hex === '#ffa19e') {
        return {
          pastel: new THREE.Color('#FFF5F4'), light: new THREE.Color('#FFECEB'),
          medium: new THREE.Color('#FFA6B3'), deep: new THREE.Color('#FF4D6D'),
          glass: new THREE.Color('#FFA6B3'),
        };
      } else if (hex === '#96e5ff') {
        return {
          pastel: new THREE.Color('#F0F9FF'), light: new THREE.Color('#C9F1FF'),
          medium: new THREE.Color('#96E5FF'), deep: new THREE.Color('#2BA5FF'),
          glass: new THREE.Color('#98E4FF'),
        };
      } else if (hex === '#2f69ff') {
        return {
          pastel: new THREE.Color('#ECEFFF'), light: new THREE.Color('#A8C1FF'),
          medium: new THREE.Color('#2F69FF'), deep: new THREE.Color('#0A33BF'),
          glass: new THREE.Color('#4D80FF'),
        };
      } else if (hex === '#141414' || hex === '#000000') {
        return {
          pastel: new THREE.Color('#D8D8D8'), light: new THREE.Color('#555555'),
          medium: new THREE.Color('#242424'), deep: new THREE.Color('#0A0A0A'),
          glass: new THREE.Color('#1F1F1F'),
        };
      }
      const c = new THREE.Color(baseColor);
      return {
        pastel: c.clone().offsetHSL(0, -0.15, 0.25),
        light: c.clone().offsetHSL(0, -0.05, 0.12),
        medium: c.clone(),
        deep: c.clone().offsetHSL(0.01, 0.1, -0.12),
        glass: c.clone(),
      };
    };

    const palette = getDynamicColors(ballColor);
    const isBlack = ['#141414', '#18181b', '#000000'].includes(ballColor.toLowerCase());

    // Scroll-driven palettes: hero (base) → mint (drop) → peach (heart).
    const palHero = palette;
    const palLime = getDynamicColors('#34D399');
    const palPink = getDynamicColors('#FDBA74');
    type Role = BallPhysics['role'];
    const ROLES: Role[] = ['pastel', 'light', 'medium', 'deep', 'glass'];
    // Reusable scratch colours so the per-frame morph allocates nothing.
    const curPal: Record<Role, THREE.Color> = {
      pastel: new THREE.Color(), light: new THREE.Color(), medium: new THREE.Color(),
      deep: new THREE.Color(), glass: new THREE.Color(),
    };

    const sphereGeometry = new THREE.SphereGeometry(1, 48, 48);

    // --- SPHERE CREATION ---
    const balls: BallPhysics[] = [];
    for (let i = 0; i < ballCount; i++) {
      let radius = 0.33;
      const rand = Math.random();
      if (rand < 0.3) radius = 0.27 + Math.random() * 0.12;
      else if (rand < 0.8) radius = 0.42 + Math.random() * 0.18;
      else radius = 0.66 + Math.random() * 0.21;

      const mass = Math.pow(radius, 3);

      let chosenColor = palette.medium;
      let color = palette.medium;
      let sphereMat: THREE.MeshPhysicalMaterial;
      let role: BallPhysics['role'] = 'medium';

      const isGlass = Math.random() < 0.22 && !isBlack;

      if (isGlass) {
        sphereMat = new THREE.MeshPhysicalMaterial({
          color: palette.glass, roughness: 0.08, metalness: 0.0,
          clearcoat: 1.0, clearcoatRoughness: 0.03, transmission: 0.95,
          ior: 1.485, thickness: 2.2,
          specularColor: new THREE.Color('#ffffff'), specularIntensity: 1.0,
          attenuationColor: palette.pastel, attenuationDistance: 1.0,
          emissive: palette.glass, emissiveIntensity: 0.12,
          transparent: true, // enables the fly-away fade in section 4
        });
        color = palette.glass;
        role = 'glass';
      } else {
        const colorRand = Math.random();
        if (colorRand < 0.25) { chosenColor = palette.pastel; role = 'pastel'; }
        else if (colorRand < 0.55) { chosenColor = palette.light; role = 'light'; }
        else if (colorRand < 0.85) { chosenColor = palette.medium; role = 'medium'; }
        else { chosenColor = palette.deep; role = 'deep'; }

        sphereMat = new THREE.MeshPhysicalMaterial({
          color: chosenColor, roughness: 0.44, metalness: 0.0,
          clearcoat: 0.24, clearcoatRoughness: 0.35,
          emissive: isBlack ? new THREE.Color('#000000') : chosenColor,
          emissiveIntensity: isBlack ? 0.0 : 0.08,
          transparent: true, // enables the fly-away fade in section 4
        });
        color = chosenColor;
      }

      const group = new THREE.Group();
      const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMat);
      sphereMesh.scale.setScalar(radius);
      sphereMesh.castShadow = true;
      sphereMesh.receiveShadow = true;
      group.add(sphereMesh);
      scene.add(group);

      const position = new THREE.Vector3(0, 0, 0);
      const velocity = new THREE.Vector3();

      balls.push({
        id: i, radius, mass, position, velocity,
        meshGroup: group, sphere: sphereMesh, material: sphereMat, role, isGlass,
        visualScale: radius, color,
        restPosition: new THREE.Vector3(0, 0, 0),
        shapeTarget: new THREE.Vector3(),
        angleY: Math.random() * Math.PI * 2,
        angleZ: 0.1 + Math.random() * 0.45,
      });
    }

    const meanRadius = balls.reduce((sum, b) => sum + b.radius, 0) / balls.length;
    // How much to scale balls down when they form the face (viewport-dependent).
    let shapeScale = 1;

    // --- HEART SILHOUETTE TARGETS --------------------------------------------
    // Fill the classic heart implicit (x²+y²-1)³ − x²y³ ≤ 0 by rejection
    // sampling, assigning each ball a uniform point inside. Recomputed on resize
    // so the heart fits the viewport AND the shrink factor is re-solved so it
    // reads solid in both landscape and portrait.
    const inHeart = (x: number, y: number) => {
      const a = x * x + y * y - 1;
      return a * a * a - x * x * y * y * y <= 0;
    };
    const assignHeartTargets = () => {
      // Scale (limited by the smaller axis) so the heart fills the viewport.
      const S = Math.min(viewportWidth * 0.30, viewportHeight * 0.27);
      const baseCY = -viewportHeight * 0.03;

      // Resolve the lobes/cusp: shrink balls so ~2.3 span a lobe radius (~0.45·S).
      shapeScale = Math.max(0.3, Math.min(1, (S * 0.45 / 2.3) / meanRadius));

      for (let i = 0; i < balls.length; i++) {
        let x = 0, y = 0, tries = 0;
        do {
          x = (Math.random() * 2 - 1) * 1.25;
          y = Math.random() * 2.55 - 1.4; // bbox y ∈ [-1.4, 1.15]
          tries++;
        } while (!inHeart(x, y) && tries < 60);
        // +0.12 lifts the heart so its mass centres in the viewport.
        balls[i].shapeTarget.set(x * S, (y + 0.12) * S + baseCY, (Math.random() - 0.5) * 0.35);
      }
    };
    assignHeartTargets();

    // --- ENTRANCE: park balls far offscreen, release on `started` -----------
    const scatterFar = (withInwardVelocity: boolean) => {
      const R = Math.max(viewportWidth, viewportHeight) * 1.5;
      for (const b of balls) {
        const a = Math.random() * Math.PI * 2;
        // wide ellipse so they sweep in "from all directions"
        const px = Math.cos(a) * R * 1.25;
        const py = Math.sin(a) * R * 0.85;
        const pz = (Math.random() - 0.5) * 4;
        b.position.set(px, py, pz);
        b.meshGroup.position.copy(b.position);
        if (withInwardVelocity) {
          b.velocity.set(-px, -py, -pz).normalize().multiplyScalar(0.08 + Math.random() * 0.05);
        } else {
          b.velocity.set(0, 0, 0);
        }
      }
    };
    scatterFar(false); // parked off-screen until the loader reveals

    // --- SIMULATION PARAMETERS ---
    const params: SimulationParams = {
      gravity: 0,
      rebound: -0.3,
      mouseRepelForce: 0.05,    // stronger base shove for a more immersive cursor
      mouseRepelRadius: 4.4,
      damping: 0.91,
      centerAttractForce: 0.0035,
      bounciness: 0.02,
    };

    // --- MOUSE PROJECTION ---
    const mouseProjVec = new THREE.Vector3();
    const mouseWorld3D = new THREE.Vector3();
    const updateMouse3D = () => {
      if (!mousePosRef.current) return;
      mouseProjVec.set(mousePosRef.current.x, mousePosRef.current.y, 0.5);
      mouseProjVec.unproject(camera);
      const dir = mouseProjVec.sub(camera.position).normalize();
      const distance = -camera.position.z / dir.z;
      mouseWorld3D.copy(camera.position).add(dir.multiplyScalar(distance));
    };

    // --- ANIMATION / PHYSICS LOOP ---
    let animationFrameId = 0;
    const clock = new THREE.Clock();
    let localStarted = false;
    let entranceStart = 0;
    let reportedReady = false;

    const diffVec = new THREE.Vector3();
    const collideDiff = new THREE.Vector3();
    const relVel = new THREE.Vector3();
    const deltaPos = new THREE.Vector3();
    const rotAxis = new THREE.Vector3();
    const prevMouseWorld = new THREE.Vector3();
    let mouseSpeed = 0; // world units the cursor swept this frame (drives momentum impulse)

    const simulateAndRender = () => {
      animationFrameId = requestAnimationFrame(simulateAndRender);

      const time = clock.getElapsedTime();
      clock.getDelta(); // keep clock advancing
      updateMouse3D();

      const ctrl = controlRef.current;

      // Release the entrance fly-in the first frame the loader hands over.
      if (ctrl?.started && !localStarted) {
        localStarted = true;
        entranceStart = time;
        scatterFar(true);
      }

      // Until released, just render the (empty) scene so the GPU warms up and
      // we can notify the loader that the 3D scene has mounted.
      if (!localStarted) {
        renderer.render(scene, camera);
        if (!reportedReady) {
          reportedReady = true;
          onReady();
        }
        return;
      }

      const progress = ctrl?.progress ?? 0;

      // --- mode blend factors ---
      const heroF = 1 - smoothstep(0.30, 0.80, progress);
      const dropRaw = smoothstep(0.40, 0.95, progress);
      // Section 4: the whole field accelerates into the camera and fades out.
      const flyF = smoothstep(2.7, 3.45, progress);
      // Generous range = the heart assembles slowly and smoothly as you scroll,
      // finishing as section 3 centres; then it releases as you head into 4.
      const shapeF = smoothstep(1.40, 2.05, progress) * (1 - smoothstep(2.55, 3.0, progress));
      // Gravity releases gently before the shape locks, so the heart eases into
      // place instead of sagging under residual gravity.
      const dropF = dropRaw * (1 - smoothstep(1.25, 1.75, progress));

      // --- scroll-driven palette morph: hero → volt-lime → rose-pink ---
      const bLime = smoothstep(0.55, 1.05, progress);
      const bPink = smoothstep(1.40, 1.95, progress);
      for (const role of ROLES) {
        curPal[role].copy(palHero[role]).lerp(palLime[role], bLime).lerp(palPink[role], bPink);
      }
      hemiLight.groundColor.copy(curPal.medium);

      // Entrance ramp: strong convergence pull that relaxes to normal cluster.
      const entranceT = easeOutCubic(clamp01((time - entranceStart) / 2.2));
      const attractionBoost = lerp(7.5, 1, entranceT);

      const isMouseInteracting = !!mousePosRef.current &&
        (Math.abs(mousePosRef.current.x) < 0.99 || Math.abs(mousePosRef.current.y) < 0.99);
      onInteract?.(isMouseInteracting);

      // Cursor momentum: how far the cursor swept this frame (0 when off-screen).
      mouseSpeed = isMouseInteracting ? mouseWorld3D.distanceTo(prevMouseWorld) : 0;
      if (mouseSpeed > 3) mouseSpeed = 3; // clamp teleport spikes on re-entry
      prevMouseWorld.copy(mouseWorld3D);

      // Damping varies by mode: viscous cluster → light air (so drops bounce) →
      // gentle settle in shape → near-frictionless in fly-away (speed builds up).
      let damping = 0.91;
      damping = lerp(damping, 0.992, dropF);
      damping = lerp(damping, 0.90, shapeF);
      damping = lerp(damping, 0.985, flyF);

      const camZ = camera.position.z;

      const clusterActive = Math.max(heroF, entranceT < 1 ? 1 : 0);

      // 1. ACCELERATIONS
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];

        // Calm brownian drift only while clustered in the hero.
        if (heroF > 0.01) {
          b.velocity.x += Math.sin(time * 0.4 + b.id * 1.5) * 0.0004 * b.radius * heroF;
          b.velocity.y += Math.cos(time * 0.5 + b.id * 1.2) * 0.0004 * b.radius * heroF;
          b.velocity.z += Math.sin(time * 0.35 + b.id) * 0.0001 * heroF;
        }

        // Hero / entrance elliptical cluster spring toward origin.
        const clusterStrength = params.centerAttractForce * attractionBoost * clusterActive;
        if (clusterStrength > 0.00001) {
          b.velocity.x += (0 - b.position.x) * clusterStrength * 0.38;
          b.velocity.y += (0 - b.position.y) * clusterStrength * 1.85;
          b.velocity.z += (0 - b.position.z) * clusterStrength * 1.8;
        }

        // Gravity drop (section 2).
        if (dropF > 0.001) {
          b.velocity.y -= 0.011 * dropF;
        }

        // Heart shape spring (section 3) — gentle k so it eases in smoothly.
        if (shapeF > 0.001) {
          const k = 0.06 * shapeF;
          b.velocity.x += (b.shapeTarget.x - b.position.x) * k;
          b.velocity.y += (b.shapeTarget.y - b.position.y) * k;
          b.velocity.z += (b.shapeTarget.z - b.position.z) * k;
        }

        // Fly-away (section 4): accelerate toward the camera (+z) and spread out,
        // staggered per ball so the field whooshes past the lens in a wave.
        if (flyF > 0.001) {
          const stagger = (b.id * 0.6180339887) % 1;           // 0..1 golden-ratio spread
          const local = smoothstep(stagger * 0.55, stagger * 0.55 + 0.45, flyF);
          b.velocity.z += 0.05 * local;                         // rush at the camera
          b.velocity.x += b.position.x * 0.006 * local;         // splay outward
          b.velocity.y += b.position.y * 0.006 * local;
        }

        // Cursor repulsion (interactive in every mode). A momentum boost makes a
        // fast swipe throw the spheres hard — very tactile and immersive.
        if (mousePosRef.current && isMouseInteracting) {
          diffVec.subVectors(b.position, mouseWorld3D);
          const rawDist = diffVec.length();
          const down = mousePosRef.current.isDown;
          const activeRepelRadius = down ? params.mouseRepelRadius * 1.4 : params.mouseRepelRadius;
          const activeRepelForce = down ? params.mouseRepelForce * 1.7 : params.mouseRepelForce;
          if (rawDist < activeRepelRadius && rawDist > 0.0001) {
            const ratio = rawDist / activeRepelRadius;
            const smoothFactor = 1.0 - (ratio * ratio * (3.0 - 2.0 * ratio));
            const speedBoost = 1 + mouseSpeed * 3.2; // up to ~10× on a quick flick
            const push = smoothFactor * activeRepelForce * speedBoost;
            diffVec.normalize();
            diffVec.z *= 0.12;
            diffVec.normalize();
            b.velocity.addScaledVector(diffVec, push);
          }
        }

        b.velocity.multiplyScalar(damping);
        b.position.addScaledVector(b.velocity, 1);

        // Live scroll-driven colour morph.
        const c = b.isGlass ? curPal.glass : curPal[b.role];
        b.material.color.copy(c);
        if (!isBlack) b.material.emissive.copy(c);

        // Fade out as the ball rushes into the lens (section 4).
        b.material.opacity = flyF > 0.001
          ? 1 - smoothstep(camZ - 2.6, camZ - 0.3, b.position.z)
          : 1;

        // Shrink toward the viewport-solved scale so the face reads solid on any
        // screen (landscape needs little shrink; portrait needs more).
        const targetVis = b.radius * (1 - (1 - shapeScale) * shapeF);
        b.visualScale += (targetVis - b.visualScale) * 0.12;
        b.sphere.scale.setScalar(b.visualScale);
      }

      // 2. PAIRWISE COLLISIONS — nearly disabled in shape mode so every ball
      // snaps onto its exact silhouette target (overlap reads as a smooth surface).
      const collideScale = 0.28 * (1 - 0.93 * shapeF) * (1 - flyF);
      const subSteps = 4;
      for (let step = 0; step < subSteps; step++) {
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            const b1 = balls[i];
            const b2 = balls[j];
            collideDiff.subVectors(b2.position, b1.position);
            const dist = collideDiff.length();
            const minDist = b1.visualScale + b2.visualScale;
            if (dist < minDist && dist > 0.001) {
              const overlap = minDist - dist;
              collideDiff.multiplyScalar(1 / dist); // normalize
              const totalMass = b1.mass + b2.mass;
              const ratio1 = b2.mass / totalMass;
              const ratio2 = b1.mass / totalMass;
              b1.position.addScaledVector(collideDiff, -overlap * ratio1 * collideScale);
              b2.position.addScaledVector(collideDiff, overlap * ratio2 * collideScale);

              relVel.subVectors(b2.velocity, b1.velocity);
              const velAlongNormal = relVel.dot(collideDiff);
              if (velAlongNormal < -0.0001) {
                const impulse = -(1 + params.bounciness) * velAlongNormal / (1 / b1.mass + 1 / b2.mass);
                b1.velocity.addScaledVector(collideDiff, -impulse / b1.mass);
                b2.velocity.addScaledVector(collideDiff, impulse / b2.mass);
              }
            }
          }
        }
      }

      // 3. VIEWPORT WALLS + BOUNCY FLOOR
      const borderPad = 0.2;
      const xBound = viewportWidth / 2 - borderPad;
      const topY = viewportHeight / 2 - 0.05;
      const floorY = -viewportHeight / 2 + 0.05;
      const zBound = 2.0;
      const restitution = 0.30 + 0.35 * dropF; // bouncy while falling, soft otherwise

      const contain = flyF < 0.5;   // walls release once the field flies away
      const zContain = flyF < 0.02; // z opens first so balls can rush the camera

      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        const r = b.visualScale; // effective radius (shrinks in shape mode)

        if (contain) {
          // X walls
          if (b.position.x < -xBound - r) {
            b.position.x = -xBound - r;
            b.velocity.x *= params.rebound;
          } else if (b.position.x > xBound + r) {
            b.position.x = xBound + r;
            b.velocity.x *= params.rebound;
          }

          // Floor (acts as the "second-section floor" the bubbles jump on)
          if (b.position.y - r < floorY) {
            b.position.y = floorY + r;
            if (b.velocity.y < 0) b.velocity.y = -b.velocity.y * restitution;
            if (dropF > 0.3) { b.velocity.x *= 0.86; b.velocity.z *= 0.86; }
          }
          // Ceiling
          if (b.position.y + r > topY) {
            b.position.y = topY - r;
            if (b.velocity.y > 0) b.velocity.y *= params.rebound;
          }
        }

        // Z depth
        if (zContain) {
          if (b.position.z < -zBound) { b.position.z = -zBound; b.velocity.z *= params.rebound; }
          else if (b.position.z > zBound) { b.position.z = zBound; b.velocity.z *= params.rebound; }
        }

        // Rolling/spin from movement delta.
        deltaPos.copy(b.position).sub(b.meshGroup.position);
        if (deltaPos.lengthSq() > 0.000001) {
          rotAxis.set(deltaPos.y, -deltaPos.x, 0).normalize();
          const rotAngle = (deltaPos.length() / b.radius) * 0.95;
          b.meshGroup.rotateOnWorldAxis(rotAxis, rotAngle);
        }
        b.meshGroup.position.copy(b.position);
      }

      renderer.render(scene, camera);

      if (!reportedReady) {
        reportedReady = true;
        onReady();
      }
    };

    simulateAndRender();

    // --- RESIZE ---
    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      updateFrustumBounds();
      assignHeartTargets();
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // --- CLEANUP ---
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      balls.forEach((b) => {
        b.meshGroup.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.geometry.dispose();
            if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
            else node.material.dispose();
          }
        });
      });
      sphereGeometry.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 w-full h-full z-0 pointer-events-none select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
