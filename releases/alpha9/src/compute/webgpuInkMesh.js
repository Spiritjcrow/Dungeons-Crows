import { fieldToFloatState, floatStateToField } from './reactiveKernel.js';

const SHADER = /* wgsl */ `
struct Params { cols:u32, rows:u32, dt:f32, pad:f32 };
@group(0) @binding(0) var<storage, read> src: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> dst: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> p: Params;

fn inkAt(x:i32, y:i32, fallback:f32) -> f32 {
  if (x < 0 || y < 0 || x >= i32(p.cols) || y >= i32(p.rows)) { return fallback; }
  return src[u32(y) * p.cols + u32(x)].x;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let count = p.cols * p.rows;
  if (idx >= count) { return; }
  let x = i32(idx % p.cols);
  let y = i32(idx / p.cols);
  let c = src[idx];
  var sum = 0.0;
  var n = 0.0;
  if (x > 0) { sum += inkAt(x-1,y,c.x); n += 1.0; }
  if (x+1 < i32(p.cols)) { sum += inkAt(x+1,y,c.x); n += 1.0; }
  if (y > 0) { sum += inkAt(x,y-1,c.x); n += 1.0; }
  if (y+1 < i32(p.rows)) { sum += inkAt(x,y+1,c.x); n += 1.0; }
  let avg = select(c.x, sum / n, n > 0.0);
  let diffusion = (avg - c.x) * min(0.35, p.dt * 2.1);
  let ink = clamp((c.x + diffusion) * max(0.0, 1.0 - p.dt * 0.035), 0.0, 1.0);
  let moisture = clamp(c.y * max(0.15, 1.0 - p.dt * 0.004), 0.0, 1.0);
  let deformation = clamp(c.z * max(0.0, 1.0 - p.dt * 0.015), 0.0, 1.0);
  let heat = clamp(c.w * max(0.0, 1.0 - p.dt * 0.12), 0.0, 1.0);
  dst[idx] = vec4<f32>(ink, moisture, deformation, heat);
}`;

export class WebGPUInkMesh {
  constructor() {
    this.mode = 'webgpu-compute';
    this.device = null;
    this.pipeline = null;
  }

  static supported(scope = globalThis) {
    return !!scope?.navigator?.gpu;
  }

  async init() {
    if (!WebGPUInkMesh.supported()) throw new Error('WebGPU unavailable');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw new Error('No WebGPU adapter');
    this.device = await adapter.requestDevice();
    const module = this.device.createShaderModule({ code: SHADER });
    this.pipeline = this.device.createComputePipeline({
      layout: 'auto',
      compute: { module, entryPoint: 'main' }
    });
    return this;
  }

  async step(field, dt = 1/60) {
    if (!this.device || !this.pipeline) throw new Error('WebGPUInkMesh not initialized');
    const srcData = fieldToFloatState(field);
    const bytes = srcData.byteLength;
    const U = GPUBufferUsage;
    const src = this.device.createBuffer({ size: bytes, usage: U.STORAGE | U.COPY_DST });
    const dst = this.device.createBuffer({ size: bytes, usage: U.STORAGE | U.COPY_SRC });
    const readback = this.device.createBuffer({ size: bytes, usage: U.COPY_DST | U.MAP_READ });
    const params = this.device.createBuffer({ size: 16, usage: U.UNIFORM | U.COPY_DST });
    this.device.queue.writeBuffer(src, 0, srcData);
    const p = new ArrayBuffer(16);
    const dv = new DataView(p);
    dv.setUint32(0, field.cols, true); dv.setUint32(4, field.rows, true); dv.setFloat32(8, dt, true); dv.setFloat32(12, 0, true);
    this.device.queue.writeBuffer(params, 0, p);
    const bind = this.device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding:0, resource:{buffer:src} },
        { binding:1, resource:{buffer:dst} },
        { binding:2, resource:{buffer:params} }
      ]
    });
    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(this.pipeline); pass.setBindGroup(0, bind);
    pass.dispatchWorkgroups(Math.ceil(field.cells.length / 64));
    pass.end(); encoder.copyBufferToBuffer(dst, 0, readback, 0, bytes);
    this.device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const result = new Float32Array(readback.getMappedRange().slice(0));
    readback.unmap();
    src.destroy(); dst.destroy(); readback.destroy(); params.destroy();
    return floatStateToField(field, result);
  }

  dispose() { this.device?.destroy?.(); this.device = null; this.pipeline = null; }
}
