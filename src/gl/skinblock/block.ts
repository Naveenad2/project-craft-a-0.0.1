import * as THREE from "three";
import { BLOCK, FOLLICLES, FRONT } from "./anatomy";
import { bakeFaces, bakeSkin, SKIN_MAP, type BakedFace } from "./bake";
import { BULGE, COMMON_GLSL, patch, SURFACE_GLSL, TIPS, type SharedUniforms } from "./shared";

const HALF = BLOCK.width / 2;
const HEIGHT = -BLOCK.bottom;
const LIP = 0.05;

/** A cut face as a dense grid in block space, so it can be displaced by the baked height. */
function faceGeometry(side: "front" | "left" | "right", columns: number, rows: number) {
  const count = (columns + 1) * (rows + 1);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  let i = 0;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++, i++) {
      const u = c / columns;
      const v = r / rows;
      const y = BLOCK.bottom + v * HEIGHT;
      if (side === "front") {
        position.set([-HALF + u * BLOCK.width, y, FRONT], i * 3);
        normal.set([0, 0, 1], i * 3);
      } else {
        position.set([side === "right" ? HALF : -HALF, y, FRONT - u * BLOCK.depth], i * 3);
        normal.set([side === "right" ? 1 : -1, 0, 0], i * 3);
      }
      uv.set([u, v], i * 2);
    }
  }
  const index: number[] = [];
  const w = columns + 1;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const a = r * w + c;
      const b = a + 1;
      const d = a + w;
      const e = d + 1;
      if (side === "left") index.push(a, d, b, b, d, e);
      else index.push(a, b, d, b, e, d);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

