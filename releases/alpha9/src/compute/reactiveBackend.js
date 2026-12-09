import { cpuReactiveKernel } from './reactiveKernel.js';
import { WebGPUInkMesh } from './webgpuInkMesh.js';

class CpuBackend {
  constructor(reason='fallback') { this.mode = `cpu-${reason}`; }
  async init() { return this; }
  async step(field, dt) { return cpuReactiveKernel(field, dt); }
  dispose() {}
}

export async function createReactiveBackend(scope = globalThis) {
  if (WebGPUInkMesh.supported(scope)) {
    try { return await new WebGPUInkMesh().init(); }
    catch (error) { return new CpuBackend(`fallback:${error?.message || 'init-error'}`); }
  }
  return new CpuBackend('fallback:no-webgpu');
}

export { CpuBackend };
