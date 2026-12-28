export const HERO_VERTEX = `#version 300 es
in vec2 p; out vec2 vP;
void main(){ vP = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

/**
 * One full-screen pass.
 *  - sky: painted beforehand by HERO_SKY
 *  - portrait: parallax from the depth map, then a band of light that is bent by
 *    the relief of the face and lifts whatever it crosses out of shadow
 *  - contour lines of equal depth appear along the edges of that band
 */
export const HERO_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vP; out vec4 outColor;
uniform vec2 uRes;
uniform vec4 uRect;       // portrait box in pixels: left, top, width, height
uniform sampler2D uPhoto; // premultiplied
uniform sampler2D uRelief; // normal.xy, depth
uniform sampler2D uContours; // cos and sin of depth, skin mask
uniform vec2 uLight;      // where the light points, in portrait uv
uniform vec2 uShift;      // parallax, -1..1
uniform float uAmount, uTime, uScroll;
uniform highp float uTall;
uniform sampler2D uSky;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 lin(vec3 c){ return pow(max(c, 0.), vec3(2.2)); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }

void main(){
  vec2 q = vec2(vP.x, 1. - vP.y);
  vec2 px = q * uRes;
  vec3 col = lin(texture(uSky, vP).rgb);

  vec2 uv = (px - uRect.xy) / uRect.zw;
  // March the parallax: find the sample whose own depth lands on this pixel.
  vec2 lean = uShift * vec2(.020, .013);
  vec2 at = uv;
  for (int i = 0; i < 4; i++) { float d = texture(uRelief, clamp(at, 0., 1.)).b; at = uv - lean * (d - .62); }
  vec2 cuv = clamp(at, .0005, .9995);
  vec4 photo = texture(uPhoto, cuv);
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  float a = photo.a * inside;

  if (a > .002) {
    vec3 base = lin(photo.rgb / max(photo.a, .004));
    vec3 geo = texture(uRelief, cuv).rgb;
    vec3 n = vec3(geo.xy * 2. - 1., 0.); n.z = sqrt(max(.02, 1. - dot(n.xy, n.xy)));
    float depth = geo.b;

    // Light arrives from the upper left, so relief pushes the band sideways.
    float slab = (cuv.x - uLight.x) + (cuv.y - uLight.y) * .16 - (depth - .72) * .24;
    float edge = .012 + .010 * depth;
    float band = smoothstep(-.085 - edge, -.085 + edge, slab) * (1. - smoothstep(.085 - edge, .085 + edge, slab));
    float reach = exp(-pow((cuv.y - uLight.y) / .52, 2.));
    band *= mix(.35, 1., reach);

    // Exposure the skin would have in that light, judged from its local average.
    vec4 soft = textureLod(uPhoto, cuv, 5.2);
    vec3 around = lin(soft.rgb / max(soft.a, .05));
    vec3 L = normalize(vec3(-.52, .40, .76));
    float facing = max(0., dot(n, L));
    float goal = .235 * (.26 + 1.02 * facing);
    float gain = clamp(goal / (lum(around) + .012), 1., 7.);
    float skin = smoothstep(.006, .035, lum(around)) * smoothstep(.02, .14, (around.r - around.b) / (around.r + .01));
    vec3 lit = base * mix(vec3(1.), vec3(1.14, 1.0, .84), .8) * mix(1. + gain * .28, gain, skin);
    vec3 H = normalize(L + vec3(0., 0., 1.));
    float shine = pow(max(0., dot(n, H)), 42.) * .10 * skin + pow(max(0., dot(n, H)), 10.) * .016;
    lit += vec3(1., .86, .68) * shine;
    // Never dim what the sun already lights.
    lit = max(lit, base);
    float level = lum(lit); lit *= mix(1., .62 / max(level, .62), .85);
    col = mix(col, mix(base, lit, band * uAmount), a);

    // Sky wraps round the silhouette.
    float rim = pow(1. - n.z, 2.2);
    col += vec3(.06,.20,.36) * rim * a * .26 * (1. - band * .7);

    // Lines of equal depth where the band meets the face: relief, made measurable.
    vec3 map = texture(uContours, cuv).rgb; vec2 wave = map.xy * 2. - 1.;
    float drift = uTime * .55; wave = mat2(cos(drift), -sin(drift), sin(drift), cos(drift)) * wave;
    float slope = length(vec2(fwidth(wave.x), fwidth(wave.y))) + 1e-4;
    float line = 1. - smoothstep(.35, 1.5, abs(atan(wave.y, wave.x)) / slope);
    line *= 1. - smoothstep(.9, 2.2, slope);
    float seam = exp(-pow((abs(slab) - .098) / .046, 2.)) * reach;
    col = mix(col, vec3(.80,.97,1.), line * seam * smoothstep(.4, .92, map.z) * uAmount * .62);
  }

  // Ground for the text along the bottom.
  float foot = uTall > .5 ? smoothstep(.40, .70, q.y) : smoothstep(.56, 1.02, q.y) * .92;
  col = mix(col, lin(vec3(0., .141, .251)), foot * .96);
  float left = uTall > .5 ? 0. : (1. - smoothstep(.0, .52, q.x)) * .22 * smoothstep(.1,.8,q.y);
  col = mix(col, lin(vec3(.010,.190,.380)), left);
  col = mix(col, lin(vec3(0., .141, .251)), uScroll * .55);

  col = pow(col, vec3(1. / 2.2));
  col += (hash(px + fract(uTime) * 61.) - .5) * .012;
  outColor = vec4(col, 1.);
}`;

/** The sky behind the portrait: brand blues with a slow warm and teal haze. Soft enough to paint small and scale up. */
export const HERO_SKY = `#version 300 es
precision highp float;
in vec2 vP; out vec4 outColor;
uniform vec2 uRes; uniform float uTime, uTall;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
vec3 sky(vec2 q){
  float aspect = uRes.x / uRes.y; vec2 s = vec2(q.x * aspect, q.y);
  vec3 col = mix(vec3(.052,.345,.640), vec3(.018,.190,.420), smoothstep(-.05, .58, q.y));
  col = mix(col, vec3(.0,.100,.215), smoothstep(.45, 1.02, q.y));
  float t = uTime * .035;
  vec2 w = vec2(fbm(s * 1.1 + vec2(t, -t * .6)), fbm(s * 1.1 + vec2(4.2 - t * .7, 1.7 + t)));
  float warm = fbm(s * vec2(.95, 1.35) + w * 1.35 + vec2(-t, 2.4));
  float cool = fbm(s * vec2(1.05, 1.2) - w * 1.1 + vec2(7.1, t));
  float right = smoothstep(.36, 1.02, q.x + .10 * (w.x - .5));
  if (uTall > .5) right = .55 + .45 * smoothstep(.1, .9, q.x);
  float high = 1. - smoothstep(.30, .86, q.y);
  // Haze is light, so it is screened over the blue and never greys it.
  vec3 glow = vec3(.86,.44,.42) * smoothstep(.36, .66, warm) * .62 + vec3(1.,.80,.56) * smoothstep(.50, .80, warm) * .78;
  col = 1. - (1. - col) * (1. - glow * right * high);
  vec3 sea = vec3(.10,.55,.56) * smoothstep(.42, .78, cool) * mix(.40, .22, right) * (1. - smoothstep(.5, .95, q.y));
  col = 1. - (1. - col) * (1. - sea);
  return col;
}

void main(){ outColor = vec4(sky(vec2(vP.x, 1. - vP.y)), 1.); }`;
