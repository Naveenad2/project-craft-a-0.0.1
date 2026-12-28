import * as THREE from "three";
import { clamp, damp, lerp, mulberry32, smooth } from "../core/math";
import { createElectrode, createFlakes, createInjection, createMuscle, createScan, INJECTIONS, type Act, type ActPart } from "./acts";
import { CREASE, FRONT, junction, vnoise } from "./anatomy";
import { createDeviceMaterials, diodeHandpiece, disposeGroup, needleCartridge, syringe, vortexTip } from "./devices";
import { COMMON_GLSL, patch, SEAT_GLSL, SURFACE_GLSL, surfaceLift, TIPS, type SharedUniforms } from "./shared";

export interface EffectFrame {
  progress: number;
  time: number;
  delta: number;
  beamDepth: number;
  beamColor: THREE.Color;
  still: boolean;
  hair: { uShed: { value: number }; uHeat: { value: number }; uTrim: { value: number } };
  setHairShadow(on: boolean): void;
}

/** 0 outside, 1 inside, eased at both ends. */
const window_ = (p: number, a: number, b: number, c: number, d: number) => smooth(a, b, p) * (1 - smooth(c, d, p));

const VORTEX = new THREE.Vector3(-0.28, 0, 0.72);
const NEEDLE_X = -0.24;
const NEEDLE_DEPTH = -1.56;
const BEAM_X = -0.98;
const GEL = new THREE.Vector3(CREASE.x - 0.02, -1.62, FRONT - 0.02);
const ENTRY = new THREE.Vector3(2.32, 0, FRONT + 0.05);

