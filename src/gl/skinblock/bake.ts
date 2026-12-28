import * as THREE from "three";
import { NOISE_GLSL } from "../core/studio";
import { BLOCK, FOLLICLES, FRONT } from "./anatomy";
import { SURFACE_GLSL, type SharedUniforms } from "./shared";

const ANATOMY_GLSL = /* glsl */ `
${NOISE_GLSL}
vec4 voro(vec3 p){
  vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8., id = 0.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g = vec3(x,y,z); vec3 r = g + h33(i+g)*.84 + .08 - f; float d = dot(r,r);
    if(d<d1){ d2=d1; d1=d; id=h13(i+g+3.7); } else if(d<d2) d2=d;
  }
  return vec4(sqrt(d1), sqrt(d2), id, 0.);
}
// Distance to the nearest cell wall: gives cells a pillow profile instead of facets.
vec4 cells(vec3 p){
  vec3 i = floor(p), f = fract(p), mr = vec3(0.), mg = vec3(0.); float md = 8.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g = vec3(x,y,z), r = g + h33(i+g)*.78 + .11 - f; float d = dot(r,r); if(d<md){ md=d; mr=r; mg=g; }
  }
  float wall = 8.;
  for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++) for(int z=-2;z<=2;z++){
    vec3 g = mg + vec3(x,y,z), r = g + h33(i+g)*.78 + .11 - f; vec3 dr = r-mr;
    if(dot(dr,dr)>.0001) { float w = dot(.5*(mr+r), normalize(dr)); float k = .10; float h = clamp(.5+.5*(wall-w)/k,0.,1.); wall = mix(wall,w,h) - k*h*(1.-h)*.5; }
  }
  return vec4(max(wall,0.), sqrt(md), h13(i+mg+3.7), h13(i+mg+9.1));
}
float junction(vec2 q){
  float n = vnoise(vec3(q*2.6,3.1))*.62 + vnoise(vec3(q*5.6+7.7,9.2))*.38;
  return -.25 - .33*smoothstep(.30,.70,n);
}
float fatTop(vec2 q){ return -2.7 - .24*(vnoise(vec3(q*.7,5.))*2.-1.) - .08*(vnoise(vec3(q*2.1,15.))*2.-1.); }
float ridge(float n, float k){ return pow(1.-abs(n*2.-1.), k); }
`;

const PAINT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec3 uOrigin, uAxisU, uAxisV;
uniform vec4 uCurveA[3]; uniform vec3 uCurveB[3]; uniform float uCut;
${ANATOMY_GLSL}

// Distance to a quadratic curve by sampling; returns (distance, t).
vec2 toCurve(vec2 p, vec2 a, vec2 b, vec2 c){
  float best = 1e3, bt = 0.;
  vec2 prev = a;
  for(int i=1;i<=28;i++){
    float t = float(i)/28.; vec2 q = mix(mix(a,b,t), mix(b,c,t), t);
    vec2 pa = p-prev, ba = q-prev; float h = clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
    float d = length(pa-ba*h); if(d<best){ best=d; bt=(float(i)-1.+h)/28.; } prev = q;
  }
  return vec2(best, bt);
}

