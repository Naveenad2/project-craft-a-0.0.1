export const PHOTO_VERTEX = `#version 300 es
in vec2 p; out vec2 vP;
void main(){ vP = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

/**
 * A photograph with its depth put back.
 *  - parallax: each pixel walks through the depth map to find what the camera would now see there
 *  - focus: distance from the focal plane becomes blur, so focus can be pulled from one plane to another
 *  - light: a soft lamp that follows the hand and picks out the fine relief of the surface
 *  - lens: with LENS set, a second photograph opens inside a round glass and grows to fill the frame
 */
export const photoFragment = ({ lens = false, lite = false }) => `#version 300 es
precision highp float;
${lens ? "#define LENS" : ""}
// Touch screens have many more pixels to fill, and a smaller picture needs fewer steps to look whole.
const int STEPS = ${lite ? 8 : 10};
in vec2 vP; out vec4 outColor;
uniform vec2 uRes;
uniform vec2 uView;    // where the camera has moved, -1..1
uniform vec3 uLamp;    // position on screen 0..1, brightness
uniform float uShade;  // how far the picture has been dimmed
uniform float uGrain;
uniform sampler2D uPhoto, uDepth;
uniform vec4 uFit;     // screen to picture: scale, offset
uniform vec4 uPlane;   // reach, pivot, focal depth, blur
uniform vec2 uTexture; // relief strength, level of detail it reads at
#ifdef LENS
uniform sampler2D uPhotoB, uDepthB;
uniform vec4 uFitB, uPlaneB;
uniform vec2 uTextureB;
uniform vec4 uLens;    // centre in pixels, radius, how solid
#endif

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }

/** Walks from the nearest plane to the farthest and stops where the picture's own depth meets the ray. */
vec3 march(sampler2D depth, vec2 uv, vec2 shift, float pivot){
  float stride = 1. / float(STEPS), plane = 1., before = 1.;
  float found = texture(depth, uv - shift * (plane - pivot)).r, previous = found;
  for (int i = 0; i < STEPS; i++) {
    if (found >= plane) break;
    before = plane; previous = found; plane -= stride;
    found = texture(depth, uv - shift * (plane - pivot)).r;
  }
  float a = found - plane, b = before - previous;
  float z = mix(plane, before, clamp(a / (a + b + 1e-4), 0., 1.));
  return vec3(uv - shift * (z - pivot), z);
}

vec3 soft(sampler2D photo, vec2 uv, float radius, float turn){
  vec2 size = vec2(textureSize(photo, 0));
  float level = max(0., log2(radius * .5));
  vec3 sum = textureLod(photo, uv, level).rgb; float n = 1.;
  for (int i = 1; i < 16; i++) {
    float r = sqrt(float(i) / 15.) * radius, t = float(i) * 2.39996 + turn;
    sum += textureLod(photo, uv + vec2(cos(t), sin(t)) * r / size, level).rgb; n += 1.;
  }
  return sum / n;
}