function faceMaterial(face: BakedFace, shared: SharedUniforms, bulge: number, compact: boolean) {
  const material = new THREE.MeshPhysicalMaterial({
    map: face.albedo.texture,
    normalMap: face.normal.texture,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughness: 0.42,
    // The wet film is a second layer of reflections. Small screens do without it.
    ...(compact ? {} : { clearcoat: 0.62, clearcoatRoughness: 0.17, clearcoatNormalMap: face.normal.texture, clearcoatNormalScale: new THREE.Vector2(1.1, 1.1) }),
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uFace: { value: face.albedo.texture }, uBulge: { value: bulge } });
    patch(shader, "vertexShader", "common", `@\nuniform sampler2D uFace; uniform float uBulge; varying vec3 vObj; varying float vH;\n${COMMON_GLSL}\n${SURFACE_GLSL}`);
    patch(
      shader,
      "vertexShader",
      "begin_vertex",
      `@
      float hh = textureLod(uFace, uv, 0.).a;
      float rim = smoothstep(0.,.035,uv.x)*smoothstep(0.,.035,1.-uv.x)*smoothstep(0.,.03,uv.y)*smoothstep(0.,.05,1.-uv.y);
      transformed += normal * (hh - .12) * uBulge * rim;
      transformed.y += surfaceLift(position.xz) * smoothstep(-1.9, 0., position.y);
      vObj = position; vH = hh;`,
    );
    patch(
      shader,
      "fragmentShader",
      "common",
      `@
      varying vec3 vObj; varying float vH;
      uniform vec3 uKeyView, uBeamColor, uTips[${TIPS}]; uniform vec4 uBeam, uGel; uniform vec2 uPulse;
      uniform float uKeyLevel, uRf, uTime, uFill;
      ${COMMON_GLSL}`,
    );
    patch(
      shader,
      "fragmentShader",
      "map_fragment",
      `@
      // Lobules end irregularly instead of on a ruled line.
      if (vObj.y < ${(BLOCK.bottom + 0.32).toFixed(2)}) {
        float hem = ${BLOCK.bottom.toFixed(2)} + .05 + .20 * vnoise(vec3(vObj.xz * 2.1, 4.)) + .05 * vnoise(vec3(vObj.xz * 9., 8.));
        if (vObj.y < hem) discard;
      }
      float gelD = length((vObj - uGel.xyz) * vec3(.62, 1., .8)) / max(uGel.w, .001);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.62,.50,.50), (1. - smoothstep(.85, 1.5, gelD)) * step(.01, uGel.w));`,
    );
    patch(
      shader,
      "fragmentShader",
      "roughnessmap_fragment",
      `@
      float wetness = smoothstep(.0, .5, vH);
      roughnessFactor = ${compact ? "mix(.40, .24, wetness)" : "mix(.52, .30, wetness) + .10 * vnoise(vObj * 14.)"};`,
    );
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      vec3 alb = diffuseColor.rgb; float ndl = dot(normalize(normal), uKeyView);
      float depth = -vObj.y;
      // Skylight that entered through the surface and glows out of the cut.
      outgoingLight += alb * vec3(1.15,.66,.46) * exp(-depth * 2.1) * .50 * uKeyLevel;
      // Tissue is translucent, so shade never falls to neutral grey.
      outgoingLight += alb * vec3(.215,.085,.066) * uKeyLevel;
      // Light scattered past the terminator inside tissue.
      float band = smoothstep(-.5,.18,ndl) * (1. - smoothstep(.1,.85,ndl));
      outgoingLight += alb * vec3(.95,.34,.22) * band * .30 * uKeyLevel;

      // Toning pulse: a short flash that stays within the epidermis.
      float pulse = exp(-pow((vObj.x - uPulse.x) / .34, 2.)) * exp(-pow(max(0., depth - .42) / .16, 2.)) * uPulse.y;
      outgoingLight += (alb * vec3(1.5,1.9,2.1) + vec3(.10,.22,.24)) * pulse;

      // Radio-frequency heat around each needle tip.
      float heat = 0.;
      for (int i = 0; i < ${TIPS}; i++) { vec3 d = (vObj - uTips[i]) * vec3(1.,.82,1.); heat += exp(-dot(d,d) * 26.); }
      outgoingLight += (alb * vec3(3.4,1.35,.42) + vec3(.50,.17,.03)) * heat * uRf;

      // Diode light: narrows into a column, spreads and dims as it scatters.
      if (uBeam.y > .001) {
        float spread = uBeam.w * (1. + depth * .34);
        float dx = (vObj.x - uBeam.x + depth * .16) / spread;
        float column = exp(-dx*dx) * exp(-depth / uBeam.z) * uBeam.y;
        float shimmer = .9 + .1 * vnoise(vec3(vObj.xy * 5., uTime * 1.6));
        outgoingLight += (alb * uBeamColor * 3.6 + uBeamColor * .22) * column * shimmer;
      }
      @`,
    );
  };
  return material;
}

/** Skin surface with a rolled lip where it meets the cut faces. */
function topGeometry(columns: number, rows: number) {
  const width = BLOCK.width + 0.03;
  const depth = BLOCK.depth + 0.03;
  const geometry = new THREE.PlaneGeometry(width, depth, columns, rows);
  geometry.rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  // Concentrate the outer rows in the lip so the roll is smooth.
  for (let i = 0; i < p.count; i++) {
    const remap = (value: number, half: number) => {
      const t = value / half;
      const s = Math.sign(t);
      const a = Math.abs(t);
      const lip = LIP / half;
      const knee = 0.94;
      return s * half * (a < knee ? (a / knee) * (1 - lip) : 1 - lip + ((a - knee) / (1 - knee)) * lip);
    };
    p.setXYZ(i, remap(p.getX(i), width / 2), 0, remap(p.getZ(i), depth / 2));
  }
  return geometry;
}

function topMaterial(shared: SharedUniforms, skin: THREE.Texture) {
  const material = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.24 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, { uSkin: { value: skin } });
    patch(
      shader,
      "vertexShader",
      "common",
      `@
      varying vec3 vObj; varying float vLip; varying vec2 vQ;
      ${COMMON_GLSL}\n${SURFACE_GLSL}
      float topY(vec2 q, vec2 half_){
        vec2 d = half_ - abs(q); float e = min(d.x, d.y);
        float roll = clamp(1. - e / ${LIP.toFixed(3)}, 0., 1.);
        return surfaceLift(q) - ${LIP.toFixed(3)} * 1.35 * (1. - sqrt(max(0., 1. - roll * roll))) - .055 * min(ostium(q), 1.);
      }`,
    );
    patch(
      shader,
      "vertexShader",
      "beginnormal_vertex",
      `
      vec2 half_ = vec2(${((BLOCK.width + 0.03) / 2).toFixed(4)}, ${((BLOCK.depth + 0.03) / 2).toFixed(4)});
      float e_ = .012; vec2 q_ = position.xz;
      float y0 = topY(q_, half_);
      vec3 objectNormal = normalize(vec3(topY(q_ - vec2(e_,0.), half_) - topY(q_ + vec2(e_,0.), half_), 2. * e_, topY(q_ - vec2(0.,e_), half_) - topY(q_ + vec2(0.,e_), half_)));
      vec2 dl = half_ - abs(q_); vLip = smoothstep(${(LIP * 1.6).toFixed(3)}, 0., min(dl.x, dl.y));`,
    );
    patch(shader, "vertexShader", "begin_vertex", `vec3 transformed = vec3(position.x, y0, position.z); vObj = transformed;
      float drop = max(0., surfaceLift(q_) - y0);
      vQ = q_ + (dl.x < dl.y ? vec2(sign(q_.x), 0.) : vec2(0., sign(q_.y))) * drop;`);
    patch(
      shader,
      "fragmentShader",
      "common",
      `@
      varying vec3 vObj; varying float vLip; varying vec2 vQ;
      uniform sampler2D uRelief, uSkin; uniform vec3 uKeyView, uBeamColor; uniform vec4 uBeam; uniform vec2 uPulse;
      uniform float uWet, uTone, uKeyLevel, uTime;
      const vec2 kA = vec2(.205), kB = vec2(.69);
      float plates(vec2 q){ return texture2D(uRelief, q * kA).r * .74 + texture2D(uRelief, q.yx * kB + .37).r * .26; }`,
    );
    patch(
      shader,
      "fragmentShader",
      "color_fragment",
      `@
      vec2 q = vQ; float hSkin = plates(q);
      vec4 painted = texture2D(uSkin, q / vec2(${(SKIN_MAP.x * 2).toFixed(4)}, ${(SKIN_MAP.y * 2).toFixed(4)}) + .5); float pore = painted.a;
      vec3 tone = mix(vec3(.455,.215,.118), vec3(.560,.292,.172), painted.r);
      tone = mix(tone, vec3(.610,.232,.155), painted.g * .42);
      tone *= mix(vec3(1.), vec3(.60,.49,.44), painted.b * (1. - uTone));
      tone *= mix(.70, 1.08, smoothstep(.10,.70,hSkin));
      tone *= mix(1., .38, pow(pore, 1.6));
      tone = mix(tone, vec3(.74,.45,.29), vLip * .45);
      diffuseColor.rgb = tone;`,
    );
    patch(
      shader,
      "fragmentShader",
      "roughnessmap_fragment",
      `@
      roughnessFactor = mix(.56 - .10 * hSkin, .34, uWet);`,
    );
    patch(
      shader,
      "fragmentShader",
      "normal_fragment_maps",
      `@
      float eR = .0052;
      vec2 gR = vec2(plates(q + vec2(eR,0.)) - plates(q - vec2(eR,0.)), plates(q + vec2(0.,eR)) - plates(q - vec2(0.,eR)));
      float amount = mix(1., .42, uWet) * (1. - vLip * .7);
      normal = normalize(normal + (viewMatrix * vec4(-gR.x, 0., -gR.y, 0.)).xyz * 1.55 * amount);`,
    );
    patch(
      shader,
      "fragmentShader",
      "clearcoat_normal_fragment_maps",
      `@
      clearcoatNormal = normalize(mix(normal, normalize(vNormal), .35 + .35 * uWet));`,
    );
    // Sebum keeps a slight sheen; hydration raises it to a full film.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
      material.clearcoat = mix(.16 + .10 * hSkin, .82, uWet);
      material.clearcoatRoughness = mix(.36, .10, uWet);`,
    );
    patch(
      shader,
      "fragmentShader",
      "opaque_fragment",
      `
      float ndl = dot(normalize(normal), uKeyView);
      float band = smoothstep(-.45,.15,ndl) * (1. - smoothstep(.1,.8,ndl));
      outgoingLight += diffuseColor.rgb * vec3(1.1,.36,.20) * band * .42 * uKeyLevel;
      float pulse = exp(-dot(vObj.xz - vec2(uPulse.x, ${(FRONT - 0.25).toFixed(2)}), vObj.xz - vec2(uPulse.x, ${(FRONT - 0.25).toFixed(2)})) / .16) * uPulse.y;
      outgoingLight += (diffuseColor.rgb * 2.4 + vec3(.16,.26,.28)) * pulse;
      vec2 bd = (vObj.xz - vec2(uBeam.x, ${FRONT.toFixed(2)})) / (uBeam.w * 1.1);
      outgoingLight += (diffuseColor.rgb * 2.2 + .12) * uBeamColor * exp(-dot(bd,bd)) * uBeam.y;
      @`,
    );
  };
  return material;
}

