precision highp float;
varying vec2 vUv;

uniform sampler2D uPrevField;
uniform vec2 uResolution;
uniform vec2 uMouse;      // in UV (0..1)
uniform float uVelocity;  // measured speed
uniform float uPresence;  // 0..1 accumulator
uniform float uDelta;
uniform float uDiffusion;
uniform float uDecay;
uniform float uInjectRadius; // in UV space (approx)

void main() {
  vec2 uv = vUv;
  vec2 texel = 1.0 / uResolution;

  // read center and neighbors (5-point Laplacian)
  float c = texture2D(uPrevField, uv).r;
  float up = texture2D(uPrevField, uv + vec2(0.0, texel.y)).r;
  float down = texture2D(uPrevField, uv - vec2(0.0, texel.y)).r;
  float left = texture2D(uPrevField, uv - vec2(texel.x, 0.0)).r;
  float right = texture2D(uPrevField, uv + vec2(texel.x, 0.0)).r;
  float lap = (up + down + left + right - 4.0 * c);

  // injection cumalitive stress
  float d = distance(uv, uMouse);
  float radius = max(uInjectRadius, 0.001);

  float injection = exp(-(d*d)/(radius*radius)) *(1.0 + clamp(uVelocity, 0.0, 10.0) * 0.08) * uPresence;

  // diffusion + decay Euler step
  float next = c + uDelta * (uDiffusion * lap - uDecay * c + injection * 5.0);

  // small leak and clamp
  next = clamp(next, 0.0, 1.0);

  gl_FragColor = vec4(next, next, next, 1.0);
}