vec3 develop(sampler2D photo, sampler2D depth, vec2 at, vec4 fit, vec4 plane, vec2 relief){
  vec2 uv = at * fit.xy + fit.zw;
  // Reach is a share of the picture's width, whatever its shape.
  vec2 size = vec2(textureSize(photo, 0));
  vec2 shift = uView * plane.x * vec2(1., size.x / size.y);
  vec3 hit = march(depth, uv, shift, plane.y);
  float grainTurn = hash(at * uRes) * 6.2832;
  // Blur is given in screen pixels; one screen pixel covers this many texels.
  float texels = fit.x * size.x / uRes.x;
  float radius = plane.w * texels * uRes.y * (plane.z < 0. ? 1. : min(1., abs(hit.z - plane.z) * 2.2));
  vec3 col = radius > .75 ? soft(photo, hit.xy, radius, grainTurn) : texture(photo, hit.xy).rgb;

  // The lamp. Fine relief comes from the photograph, broad form from the depth map.
  vec2 lamp = (uLamp.xy - at) * vec2(uRes.x / uRes.y, 1.);
  float distance2 = dot(lamp, lamp);
  float pool = uLamp.z * max(0., exp(-distance2 * 3.6) - .03);
  if (pool > 0. && relief.x > 0.) {
    vec2 e = exp2(relief.y) / size;
    float l = textureLod(photo, hit.xy - vec2(e.x, 0.), relief.y).g, r = textureLod(photo, hit.xy + vec2(e.x, 0.), relief.y).g;
    float u = textureLod(photo, hit.xy - vec2(0., e.y), relief.y).g, d = textureLod(photo, hit.xy + vec2(0., e.y), relief.y).g;
    vec2 far = vec2(.012, .012 * size.x / size.y);
    float z = texture(depth, hit.xy).r;
    vec2 to = vec2(z - texture(depth, hit.xy - vec2(far.x, 0.)).r, z - texture(depth, hit.xy - vec2(0., far.y)).r);
    vec2 on = vec2(texture(depth, hit.xy + vec2(far.x, 0.)).r - z, texture(depth, hit.xy + vec2(0., far.y)).r - z);
    vec2 fine = vec2(r - l, d - u), form = (sign(to) + sign(on)) * min(abs(to), abs(on)), jump = max(abs(to), abs(on));
    // Slopes that face the lamp brighten, slopes that face away fall into shade. Where the depth jumps or a dark thing
    // meets a pale one there is no slope: light there would draw an outline.
    vec2 slope = fine * relief.x * (1. - smoothstep(.25, .55, length(fine))) + form * 1.1 * smoothstep(.04, .3, z);
    slope *= 1. - smoothstep(.07, .18, max(jump.x, jump.y));
    vec2 towards = lamp / sqrt(distance2 + .02);
    float facing = clamp(-dot(slope, towards), -.62, 1.);
    // Light lifts the skin's own colour. Only a trace of it comes back white, or skin turns to metal.
    vec3 was = col;
    col *= 1. + pool * vec3(1.04, 1., .95) * (.28 + facing * 1.05);
    col += vec3(1., .86, .70) * pool * max(0., facing) * (.02 + lum(col) * .06);
    // It eases towards white, so that what is pale already keeps its own shading.
    col = min(col, max(was, 1. - .0289 / (max(col, .83) - .66)));
  }
  return col;
}

void main(){
  vec2 px = vP * uRes;
  vec3 col;
#ifdef LENS
  vec2 out2 = px - uLens.xy;
  float away = length(out2), radius = uLens.z;
  float rim = away - radius;
  float inside = radius > .5 ? 1. - smoothstep(-1., 1., rim) : 0.;
  if (inside < 1.) {
    // The glass bends what lies just outside it, and shades it a little.
    float bend = uLens.w * exp(-max(rim, 0.) / (uRes.y * .03));
    vec2 at = (px + normalize(out2 + 1e-4) * bend * uRes.y * .018) / uRes;
    col = develop(uPhoto, uDepth, at, uFit, uPlane, uTexture);
    col *= 1. - bend * .42;
  }
  if (inside > 0.) {
    float n = clamp(away / max(radius, 1.), 0., 1.);
    // A shallow dome: it gathers a little more of the picture towards the edge, never enough to smear it.
    float bulge = uLens.w * n * n * n * n;
    vec2 at = (px + normalize(out2 + 1e-4) * bulge * radius * .07) / uRes;
    vec3 seen = develop(uPhotoB, uDepthB, at, uFitB, uPlaneB, uTextureB);
    // Edge of the glass: a thin bright line above, a darker one below.
    float ring = exp(-pow((rim + 2.2 * uRes.y / 900.) / (1.5 * uRes.y / 900.), 2.));
    float sky = .5 - .5 * out2.y / max(away, 1.);
    seen = mix(seen, vec3(.86, .95, 1.), ring * uLens.w * (.18 + .72 * sky * sky));
    seen *= 1. - uLens.w * smoothstep(.80, 1., n) * .30;
    col = mix(col, seen, inside);
  }
#else
  col = develop(uPhoto, uDepth, vP, uFit, uPlane, uTexture);
#endif
  col = mix(col, vec3(0., .09, .165), uShade);
  col += (hash(px + 17.) - .5) * uGrain;
  outColor = vec4(col, 1.);
}`;
