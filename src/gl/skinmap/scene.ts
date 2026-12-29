import * as THREE from "three";
import type { StageScene } from "../core/engine";
import { createLean } from "../core/lean";
import { damp, smooth } from "../core/math";
import { createRenderer, NOISE_GLSL, studioEnvironment, warmUp } from "../core/studio";
import type { Surface } from "../scenes";
import { createHair, scalpMask, type Hair } from "./hair";
import { loadHead } from "./head";
import { LANDMARKS } from "./landmarks";

export interface ZoneView {
  id: string;
  /** Point on the head, in model space. */
  anchor: readonly [number, number, number];
  radius: number;
  /** Camera framing when the zone is selected. */
  yaw: number;
  pitch: number;
  distance: number;
}

export interface ProjectedZone {
  id: string;
  x: number;
  y: number;
  /** 0 when the zone faces away from the camera, 1 when it faces it. */
  facing: number;
}

export interface SkinMapController {
  setZone(id: string | null): void;
  setPointer(x: number, y: number): void;
  drag(dx: number, dy: number): void;
}

export interface SkinMapOptions {
  zones: readonly ZoneView[];
  reducedMotion: boolean;
  compact: boolean;
}

const FEATURE_LINES: readonly (readonly number[])[] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
  [17, 18, 19, 20, 21],
  [22, 23, 24, 25, 26],
  [27, 28, 29, 30],
  [31, 32, 33, 34, 35],
  [36, 37, 38, 39, 40, 41, 36],
  [42, 43, 44, 45, 46, 47, 42],
  [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 48],
  [0, 36], [39, 27], [27, 42], [45, 16], [21, 27], [27, 22], [31, 48], [35, 54], [33, 51], [57, 8],
  [17, 36], [26, 45], [2, 31], [14, 35], [4, 48], [12, 54],
];