/** Droplets and loosened flakes drawn in, spun and lifted by the vortex. */
function createVortex(shared: SharedUniforms, count: number) {
  const base = new THREE.IcosahedronGeometry(1, 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", base.attributes.position);
  geometry.setAttribute("normal", base.attributes.normal);
  geometry.instanceCount = count;
  const random = mulberry32(5);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seeds.set([random(), random(), random(), random()], i * 4);
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  const uniforms = { uAmount: { value: 0 }, uCentre: { value: VORTEX.clone() }, uSkin: { value: new THREE.Color(0.5, 0.25, 0.14) } };
  const material = new THREE.MeshPhysicalMaterial({ color: "#d9f0f6", roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.8 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    patch(shader, "vertexShader", "common", `@\nattribute vec4 aSeed; uniform float uTime, uAmount; uniform vec3 uCentre; varying float vKind; varying float vLife; ${COMMON_GLSL}\n${SURFACE_GLSL}`);
    patch(
      shader,
      "vertexShader",
      "beginnormal_vertex",
      `
      float t = fract(aSeed.x + uTime * mix(.10, .19, aSeed.y));
      float sweep = smoothstep(0., .56, t), rise = smoothstep(.50, 1., t);
      float r = mix(mix(.74, 1.7, aSeed.z), .46, sweep); r = mix(r, mix(.06, .24, aSeed.w), rise);
      float a = aSeed.y * 6.2831 + sweep * sweep * 5.6 + rise * 11.;
      vec2 at = uCentre.xz + vec2(cos(a), sin(a)) * r;
      float ground = surfaceLift(at) + .012;
      float y = ground + .02 * aSeed.w * sweep + rise * rise * 1.7;
      vKind = step(.70, aSeed.w);
      vLife = smoothstep(0., .1, t) * (1. - smoothstep(.86, 1., t));
      float size = mix(.010, .034, aSeed.w * aSeed.w) * vLife * uAmount;
      vec3 shape = mix(vec3(1., mix(.62, 1., rise), 1.), vec3(1.5, .16, 1.), vKind);
      // Fluid stretches along its direction of travel.
      float stretch = 1. + (sweep * .9 + rise * 1.3) * (1. - vKind);
      vec3 along = normalize(vec3(-sin(a), rise * .9, cos(a))), side = normalize(cross(along, vec3(0.,1.,0.)) + 1e-4), up = cross(side, along);
      vec3 local = position * shape * size;
      vec3 drop = vec3(at.x, y, at.y) + along * local.x * stretch + up * local.y + side * local.z;
      vec3 dn = normalize(normal / shape); vec3 objectNormal = normalize(along * dn.x / stretch + up * dn.y + side * dn.z);`,
    );
    patch(shader, "vertexShader", "begin_vertex", `vec3 transformed = drop;`);
    patch(shader, "fragmentShader", "common", `@\nvarying float vKind; varying float vLife; uniform vec3 uSkin;`);
    patch(shader, "fragmentShader", "color_fragment", `@\nif (vLife < .02) discard; diffuseColor.rgb = mix(mix(uSkin, vec3(.62,.80,.86), .62), vec3(.62,.42,.28), vKind);`);
    patch(shader, "fragmentShader", "roughnessmap_fragment", `@\nroughnessFactor = mix(roughnessFactor, .7, vKind);`);
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `float df = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.);
      vec3 water = mix(vec3(.66,.50,.41), vec3(.86,.96,1.), clamp(.25 + df + .4 * max(0., -normalize(normal).y), 0., 1.));
      outgoingLight = mix(water + totalSpecular * .9, outgoingLight + diffuseColor.rgb * .35, vKind);\n@`,
    );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return {
    mesh,
    uniforms,
    dispose() {
      base.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Beads of serum resting on the surface. */
function createBeads(shared: SharedUniforms, count: number) {
  const cap = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const random = mulberry32(23);
  const mesh = new THREE.InstancedMesh(cap, undefined, count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const near = random() < 0.65;
    const a = random() * Math.PI * 2;
    const r = near ? 0.8 + random() * 0.9 : 0;
    const x = near ? VORTEX.x + Math.cos(a) * r : -2.5 + random() * 5;
    const z = near ? VORTEX.z + Math.sin(a) * r : -1.6 + random() * 3.2;
    const s = 0.018 + Math.pow(random(), 3) * 0.075;
    m.makeScale(s * (0.9 + random() * 0.3), s * 0.62, s);
    m.setPosition(clamp(x, -2.55, 2.55), 0, clamp(z, -1.65, 1.66));
    mesh.setMatrixAt(i, m);
  }
  const uniforms = { uAmount: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, envMapIntensity: 1.9 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    patch(shader, "vertexShader", "common", `@\nuniform float uAmount; varying vec3 vBead; ${COMMON_GLSL}\n${SURFACE_GLSL}`);
    patch(shader, "vertexShader", "begin_vertex", `vec3 transformed = position * clamp(uAmount * 1.6 - fract(instanceMatrix[3].x * 5.3) * .6, 0., 1.); vBead = position;`);
    patch(
      shader,
      "vertexShader",
      "project_vertex",
      `vec4 beadWorld = instanceMatrix * vec4(transformed, 1.); beadWorld.y += surfaceLift(instanceMatrix[3].xz);
      vec4 mvPosition = modelViewMatrix * beadWorld; gl_Position = projectionMatrix * mvPosition;`,
    );
    patch(shader, "fragmentShader", "common", `@\nvarying vec3 vBead; uniform vec3 uKeyView;`);
    patch(shader, "fragmentShader", "color_fragment", `@\ndiffuseColor.rgb = vec3(.33,.165,.095);`);
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      vec3 bn = normalize(vBead), bk = normalize(vec3(-.6,.7,.45));
      // A bead is a lens: dark towards the light, bright on the far side.
      float lens = smoothstep(-.35, .95, dot(normalize(vec3(bn.x, 0., bn.z) + 1e-4), normalize(vec3(-bk.x, 0., -bk.z)))) * (1. - bn.y * .8);
      outgoingLight = outgoingLight * mix(.62, 1.0, bn.y) + vec3(.95,.62,.40) * lens * .55;
      diffuseColor.a = smoothstep(0., .22, bn.y) * .55 + .40;
      @`,
    );
  };
  mesh.material = material;
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      cap.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

/** Pigment held in the basal layer. A pulse breaks each granule into dust. */
function createPigment(shared: SharedUniforms, clusters: number) {
  const base = new THREE.IcosahedronGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", base.attributes.position);
  geometry.setAttribute("normal", base.attributes.normal);
  const random = mulberry32(77);
  const origin: number[] = [];
  const seed: number[] = [];
  for (let i = 0; i < clusters; i++) {
    const x = -1.62 + (i / clusters) * 2.75 + (random() - 0.5) * 0.05;
    const lift = Math.pow(random(), 2.6) * 0.15;
    const y = junction(x, FRONT) + 0.035 + lift;
    const dense = vnoise(x * 2.7, 4, 9) > 0.42 ? 1 : 0.45;
    const grains = 6;
    const size = lerp(0.0042, 0.0095, random()) * (0.6 + 0.6 * dense);
    for (let g = 0; g < grains; g++) {
      origin.push(x, y, FRONT + 0.006, size);
      seed.push(random(), random(), random(), (x + 1.62) / 2.75);
    }
  }
  geometry.setAttribute("aOrigin", new THREE.InstancedBufferAttribute(new Float32Array(origin), 4));
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(seed), 4));
  geometry.instanceCount = origin.length / 4;
  const uniforms = { uBreak: { value: 0 }, uShow: { value: 1 }, uFlash: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ color: "#4a2113", roughness: 0.55, clearcoat: 0.25 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    patch(shader, "vertexShader", "common", `@\nattribute vec4 aOrigin, aSeed; uniform float uBreak, uShow, uTime; varying float vS; ${COMMON_GLSL}\n${SURFACE_GLSL}\n${SEAT_GLSL}`);
    patch(
      shader,
      "vertexShader",
      "begin_vertex",
      `
      float s = clamp(uBreak * 1.7 - aSeed.w * .7, 0., 1.); vS = s;
      vec3 away = normalize(aSeed.xyz - .5) * vec3(1., .8, .35);
      float reach = pow(s, .6) * mix(.05, .24, aSeed.y);
      vec3 centre = aOrigin.xyz + away * (aOrigin.w * .75 + reach) + vec3(sin(uTime * .9 + aSeed.x * 20.), cos(uTime * .8 + aSeed.y * 20.), 0.) * .012 * s;
      centre.y -= s * s * .16;
      centre.z = max(centre.z, aOrigin.z) + seat(aOrigin.xyz, 3.) + .012 * s;
      centre.y += surfaceLift(aOrigin.xz) * smoothstep(-1.9, 0., centre.y);
      float size = aOrigin.w * mix(1., .20, smoothstep(0., .5, s)) * (1. - smoothstep(.72, 1., s)) * uShow;
      vec3 transformed = centre + position * size;`,
    );
    patch(shader, "fragmentShader", "common", `@\nvarying float vS; uniform float uFlash;`);
    patch(shader, "fragmentShader", "opaque_fragment", `outgoingLight += vec3(1.,.55,.25) * uFlash * (1. - vS) * .8;\n@`);
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      base.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Light made visible in the air above the skin. */
function createShaft(radius: number, height: number) {
  const geometry = new THREE.CylinderGeometry(radius * 1.12, radius, height, 48, 1, true);
  geometry.translate(0, height / 2, 0);
  const uniforms = { uColor: { value: new THREE.Color("#bff1f4") }, uLevel: { value: 0 }, uHeight: { value: height } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uLevel, uHeight; varying vec3 vN; varying vec3 vV; varying float vY; void main(){ float body = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float fade = smoothstep(uHeight, uHeight * .1, vY); gl_FragColor = vec4(uColor * body * fade * uLevel, body * fade * uLevel); }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Clear gel: bends the real tissue texture behind it instead of blending over it. */
function createLens(shared: SharedUniforms, tint = "#cdfaff") {
  const uniforms = { uTint: { value: new THREE.Color(tint) } };
  const material = new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, uniforms);
    patch(shader, "vertexShader", "common", `@\nvarying vec3 vWorld; varying vec3 vObjN;`);
    patch(shader, "vertexShader", "begin_vertex", `@\nvWorld = (modelMatrix * vec4(position, 1.)).xyz; vObjN = normal;`);
    patch(shader, "fragmentShader", "common", `@\nvarying vec3 vWorld; varying vec3 vObjN; uniform float uKeyLevel; uniform vec3 uTint; ${COMMON_GLSL}\n${SEAT_GLSL}`);
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      vec3 on = normalize(vObjN);
      float bend = pow(1. - clamp(on.z, 0., 1.), 1.4);
      vec2 at = vWorld.xy - on.xy * (.05 + .34 * bend);
      vec3 behind = texture2D(uFront, faceUv(vec3(at, 0.)), 1.).rgb;
      float caustic = pow(clamp(dot(on, normalize(vec3(.5,-.72,.42))), 0., 1.), 2.);
      vec3 clear_ = behind * uTint * (.72 + caustic * .85) + uTint * .085 + uTint * vec3(.36,.46,.50) * bend * .55;
      outgoingLight += clear_ * uKeyLevel;
      @`,
    );
  };
  return material;
}

function createBolus(material: THREE.Material, compact: boolean) {
  const geometry = new THREE.IcosahedronGeometry(1, compact ? 10 : 20);
  const p = geometry.attributes.position;
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const n = vnoise(d.x * 1.5 + 4, d.y * 1.5 + 2, d.z * 1.5 + 6) - 0.5;
    const fine = vnoise(d.x * 4 + 4, d.y * 4 + 2, d.z * 4 + 6) - 0.5;
    const s = 1 + n * 0.42 + fine * 0.07;
    p.setXYZ(i, d.x * s * 1.5, d.y * s, d.z * s * 0.8);
  }
  geometry.computeVertexNormals();
  // The icosphere is unindexed: take smooth normals from the radial direction, bent by the lobes.
  const normals = geometry.attributes.normal;
  const n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i);
    n.set(d.x / 2.25, d.y, d.z / 0.64).normalize();
    normals.setXYZ(i, n.x, n.y, n.z);
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(GEL);
  mesh.renderOrder = 2;
  return mesh;
}

export function createEffects(shared: SharedUniforms, compact: boolean, act: Act) {
  const group = new THREE.Group();
  const materials = createDeviceMaterials();
  const all = act === "descent";
  /** 1 when this part belongs to the act being shown. */
  const plays = (...acts: Act[]) => (all || acts.includes(act) ? 1 : 0);

  const injection = INJECTIONS[act];
  const tinted = injection ? createLens(shared, injection.tint) : null;
  let extra: ActPart | null = null;
  if (injection && tinted) extra = createInjection(injection, materials, tinted, act === "botox" ? createMuscle(compact) : null);
  else if (act === "peel") extra = createFlakes(shared, compact ? 240 : 560);
  else if (act === "electro") extra = createElectrode(materials);
  else if (act === "assess") extra = createScan();
  if (extra) group.add(extra.group);

  const vortex = createVortex(shared, compact ? 320 : 760);
  const beads = createBeads(shared, compact ? 70 : 150);
  const pigment = createPigment(shared, compact ? 260 : 620);
  const toning = createShaft(0.3, 3.4);
  const tip = vortexTip(materials);
  const cartridge = needleCartridge(materials, compact);
  const diode = diodeHandpiece(materials);
  const filler = syringe(materials);
  const lens = createLens(shared);
  const bolus = createBolus(lens, compact);
  group.add(vortex.mesh, beads.mesh, pigment.mesh, toning.mesh, tip, cartridge.group, diode, filler.group, bolus);

  const axis = ENTRY.clone().sub(new THREE.Vector3(GEL.x + 0.1, GEL.y + 0.08, FRONT + 0.05)).normalize();
  filler.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
  const tipGoal = new THREE.Vector3(GEL.x + 0.12, GEL.y + 0.1, FRONT + 0.07);

  let beat = 0;
  return {
    group,
    update(frame: EffectFrame) {
      const { progress: p, time, delta, still } = frame;

      // --- 1. surface: hydradermabrasion
      const surface = window_(p, 0.1, 0.16, 0.25, 0.29) * plays("vortex");
      const wet = act === "peel" ? 0.55 : smooth(0.13, 0.22, p) * (1 - 0.35 * smooth(0.3, 0.5, p)) * plays("vortex", "pulse", "needles", "laser", "filler");
      shared.uWet.value = wet;
      vortex.mesh.visible = surface > 0.002;
      vortex.uniforms.uAmount.value = surface;
      beads.uniforms.uAmount.value = window_(p, 0.12, 0.2, 0.36, 0.46) * plays("vortex");
      beads.mesh.visible = beads.uniforms.uAmount.value > 0.002;
      tip.visible = surface > 0.002;
      const drift = still ? 0 : 1;
      const tx = VORTEX.x + Math.sin(time * 0.5) * 0.06 * drift;
      const tz = VORTEX.z + Math.cos(time * 0.43) * 0.05 * drift;
      vortex.uniforms.uCentre.value.set(tx, 0, tz);
      tip.position.set(tx, surfaceLift(tx, tz, 0, vnoise) + 0.03 + (1 - surface) * 2.6, tz);
      tip.rotation.y = still ? 0 : time * 0.9;

      // --- 2. epidermis: laser toning pulses
      const tone = window_(p, 0.29, 0.34, 0.44, 0.48) * plays("pulse");
      const period = 1.5;
      const phase = still ? 0.06 : (time % period) / period;
      if (!still && phase < delta / period) beat = (beat + 1) % 5;
      const flash = tone * Math.exp(-Math.pow((phase - 0.05) / 0.055, 2)) + (still ? tone * 0.35 : 0);
      const px = -1.3 + beat * 0.52;
      shared.uPulse.value.set(px, flash * 0.62);
      shared.uTone.value = smooth(0.33, 0.45, p);
      pigment.uniforms.uBreak.value = smooth(0.335, 0.455, p);
      pigment.uniforms.uShow.value = smooth(0.2, 0.28, p);
      pigment.uniforms.uFlash.value = flash;
      pigment.mesh.visible = p > 0.2 && p < 0.52 && plays("pulse") === 1;
      toning.mesh.position.set(px, 0, FRONT - 0.25);
      toning.uniforms.uLevel.value = flash * 0.5;
      toning.mesh.visible = flash > 0.004;

      // --- 3. dermis: microneedling radio-frequency
      const near = window_(p, 0.455, 0.495, 0.635, 0.67) * plays("needles");
      const inserted = window_(p, 0.49, 0.535, 0.605, 0.64) * plays("needles");
      cartridge.group.visible = near > 0.002;
      const tipY = lerp(lerp(3.4, 0.28, near), NEEDLE_DEPTH, inserted);
      cartridge.group.position.set(NEEDLE_X, tipY, FRONT + 0.085);
      for (let i = 0; i < TIPS; i++)
        shared.uTips.value[i].set(NEEDLE_X + (i - (TIPS - 1) / 2) * cartridge.pitch, tipY + 0.16, FRONT + 0.05);
      const throb = still ? 0.7 : 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(time * 3.1), 2);
      shared.uRf.value = smooth(0.85, 1, inserted) * throb * 0.85;

      // --- 4. follicle: diode laser
      const contact = window_(p, 0.655, 0.695, 0.775, 0.815) * plays("laser");
      diode.visible = contact > 0.002;
      diode.position.set(BEAM_X + 0.02, 0.02 + (1 - contact) * 3.6, FRONT - 0.5);
      const firing = window_(p, 0.69, 0.71, 0.765, 0.785) * plays("laser");
      const shot = still ? 0.75 : 0.5 + 0.5 * Math.pow(0.5 + 0.5 * Math.cos(time * 2.4), 1.5);
      shared.uBeam.value.set(BEAM_X, firing * shot, frame.beamDepth, 0.4);
      shared.uBeamColor.value.copy(frame.beamColor);
      // Hair is trimmed before laser and stays trimmed below it.
      const trimmed = smooth(0.635, 0.665, p) * plays("laser", "filler", "botox");
      frame.hair.uTrim.value = trimmed;
      frame.setHairShadow(trimmed < 0.5);
      frame.hair.uHeat.value = damp(frame.hair.uHeat.value, firing * shot, 9, delta);
      frame.hair.uShed.value = smooth(0.745, 0.815, p) * plays("laser", "filler", "botox");

      // --- 5. deep: gel placed under the crease
      const enter = window_(p, 0.825, 0.865, 0.94, 0.975) * plays("filler");
      const fill = smooth(0.862, 0.93, p) * plays("filler");
      filler.group.visible = enter > 0.002;
      filler.group.position.copy(tipGoal).addScaledVector(axis, (1 - enter) * 4.6);
      filler.plunger.position.y = -fill * 1.4;
      shared.uFill.value = fill;
      const radius = 0.35 * Math.pow(fill, 1 / 3);
      bolus.visible = fill > 0.001;
      bolus.scale.setScalar(Math.max(0.001, radius));
      shared.uGel.value.set(GEL.x, GEL.y, FRONT, fill > 0.001 ? radius : 0);

      if (extra) {
        extra.update(time, still);
        if (extra.lift !== undefined) shared.uFill.value = extra.lift;
      }
    },
    dispose() {
      extra?.dispose();
      tinted?.dispose();
      [vortex, beads, pigment, toning].forEach((part) => part.dispose());
      [tip, cartridge.group, diode, filler.group, bolus].forEach(disposeGroup);
      materials.dispose();
      lens.dispose();
    },
  };
}
