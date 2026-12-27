export const surfaceVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const noise = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return s;
  }
  // the cloud map is coarse, so noise breaks its edges into finer cloud
  float cloudAt(sampler2D map, vec2 uv, vec3 n) {
    float c = texture2D(map, uv).a;
    float d = 0.6 * fbm(n * 14.0) + 0.4 * fbm(n * 55.0);
    return smoothstep(0.02, 1.0, c * (0.45 + 1.1 * d));
  }
`;

export const surfaceFrag = /* glsl */ `
  uniform sampler2D uDay, uNight, uSpec, uClouds;
  uniform vec3 uSun;
  uniform float uDrift;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  ${noise}
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    float sun = dot(n, uSun);
    float day = smoothstep(-0.12, 0.22, sun);
    float water = smoothstep(0.2, 0.7, texture2D(uSpec, vUv).r);

    vec3 ground = texture2D(uDay, vUv).rgb;
    ground = mix(ground * 1.25, ground * vec3(0.75, 1.0, 1.2), water);

    // clouds throw a soft shadow away from the sun
    vec2 cuv = vUv + vec2(uDrift, 0.0);
    float shade = texture2D(uClouds, cuv + vec2(0.0016, -0.0012)).a;
    vec3 lit = ground * (0.07 + 1.35 * max(sun, 0.0)) * (1.0 - 0.38 * shade * day);

    // sunlight glancing off the sea
    vec3 h = normalize(uSun + v);
    float ripple = 0.7 + 0.6 * fbm(n * 90.0);
    float glint = max(dot(n, h), 0.0);
    lit += water * day * ripple * (1.0 - shade)
      * (vec3(0.45, 0.62, 0.75) * pow(glint, 26.0) * 0.06 + vec3(1.0, 0.9, 0.74) * pow(glint, 190.0) * 0.22);

    // warm light along the line between day and night
    float dusk = smoothstep(-0.12, 0.03, sun) * (1.0 - smoothstep(0.03, 0.3, sun));
    lit *= mix(vec3(1.0), vec3(1.3, 0.86, 0.66), dusk * 0.7);

    // the night side: faint moonlight, then the cities
    vec3 dark = ground * vec3(0.17, 0.26, 0.42) + vec3(0.004, 0.012, 0.026);
    vec3 cityMap = texture2D(uNight, vUv).rgb;
    float city = max(max(cityMap.r, cityMap.g) - 0.6 * cityMap.b, 0.0);
    dark += vec3(1.0, 0.68, 0.34) * pow(city, 1.35) * 3.4 * (1.0 - 0.6 * shade);

    vec3 col = mix(dark, lit, day);
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.2);
    col += vec3(0.16, 0.45, 0.95) * rim * (0.12 + 0.95 * smoothstep(-0.25, 0.5, sun));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const cloudFrag = /* glsl */ `
  uniform sampler2D uClouds;
  uniform vec3 uSun;
  uniform float uDrift;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vP;
  ${noise}
  void main() {
    vec3 n = normalize(vN);
    float sun = dot(n, uSun);
    float day = smoothstep(-0.12, 0.25, sun);
    float c = cloudAt(uClouds, vUv + vec2(uDrift, 0.0), n);
    // seen edge-on, the coarse map breaks into streaks, so it thins out into the haze
    c *= smoothstep(0.02, 0.32, dot(n, normalize(cameraPosition - vP)));
    float dusk = smoothstep(-0.12, 0.03, sun) * (1.0 - smoothstep(0.03, 0.3, sun));
    vec3 col = mix(vec3(0.045, 0.07, 0.115), vec3(1.0) * (0.12 + 1.0 * max(sun, 0.0)), day);
    col *= mix(vec3(1.0), vec3(1.12, 0.8, 0.66), dusk * 0.75);
    gl_FragColor = vec4(col, c * mix(0.5, 0.92, day));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const airFrag = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(cameraPosition - vP);
    float edge = clamp(-dot(n, v) / 0.34, 0.0, 1.0);
    float sun = dot(n, uSun);
    float light = 0.2 + 0.8 * smoothstep(-0.35, 0.45, sun);
    vec3 col = mix(vec3(0.95, 0.5, 0.28), vec3(0.22, 0.56, 1.0), smoothstep(-0.22, 0.12, sun));
    col = mix(vec3(0.16, 0.38, 0.75), col, smoothstep(-0.35, -0.1, sun));
    gl_FragColor = vec4(col, pow(edge, 3.0) * light * 0.8);
    #include <colorspace_fragment>
  }
`;

export const plainVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ringFrag = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float dot_ = 1.0 - smoothstep(0.09, 0.13, d);
    float t = fract(uTime * 0.38);
    float wave = (1.0 - smoothstep(0.0, 0.05, abs(d - mix(0.15, 0.92, t)))) * (1.0 - t);
    float still = (1.0 - smoothstep(0.0, 0.025, abs(d - 0.3))) * 0.9;
    float halo = pow(max(1.0 - d, 0.0), 3.0) * 0.45;
    vec3 col = mix(vec3(1.0, 0.7, 0.05), vec3(1.0, 0.97, 0.88), dot_);
    gl_FragColor = vec4(col, clamp(dot_ + wave + still + halo, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export const beamFrag = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float up = 1.0 - vUv.y;
    float pulse = 0.75 + 0.25 * sin(vUv.y * 9.0 - uTime * 2.4);
    gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.05), vec3(1.0, 0.95, 0.8), up), up * up * pulse);
    #include <colorspace_fragment>
  }
`;