export async function createSkinMap(
  canvas: Surface,
  signal: AbortSignal,
  options: SkinMapOptions,
  onProject: (zones: readonly ProjectedZone[]) => void,
): Promise<StageScene & SkinMapController> {
  const geometry = await loadHead("/models/head.bin", signal);
  const positions = geometry.attributes.position;
  const scalp = new Uint8Array(positions.count);
  for (let i = 0; i < positions.count; i++)
    scalp[i] = Math.round(scalpMask(positions.getX(i), positions.getY(i), positions.getZ(i)) * 255);
  geometry.setAttribute("aScalp", new THREE.BufferAttribute(scalp, 1, true));

  const renderer = createRenderer(canvas);
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  const environment = studioEnvironment(
    renderer,
    [
      { position: [-3.4, 2.6, 3.2], size: [2.6, 3.4], color: "#ffdcb8", intensity: 3.6 },
      { position: [4.6, 1.2, -1.2], size: [1.5, 6], color: "#3f9fd0", intensity: 9 },
      { position: [-4.8, 0.4, -2.2], size: [1.4, 5], color: "#4fb3a8", intensity: 7 },
      { position: [0, 5.5, 0.5], size: [4, 2.4], color: "#dbe8f5", intensity: 2.2 },
    ],
    "#0a2c4a",
    0.42,
  );
  scene.environment = environment.texture;

  const key = new THREE.DirectionalLight("#ffd2a3", 2.9);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(options.compact ? 1024 : 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -1.3;
  key.shadow.camera.right = key.shadow.camera.top = 1.3;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 9;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  scene.add(key, key.target);

  const uniforms = {
    uTime: { value: 0 },
    uScan: { value: 1.2 },
    uScanAmount: { value: options.reducedMotion ? 0.35 : 1 },
    uZone: { value: new THREE.Vector3(0, 0.3, 0.6) },
    uZoneRadius: { value: 0.2 },
    uZoneMix: { value: 0 },
    uKeyView: { value: new THREE.Vector3(0, 0, 1) },
    uProjector: { value: new THREE.Vector3(-0.9, 0.95, 2.6) },
    uLine: { value: new THREE.Color("#bfeaf0") },
    uGlow: { value: new THREE.Color("#F4CD90") },
    uGrow: { value: 0 },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: "#dccfc6",
    roughness: 0.5,
    clearcoat: 0.32,
    clearcoatRoughness: 0.34,
    transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec2 aBake; attribute float aScalp; varying float vScalp; varying vec2 vBake; varying vec3 vObj; varying vec3 vObjN;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvBake = aBake; vScalp = aScalp; vObj = position; vObjN = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vBake; varying float vScalp; varying vec3 vObj; varying vec3 vObjN;
        uniform float uGrow, uTime, uScan, uScanAmount, uZoneRadius, uZoneMix;
        uniform vec3 uZone, uKeyView, uProjector, uLine, uGlow;
        ${NOISE_GLSL}
        vec3 bump(vec3 n, float h, vec3 p){
          vec3 dx = dFdx(p), dy = dFdy(p); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float d = dot(dx, r1);
          return normalize(abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2));
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float ao = pow(vBake.x, 1.25);
        float lips = exp(-dot((vObj - vec3(0., -.063, .55)) * vec3(4.6, 11., 6.), (vObj - vec3(0., -.063, .55)) * vec3(4.6, 11., 6.)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70,.50,.45), lips * .30);
        diffuseColor.rgb *= mix(vec3(.50,.30,.27), vec3(1.), ao);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045,.03,.026), vScalp * smoothstep(.12, .9, uGrow) * .93);
        diffuseColor.a *= smoothstep(-.90, -.42, vObj.y - abs(vObj.x) * .28);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float grain = vnoise(vObj * 150.) * .55 + vnoise(vObj * 310.) * .45;
        normal = bump(normal, grain * .00072, -vViewPosition);`,
      )
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\nreflectedLight.indirectSpecular *= ao; reflectedLight.indirectDiffuse *= ao;`)
      .replace(
        "#include <opaque_fragment>",
        `
        vec3 Nn = normalize(normal), Vv = normalize(vViewPosition);
        float thin = 1. - vBake.y;
        float ndl = dot(Nn, uKeyView);
        // Light that entered the surface and left it near the terminator.
        float band = smoothstep(-.55, .12, ndl) * (1. - smoothstep(.08, .75, ndl));
        outgoingLight += vec3(.62,.20,.11) * band * .16 * ao;
        // Thin features (ears, nostrils) let light through.
        float through = pow(clamp(dot(Vv, -uKeyView) * .5 + .5, 0., 1.), 2.) * smoothstep(.35, .95, thin);
        outgoingLight += vec3(.95,.34,.16) * through * .34;

        // Structured light: fringes from a fixed projector bend over the relief.
        vec3 toP = uProjector - vObj;
        float elevation = atan(vObj.y - uProjector.y, length(toP.xz));
        float lit = smoothstep(.02, .42, dot(normalize(vObjN), normalize(toP)));
        float zoneD = length(vObj - uZone) / uZoneRadius;
        float zone = exp(-zoneD * zoneD * 1.15) * uZoneMix;
        float sweep = exp(-pow((vObj.y - uScan) / .16, 2.)) * step(vObj.y, uScan + .012);
        float edge = exp(-pow((vObj.y - uScan) / .0045, 2.));
        float f = elevation * 330.;
        float fw = max(fwidth(f), 1e-4);
        float line = 1. - smoothstep(.0, 1.25, (abs(fract(f) - .5) - .04) / fw);
        line *= 1. - smoothstep(.45, .9, fw);
        float show = max(sweep * uScanAmount * (1. - uZoneMix * .75), zone);
        outgoingLight += uLine * line * show * lit * .62;
        outgoingLight += uLine * edge * lit * uScanAmount * (1. - uZoneMix) * 1.15;
        outgoingLight = mix(outgoingLight, outgoingLight * (vec3(1.) + uGlow * .55) + uGlow * .055, zone * .9);
        #include <opaque_fragment>`,
      );
  };

  const group = new THREE.Group();
  scene.add(group);
  const head = new THREE.Mesh(geometry, material);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // Dark interior, so the closed eyelids and lips read as creases rather than gaps.
  const interiorMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying float vY; void main(){ if (vY < -.3) discard; gl_FragColor = vec4(.045,.018,.016,1.); }`,
  });
  group.add(new THREE.Mesh(geometry, interiorMaterial));

  // Landmark mesh, drawn just above the surface.
  const lift = 1.012;
  const points = LANDMARKS.map(([x, y, z]) => new THREE.Vector3(x * lift, (y - 0.2) * lift + 0.2, z * lift + 0.004));
  const segments: number[] = [];
  for (const path of FEATURE_LINES)
    for (let i = 1; i < path.length; i++) segments.push(...points[path[i - 1]].toArray(), ...points[path[i]].toArray());
  const marks = new THREE.Group();
  const lineGeometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(segments, 3));
  const pointGeometry = new THREE.BufferGeometry().setFromPoints(points);
  const markUniforms = { uScan: uniforms.uScan, uZone: uniforms.uZone, uZoneMix: uniforms.uZoneMix, uSize: { value: 5 }, uFade: { value: 1 } };
  const markVertex = /* glsl */ `
    uniform float uScan, uZoneMix, uSize, uFade; uniform vec3 uZone; varying float vA;
    void main(){
      float near = exp(-pow((position.y - uScan) / .3, 2.));
      float zone = exp(-pow(length(position - uZone) / .24, 2.));
      vA = mix(.16 + near * .85, .10 + zone * .9, uZoneMix) * uFade;
      vec4 mv = modelViewMatrix * vec4(position, 1.);
      gl_Position = projectionMatrix * mv; gl_PointSize = uSize * (4.6 / -mv.z);
    }`;
  const lineMaterial = new THREE.ShaderMaterial({
    uniforms: markUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: markVertex,
    fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(.80,.95,1., vA * .34); }`,
  });
  const pointMaterial = new THREE.ShaderMaterial({
    uniforms: markUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: markVertex,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .36, d); gl_FragColor = vec4(.94,.99,1., a * vA); }`,
  });
  marks.add(new THREE.LineSegments(lineGeometry, lineMaterial), new THREE.Points(pointGeometry, pointMaterial));
  group.add(marks);

  const hair: Hair = createHair(geometry, options.compact ? 12000 : 34000);
  hair.mesh.visible = false;
  group.add(hair.mesh);

  const zones = new Map(options.zones.map((zone) => [zone.id, zone]));
  const rest = { yaw: -0.42, pitch: 0.03, distance: 4.75 };
  const orbit = { ...rest };
  const goal = { ...rest };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const spin = { yaw: 0, pitch: 0, vy: 0 };
  const { tilt, lean, move: follow } = createLean();
  let active: ZoneView | null = null;
  let grow = 0;
  let aspect = 1;
  let viewWidth = 1;
  let viewHeight = 1;
  let scanClock = 0;
  const target = new THREE.Vector3(0, 0.2, 0);
  const goalTarget = target.clone();
  const zoneGoal = uniforms.uZone.value.clone();
  const keyWorld = new THREE.Vector3();
  const scratch = new THREE.Vector3();
  const centre = new THREE.Vector3(0, 0.25, -0.05);

  let shown: readonly ProjectedZone[] = [];
  const project = () => {
    const out: ProjectedZone[] = [];
    for (const zone of options.zones) {
      const world = scratch.set(...zone.anchor).applyMatrix4(group.matrixWorld);
      const outward = world.clone().sub(centre.clone().applyMatrix4(group.matrixWorld)).normalize();
      const toCamera = camera.position.clone().sub(world).normalize();
      const facing = smooth(-0.02, 0.32, outward.dot(toCamera));
      world.project(camera);
      out.push({ id: zone.id, x: (world.x * 0.5 + 0.5) * viewWidth, y: (0.5 - world.y * 0.5) * viewHeight, facing });
    }
    // The labels only have to move when the head has.
    if (shown.length && out.every((zone, i) => Math.abs(zone.x - shown[i].x) + Math.abs(zone.y - shown[i].y) < 0.25 && Math.abs(zone.facing - shown[i].facing) < 0.01)) return;
    shown = out;
    onProject(out);
  };

  camera.position.set(-1.9, 0.4, 4.3);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  await warmUp(renderer, scene, camera, signal);

  return {
    setZone(id) {
      active = id ? (zones.get(id) ?? null) : null;
      spin.yaw = 0;
      spin.pitch = 0;
      if (active) {
        goal.yaw = active.yaw;
        goal.pitch = active.pitch;
        goal.distance = active.distance;
        zoneGoal.set(...active.anchor);
        uniforms.uZoneRadius.value = active.radius;
        // Look most of the way towards the zone, so it sits near the middle with the face still in view.
        goalTarget.set(active.anchor[0] * 0.7, active.anchor[1] * 0.6 + 0.08, active.anchor[2] * 0.6);
      } else {
        Object.assign(goal, rest);
        goalTarget.set(0, 0.2, 0);
      }
    },
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    lean,
    drag(dx, dy) {
      spin.vy = dx * 0.0052;
      spin.yaw += dx * 0.0052;
      spin.pitch = THREE.MathUtils.clamp(spin.pitch + dy * 0.003, -0.5, 0.5);
    },
    resize(width, height, dpr) {
      viewWidth = width;
      viewHeight = height;
      aspect = width / height;
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      markUniforms.uSize.value = 5.2 * dpr;
    },
    update(time, delta) {
      uniforms.uTime.value = time;
      hair.uniforms.uTime.value = options.reducedMotion ? 0 : time;
      pointer.sx = damp(pointer.sx, pointer.x, 3.2, delta);
      pointer.sy = damp(pointer.sy, pointer.y, 3.2, delta);
      follow(delta);

      const idle = options.reducedMotion || active ? 0 : Math.sin(time * 0.22) * 0.2;
      orbit.yaw = damp(orbit.yaw, goal.yaw + spin.yaw + idle + pointer.sx * 0.12, 3, delta);
      orbit.pitch = damp(orbit.pitch, goal.pitch + spin.pitch - pointer.sy * 0.06, 3, delta);
      const fit = aspect < 0.85 ? 1 + (0.85 - aspect) * 0.75 : 1;
      orbit.distance = damp(orbit.distance, goal.distance * fit, 2.6, delta);
      target.lerp(goalTarget, 1 - Math.exp(-2.8 * delta));

      // Tilted, the head turns with the phone or tablet as if it stood on it.
      const yaw = orbit.yaw - tilt.x * 0.34;
      const pitch = orbit.pitch + tilt.y * 0.2;
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * orbit.distance,
        target.y + Math.sin(pitch) * orbit.distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * orbit.distance,
      );
      camera.lookAt(target);
      camera.updateMatrixWorld();

      // The key light rides with the camera and leans towards the cursor.
      const keyYaw = yaw - 0.95 + pointer.sx * 0.75 - tilt.x * 0.3;
      keyWorld.set(Math.sin(keyYaw) * 3.6, 2.3 + pointer.sy * 1.3 + tilt.y * 0.9, Math.cos(keyYaw) * 3.6);
      key.position.copy(keyWorld);
      uniforms.uKeyView.value.copy(keyWorld).normalize().transformDirection(camera.matrixWorldInverse);
      hair.uniforms.uKey.value.copy(uniforms.uKeyView.value);

      if (!options.reducedMotion) scanClock += delta;
      const cycle = (scanClock % 6.4) / 6.4;
      uniforms.uScan.value = options.reducedMotion ? 0.42 : 1.16 - smooth(0, 0.78, cycle) * 1.95;
      uniforms.uZoneMix.value = damp(uniforms.uZoneMix.value, active ? 1 : 0, 3.4, delta);
      uniforms.uZone.value.lerp(zoneGoal, 1 - Math.exp(-5 * delta));

      const wantsHair = active?.id === "scalp" ? 1 : 0;
      grow = wantsHair ? Math.min(1, grow + delta / 2.4) : Math.max(0, grow - delta / 0.8);
      hair.uniforms.uGrow.value = uniforms.uGrow.value = smooth(0, 1, grow);
      hair.mesh.visible = grow > 0.001;

      renderer.render(scene, camera);
      project();
    },
    dispose() {
      hair.dispose();
      geometry.dispose();
      material.dispose();
      interiorMaterial.dispose();
      lineGeometry.dispose();
      pointGeometry.dispose();
      lineMaterial.dispose();
      pointMaterial.dispose();
      environment.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
