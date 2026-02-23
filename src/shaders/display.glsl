precision highp float;
varying vec2 vUv;

uniform sampler2D uField;
uniform float uTime;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  float v = texture2D(uField, vUv).r;

  // smooth gradient
  /*
  vec3 col;
  if(v <0.2){
    col = mix(vec3(0.02, 0.0, 0.05), vec3(0.1, 0.05, 0.2), v / 0.2);
  } 
  else if (v < 0.5) {
    col = mix(vec3(0.1, 0.05, 0.2), vec3(0.5, 0.1, 0.8), (v - 0.2) / 0.3);
  } 
  else if (v < 0.8) {
    col = mix(vec3(0.5, 0.1, 0.8), vec3(1.0, 0.3, 0.8), (v - 0.5) / 0.3);
  } 
  else {
    col = mix(vec3(1.0, 0.3, 0.8), vec3(1.0, 0.8, 0.2), (v - 0.8) / 0.2);
  }
  */

  // cartoony
  vec3 col;
  if (v < 0.15) {
    col = vec3(0.02, 0.0, 0.05); // Dark base
  } 
  else if (v < 0.35) {
    col = vec3(0.2, 0.05, 0.4);
  } 
  else if (v < 0.55) {
    col = vec3(0.5, 0.1, 0.8);
  } 
  else if (v < 0.75) {
    col = vec3(0.8, 0.2, 1.0);
  } 
  else {
    col = mix(vec3(1.0, 0.3, 0.8), vec3(1.0, 0.8, 0.2), (v - 0.8) / 0.2); 
    // Bright peak
    //col = vec3(1.0, 0.5, 0.8);
  }

  float glow = pow(v, 2.0);
  col += vec3(glow * 0.5, glow * 0.2, glow * 0.4);

  // Subtle pulsation at high stress
  float pulse = sin(uTime * 3.0 + v * 15.0) * 0.1 * v;
  col += vec3(pulse * 0.3);

  // Vignette
  vec2 ctr = vUv - 0.5;
  float vignette = smoothstep(0.8, 0.2, length(ctr));
  col *= mix(1.0, vignette, 0.4);

  gl_FragColor = vec4(col, 1.0);
}