export function createBlock(renderer: THREE.WebGLRenderer, shared: SharedUniforms, compact: boolean) {
  const baked = bakeFaces(renderer, compact ? 768 : 1280);
  shared.uFront.value = baked.front.albedo.texture;
  const skin = bakeSkin(renderer, shared);
  const group = new THREE.Group();
  const geometries = [
    compact ? faceGeometry("front", 150, 130) : faceGeometry("front", 260, 220),
    compact ? faceGeometry("right", 70, 100) : faceGeometry("right", 130, 170),
    compact ? faceGeometry("left", 40, 60) : faceGeometry("left", 80, 100),
    compact ? topGeometry(150, 100) : topGeometry(260, 180),
  ];
  const materials = [
    faceMaterial(baked.front, shared, BULGE, compact),
    faceMaterial(baked.side, shared, BULGE, compact),
    topMaterial(shared, skin.texture),
  ];
  const meshes = [
    new THREE.Mesh(geometries[0], materials[0]),
    new THREE.Mesh(geometries[1], materials[1]),
    new THREE.Mesh(geometries[2], materials[1]),
    new THREE.Mesh(geometries[3], materials[2]),
  ];
  for (const mesh of meshes) {
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return {
    group,
    follicles: FOLLICLES,
    dispose() {
      baked.dispose();
      skin.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
