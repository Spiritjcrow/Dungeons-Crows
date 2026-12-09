const POST_VS = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(
    (gl_VertexID == 1 || gl_VertexID == 2) ? 3.0 : -1.0,
    gl_VertexID >= 2 ? 3.0 : -1.0
  );
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const POST_FS = `#version 300 es
precision highp float;

in vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uTime;
uniform float uIntensity;
uniform float uSegments;
uniform float uWarp;
uniform float uSpiral;
uniform float uChroma;
uniform float uPhase;
uniform float uSeed;
uniform float uClarityRadius;
out vec4 outColor;

const float PI = 3.141592653589793;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345 + uSeed * 7.1);
  return fract(p.x * p.y);
}

float fractalInk(vec2 p) {
  vec2 z = p;
  float acc = 0.0;
  float amp = 0.58;
  mat2 r = mat2(0.82, -0.57, 0.57, 0.82);
  for (int i = 0; i < 5; i++) {
    z = abs(z) / max(dot(z,z), 0.14) - vec2(0.72 + uSeed * 0.12, 0.64);
    z = r * z;
    acc += amp * exp(-1.75 * abs(length(z) - (0.58 + float(i) * 0.025)));
    amp *= 0.56;
  }
  return clamp(acc, 0.0, 1.0);
}

vec2 kaleido(vec2 p, float segments) {
  float r = length(p);
  float a = atan(p.y, p.x);
  float sector = 2.0 * PI / max(3.0, segments);
  a = mod(a + 0.5 * sector, sector) - 0.5 * sector;
  a = abs(a);
  return vec2(cos(a), sin(a)) * r;
}

vec3 sampleScene(vec2 uv) {
  return texture(uScene, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
}

void main() {
  vec2 uv = vUv;
  vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
  vec2 p = (uv * 2.0 - 1.0) * aspect;

  float distCenter = length(p);
  float safeCenter = 1.0 - smoothstep(
    uClarityRadius,
    uClarityRadius + 0.28,
    distCenter
  );

  float edgeMask = smoothstep(0.05, 0.36, distCenter);
  float effective = uIntensity * edgeMask * (1.0 - safeCenter * 0.86);

  vec2 kp = kaleido(p, uSegments);
  float ink = fractalInk(kp * (1.42 + 0.18 * sin(uPhase * 0.7)));

  float ang = uSpiral * effective * (0.8 + ink * 1.6);
  float ca = cos(ang), sa = sin(ang);
  mat2 rot = mat2(ca, -sa, sa, ca);
  vec2 warped = rot * kp;

  vec2 flow = vec2(
    sin(warped.y * 5.2 + uPhase * 1.7),
    cos(warped.x * 4.4 - uPhase * 1.3)
  );
  warped += flow * uWarp * effective * (0.06 + ink * 0.13);

  vec2 warpedUv = (warped / aspect + 1.0) * 0.5;
  vec2 finalUv = mix(uv, warpedUv, effective);

  vec2 chromaVec = normalize(p + vec2(0.0001)) * uChroma * effective;
  vec3 sceneBase = sampleScene(finalUv);
  vec3 chromaScene = vec3(
    sampleScene(finalUv + chromaVec).r,
    sceneBase.g,
    sampleScene(finalUv - chromaVec).b
  );

  float lines = smoothstep(0.72, 0.95, ink);
  vec3 inkTint = vec3(0.20, 0.12, 0.28) * lines * effective * 0.55;
  vec3 color = mix(sceneBase, chromaScene, min(0.58, effective * 0.7));
  color += inkTint;

  // Readability guardrails: retain luminance structure and avoid flash-amplitude spikes.
  float sourceLum = dot(sceneBase, vec3(0.2126,0.7152,0.0722));
  float outLum = max(0.02, dot(color, vec3(0.2126,0.7152,0.0722)));
  float lumRatio = clamp(sourceLum / outLum, 0.72, 1.30);
  color *= mix(1.0, lumRatio, 0.48 * effective);

  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

function makeShader(gl, type, source) {
  const s = gl.createShader(type);
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(`Fractal shader compile failed: ${log}`);
  }
  return s;
}

function makeProgram(gl, vs, fs) {
  const p = gl.createProgram();
  const v = makeShader(gl, gl.VERTEX_SHADER, vs);
  const f = makeShader(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p);
    gl.deleteProgram(p);
    throw new Error(`Fractal program link failed: ${log}`);
  }
  return p;
}

export class FractalPostProcessor {
  constructor(gl) {
    this.gl = gl;
    this.program = makeProgram(gl, POST_VS, POST_FS);
    this.vao = gl.createVertexArray();
    this.texture = gl.createTexture();
    this.fbo = gl.createFramebuffer();
    this.depth = gl.createRenderbuffer();
    this.width = 0;
    this.height = 0;

    this.u = {};
    for (const name of [
      "uScene","uResolution","uTime","uIntensity","uSegments","uWarp","uSpiral",
      "uChroma","uPhase","uSeed","uClarityRadius"
    ]) this.u[name] = gl.getUniformLocation(this.program, name);
  }

  resize(width, height) {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    const gl = this.gl;

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, width, height);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`Fractal framebuffer incomplete: 0x${status.toString(16)}`);
    }
  }

  begin(width, height) {
    this.resize(width, height);
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, width, height);
  }

  end(uniforms, timeSeconds) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.u.uScene, 0);
    gl.uniform2f(this.u.uResolution, this.width, this.height);
    gl.uniform1f(this.u.uTime, timeSeconds);
    gl.uniform1f(this.u.uIntensity, uniforms?.intensity || 0);
    gl.uniform1f(this.u.uSegments, uniforms?.segments || 8);
    gl.uniform1f(this.u.uWarp, uniforms?.warp || 0);
    gl.uniform1f(this.u.uSpiral, uniforms?.spiral || 0);
    gl.uniform1f(this.u.uChroma, uniforms?.chroma || 0);
    gl.uniform1f(this.u.uPhase, uniforms?.phase || 0);
    gl.uniform1f(this.u.uSeed, uniforms?.seed || 0);
    gl.uniform1f(this.u.uClarityRadius, uniforms?.clarityRadius || 0.32);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteFramebuffer(this.fbo);
    gl.deleteRenderbuffer(this.depth);
    gl.deleteTexture(this.texture);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
