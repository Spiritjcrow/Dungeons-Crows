export function clamp01(v) { return Math.max(0, Math.min(1, v)); }

// Float layout per cell: ink, moisture, deformation, heat.
export function fieldToFloatState(field) {
  const out = new Float32Array(field.cells.length * 4);
  for (let i = 0; i < field.cells.length; i++) {
    const c = field.cells[i];
    const o = i * 4;
    out[o] = c.ink || 0;
    out[o + 1] = c.moisture || 0;
    out[o + 2] = c.deformation || 0;
    out[o + 3] = c.heat || 0;
  }
  return out;
}

export function floatStateToField(field, state) {
  const cells = field.cells.map((c, i) => {
    const o = i * 4;
    return {
      ...c,
      ink: clamp01(state[o] || 0),
      moisture: clamp01(state[o + 1] || 0),
      deformation: clamp01(state[o + 2] || 0),
      heat: clamp01(state[o + 3] || 0)
    };
  });
  return { ...field, cells, revision: (field.revision || 0) + 1 };
}

export function cpuReactiveKernel(field, dt = 1 / 60) {
  const src = fieldToFloatState(field);
  const out = new Float32Array(src.length);
  const cols = field.cols, rows = field.rows;
  for (let i = 0; i < field.cells.length; i++) {
    const x = i % cols, y = Math.floor(i / cols), o = i * 4;
    let sum = 0, count = 0;
    const n = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dx, dy] of n) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      sum += src[(ny * cols + nx) * 4]; count++;
    }
    const ink = src[o];
    const avg = count ? sum / count : ink;
    const diffusion = (avg - ink) * Math.min(0.35, dt * 2.1);
    out[o] = clamp01((ink + diffusion) * Math.max(0, 1 - dt * 0.035));
    out[o + 1] = clamp01(src[o + 1] * Math.max(0.15, 1 - dt * 0.004));
    out[o + 2] = clamp01(src[o + 2] * Math.max(0, 1 - dt * 0.015));
    out[o + 3] = clamp01(src[o + 3] * Math.max(0, 1 - dt * 0.12));
  }
  return floatStateToField(field, out);
}