void main(){
  vec3 p = uOrigin + uAxisU*vUv.x + uAxisV*vUv.y;
  float y = p.y;
  float jb = junction(p.xz), ft = fatTop(p.xz);

  // ---- epidermis: columnar at the base, flattening into the horny layer
  float e = clamp(y/jb, 0., 1.);
  float v = 18.*y + 2.8*(exp(12.*y)-1.);
  vec4 c = voro(vec3(p.x*16., v, p.z*16.));
  float wall = smoothstep(.015,.17,c.y-c.x);
  float nucleus = 1.-smoothstep(.12,.22,c.x);
  vec3 epi = mix(vec3(.80,.49,.30), vec3(.60,.31,.185), smoothstep(.05,1.,e));
  epi *= mix(.72,1.05,wall) * (.92+.16*c.z);
  epi = mix(epi, vec3(.36,.16,.12), nucleus*.55*smoothstep(.10,.45,e));
  float basal = exp(-pow((y-jb-.01)/.042,2.));
  epi = mix(epi, vec3(.27,.125,.085), basal*(.55+.35*c.z));
  float hEpi = .10 + wall*.17*smoothstep(.05,.35,e);
  float sc = 1.-smoothstep(.045,.080,-y+.02*(vnoise(vec3(p.x*9.,p.z*9.,2.))-.5));
  float lam = fbm(vec3(p.x*3., y*62., p.z*3.));
  vec3 horn = mix(vec3(.66,.38,.235), vec3(.86,.62,.44), lam);
  epi = mix(epi, horn, sc); hEpi = mix(hEpi, .16+lam*.16, sc);

  // ---- dermis: interlaced collagen bundles
  vec3 q = p; q.xy += .26*(vec2(vnoise(p*1.25+3.),vnoise(p*1.25+9.))-.5);
  float f1 = ridge(vnoise(vec3(q.x*1.7, q.y*9.5, q.z*1.7)), 2.4);
  float f2 = ridge(vnoise(vec3(q.x*3.4+q.y*5.4, q.y*12.-q.x*5.2, q.z*3.4)), 3.0);
  float f3 = ridge(vnoise(vec3(q.x*3.9-q.y*6.4, q.y*13.+q.x*6.0, q.z*3.7)), 3.0);
  float strand = ridge(vnoise(vec3(q.x*5., q.y*52., q.z*5.)), 1.6);
  float fibre = clamp(f1*.62+f2*.42+f3*.42, 0., 1.2);
  float deep = smoothstep(.04,.62,jb-y);
  vec3 derm = mix(vec3(.70,.235,.215), vec3(.78,.355,.30), deep);
  derm = mix(derm, vec3(.94,.62,.52), fibre*(.24+.50*deep));
  derm = mix(derm, vec3(.99,.82,.73), pow(fibre,3.)*strand*.55*deep);
  derm = mix(derm, vec3(.62,.17,.15), smoothstep(.55,.85,vnoise(p*vec3(1.7,2.6,1.7)+31.))*.28);
  derm *= .88+.24*fbm(p*2.3+4.);
  float hDerm = .10 + (fibre*.30 + strand*fibre*.09)*(.25+.75*deep);

  // ---- subcutis: lobules of adipocytes held by septa
  vec3 w = p*1.42 + .38*vec3(vnoise(p*1.9+1.),vnoise(p*1.9+5.),vnoise(p*1.9+8.));
  vec4 lob = voro(w); float septa = smoothstep(.03,.20,lob.y-lob.x);
  vec4 cell = cells(p*6.2+lob.z*13.);
  float edge = clamp(cell.x/.30,0.,1.); float dome = sqrt(max(0.,1.-(1.-edge)*(1.-edge)));
  vec3 fat = mix(vec3(.90,.53,.155), vec3(.985,.735,.325), .15+.8*cell.z);
  fat = mix(vec3(.66,.26,.12), fat, smoothstep(.0,.55,edge)*.88+.12);
  fat = mix(vec3(.80,.37,.29), fat, septa);
  fat = mix(fat, vec3(.72,.16,.12), smoothstep(.80,.94,ridge(vnoise(p*3.1+41.),5.))*.55*(1.-edge*.6));
  float hFat = .05 + septa*(.24+(.52+.18*cell.w)*dome);

  // ---- stack
  float inDerm = smoothstep(.012,-.012,y-jb), inFat = smoothstep(.05,-.05,y-ft+.05*(fibre-.5));
  vec3 col = mix(epi, derm, inDerm); float h = mix(hEpi, hDerm, inDerm);
  col = mix(col, fat, inFat); h = mix(h, hFat, inFat);
  float rough = mix(mix(.50,.42,inDerm), .30, inFat); rough = mix(rough, .46, sc);

  // ---- follicles opened by the cut
  if(uCut > .5){
    for(int k=0;k<3;k++){
      vec2 dt = toCurve(p.xy, uCurveA[k].xy, uCurveA[k].zw, uCurveB[k].xy); float s = uCurveB[k].z/.034;
      float bulb = 1.-smoothstep(.0,.15,dt.y);
      float r = (mix(.105,.215,bulb*bulb)) * s * mix(1.,.72,smoothstep(.8,1.,dt.y));
      float m = 1.-smoothstep(r*.96,r*1.04,dt.x);
      float n = dt.x/r;
      vec3 sheath = mix(vec3(.90,.62,.50), vec3(.70,.36,.30), smoothstep(.45,.80,n));
      sheath = mix(sheath, vec3(.97,.80,.70), smoothstep(.82,.95,n));
      sheath = mix(sheath, mix(vec3(.45,.20,.16), vec3(.86,.55,.44), smoothstep(.2,.9,n)), bulb*.85);
      sheath *= .92+.16*vnoise(vec3(p.xy*46.,3.));
      col = mix(col, sheath, m); h = mix(h, .02+.20*n*n, m); rough = mix(rough,.36,m);
    }
  }
  gl_FragColor = vec4(col, h);
}`;

const FINISH = /* glsl */ `
precision highp float;
varying vec2 vUv; uniform sampler2D uSource; uniform vec2 uTexel; uniform float uMode, uRelief;
void main(){
  vec4 s = texture2D(uSource, vUv);
  if(uMode < .5){
    float occ = 0.; for(int i=0;i<16;i++){ float a = float(i)*2.39996, r = 3.+float(i)*1.9;
      occ += max(0., texture2D(uSource, vUv+vec2(cos(a),sin(a))*r*uTexel).a - s.a); }
    float cavity = exp(-occ/16.*4.6);
    gl_FragColor = vec4(s.rgb*mix(vec3(.50,.32,.30),vec3(1.),cavity), s.a);
  } else {
    vec2 t = uTexel;
    float l=texture2D(uSource,vUv-vec2(t.x,0.)).a, r=texture2D(uSource,vUv+vec2(t.x,0.)).a, d=texture2D(uSource,vUv-vec2(0.,t.y)).a, u=texture2D(uSource,vUv+vec2(0.,t.y)).a;
    vec3 n = normalize(vec3((l-r)*uRelief,(d-u)*uRelief,1.));
    gl_FragColor = vec4(n*.5+.5, 1.);
  }
}`;

const VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export interface BakedFace {
  /** rgb = linear albedo with cavity shading, a = height */
  albedo: THREE.WebGLRenderTarget;
  normal: THREE.WebGLRenderTarget;
}

/** Paints the cut faces once on the GPU. Costs a few milliseconds and no download. */
export function bakeFaces(renderer: THREE.WebGLRenderer, height: number): { front: BakedFace; side: BakedFace; dispose(): void } {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.Camera();
  const cuts = FOLLICLES.slice(0, 3);
  const paint = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: PAINT,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uOrigin: { value: new THREE.Vector3() },
      uAxisU: { value: new THREE.Vector3() },
      uAxisV: { value: new THREE.Vector3(0, -BLOCK.bottom, 0) },
      uCut: { value: 0 },
      uCurveA: { value: cuts.map((c) => new THREE.Vector4(...c.bulb, ...c.control)) },
      uCurveB: { value: cuts.map((c) => new THREE.Vector3(...c.exit, c.radius)) },
    },
  });
  const finish = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FINISH,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uSource: { value: null }, uTexel: { value: new THREE.Vector2() }, uMode: { value: 0 }, uRelief: { value: 1 } },
  });
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const previous = renderer.getRenderTarget();

  const bake = (origin: THREE.Vector3, axis: THREE.Vector3, span: number, cut: boolean): BakedFace => {
    const h = height;
    const w = Math.round((height * span) / -BLOCK.bottom);
    const raw = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    const mipped = (type: THREE.TextureDataType) =>
      new THREE.WebGLRenderTarget(w, h, {
        type,
        depthBuffer: false,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        anisotropy,
      });
    const albedo = mipped(THREE.HalfFloatType);
    const normal = mipped(THREE.UnsignedByteType);
    quad.material = paint;
    paint.uniforms.uOrigin.value.copy(origin);
    paint.uniforms.uAxisU.value.copy(axis);
    paint.uniforms.uCut.value = cut ? 1 : 0;
    renderer.setRenderTarget(raw);
    renderer.render(scene, camera);
    quad.material = finish;
    finish.uniforms.uSource.value = raw.texture;
    finish.uniforms.uTexel.value.set(1 / w, 1 / h);
    finish.uniforms.uRelief.value = height / 210;
    finish.uniforms.uMode.value = 0;
    renderer.setRenderTarget(albedo);
    renderer.render(scene, camera);
    finish.uniforms.uMode.value = 1;
    renderer.setRenderTarget(normal);
    renderer.render(scene, camera);
    raw.dispose();
    return { albedo, normal };
  };

  const half = BLOCK.width / 2;
  const front = bake(new THREE.Vector3(-half, BLOCK.bottom, FRONT), new THREE.Vector3(BLOCK.width, 0, 0), BLOCK.width, true);
  const side = bake(new THREE.Vector3(half, BLOCK.bottom, FRONT), new THREE.Vector3(0, 0, -BLOCK.depth), BLOCK.depth, false);
  renderer.setRenderTarget(previous);
  quad.geometry.dispose();
  paint.dispose();
  finish.dispose();
  return {
    front,
    side,
    dispose() {
      for (const face of [front, side]) {
        face.albedo.dispose();
        face.normal.dispose();
      }
    },
  };
}

/** The painted map covers the top of the block and a little beyond, where the skin rolls over the edge. */
const MARGIN = 0.12;
export const SKIN_MAP = { x: BLOCK.width / 2 + MARGIN, y: BLOCK.depth / 2 + MARGIN } as const;

const SKIN_PAINT = /* glsl */ `
precision highp float;
varying vec2 vUv;
${NOISE_GLSL}
${SURFACE_GLSL}
void main(){
  vec2 q = (vUv * 2. - 1.) * vec2(${SKIN_MAP.x.toFixed(4)}, ${SKIN_MAP.y.toFixed(4)});
  float tone = fbm(vec3(q * 1.3, 2.));
  float warmth = smoothstep(.40,.80,fbm(vec3(q * 2.1 + 9., 6.)));
  // Uneven pigment: broad patches with soft, irregular edges and a few small spots.
  float patchy = smoothstep(.50,.70, fbm(vec3(q * 1.15 + vec2(3.1,7.4), 11.)) + .10 * vnoise(vec3(q * 9., 3.)));
  float spots = smoothstep(.74,.84, vnoise(vec3(q * 4.6 + 2., 21.)));
  gl_FragColor = vec4(tone, warmth, clamp(patchy * .72 + spots * .60, 0., 1.), min(ostium(q), 1.));
}`;

/** Tone, warmth, uneven pigment and pores of the skin surface, painted once instead of being worked out for every pixel. */
export function bakeSkin(renderer: THREE.WebGLRenderer, shared: SharedUniforms): THREE.WebGLRenderTarget {
  const width = 1280;
  const target = new THREE.WebGLRenderTarget(width, Math.round((width * SKIN_MAP.y) / SKIN_MAP.x), {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    anisotropy: 4,
  });
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SKIN_PAINT, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uFill: shared.uFill, uExits: shared.uExits } });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(previous);
  quad.geometry.dispose();
  material.dispose();
  return target;
}
