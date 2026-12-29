/** Plain colour, one sun and its shadow. Nothing here reads a picture. */

export const VERTEX = /* glsl */ `#version 300 es
layout(location = 0) in vec3 p;
layout(location = 1) in vec4 aFace;
layout(location = 2) in vec4 aTone;
uniform mat4 uView, uSun;
uniform float uLift[9], uGlow[9];
out vec3 vAt, vFace, vTone, vSun;
out vec2 vLit;
out float vOurs;
void main() {
  int part = int(aTone.a * 255. + .5);
  vec3 at = p + vec3(0., 0., uLift[part]);
  vFace = aFace.xyz;
  vTone = aTone.rgb;
  vLit = vec2(uGlow[part], step(.001, aFace.w));
  vOurs = part > 0 && part < 8 ? 1. : 0.;
  vAt = at;
  vSun = (uSun * vec4(at + aFace.xyz * .4, 1.)).xyz * .5 + .5;
  gl_Position = uView * vec4(at, 1.);
}`;

export const SHADE = /* glsl */ `#version 300 es
precision mediump float;
void main() {}`;

export const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vAt, vFace, vTone, vSun;
in vec2 vLit;
in float vOurs;
uniform sampler2DShadow uShade;
uniform vec3 uToSun, uPage;
uniform vec2 uSize;
uniform float uBeside;
out vec4 ink;
const vec2 AROUND[16] = vec2[](vec2(.18,.00), vec2(-.23,.21), vec2(.03,-.39), vec2(.28,.37), vec2(-.52,-.09), vec2(.49,-.31), vec2(-.17,.62), vec2(-.32,-.61), vec2(.68,.25), vec2(-.71,.29), vec2(.34,-.73), vec2(.25,.81), vec2(-.76,-.44), vec2(.90,-.20), vec2(-.55,.78), vec2(-.13,-.98));
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
void main() {
  vec3 n = normalize(vFace);
  // The model thins out into the page before it ends.
  float away = length(vAt.xy);
  float far = smoothstep(150., 285., away);
  float sun = max(dot(n, uToSun), 0.);
  float open = 1.;
  // Only faces the sun can reach, and only where the shadow map covers them.
  if (sun > 0. && away < 195.) {
    open = 0.;
    for (int i = 0; i < 16; i++) open += textureLod(uShade, vec3(vSun.xy + AROUND[i] * .0018, vSun.z), 0.);
    open = mix(open / 16., 1., smoothstep(135., 195., away));
  }
  // Sun and sky add up to one on open ground, so it is exactly the colour of the page.
  vec3 sky = vec3(.55, .60, .69);
  vec3 light = (vec3(1.) - sky) * (sun / uToSun.z) * open;
  light += sky * mix(.86, 1., n.z) * mix(mix(.8, 1., smoothstep(0., 8., vAt.z)), 1., n.z);
  vec3 colour = linear(vTone) * light;
  vec3 warm = linear(mix(vec3(.945, .69, .33), vec3(1., .87, .62), vLit.y));
  colour = mix(colour, warm * mix(light, vec3(1.), .62), vLit.x);
  // And before it meets the words: beside it on a wide screen, above and below on a tall one. The clinic's building stays solid.
  vec2 at = gl_FragCoord.xy / uSize;
  float words = uBeside > 0. ? max(vOurs, smoothstep(uBeside - .08, uBeside + .11, at.x)) : smoothstep(0., .14, at.y) * smoothstep(0., .14, 1. - at.y);
  colour = mix(pow(colour, vec3(1. / 2.2)), uPage, 1. - (1. - far) * words);
  // A grain too fine to see, so the long fades do not show steps.
  ink = vec4(colour + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.0671106, .0058372)))) - .5) / 255., 1.);
}`;
