import { hashString } from './rules.js';

export const MATERIALS = {
  stone: { friction: 0.90, restitution: 0.10, viscosity: 0.05, stain: 0.18 },
  mud:   { friction: 0.56, restitution: 0.02, viscosity: 0.82, stain: 0.72 },
  water: { friction: 0.74, restitution: 0.00, viscosity: 0.45, stain: 0.32 },
  moss:  { friction: 0.70, restitution: 0.03, viscosity: 0.18, stain: 0.48 },
  ash:   { friction: 0.78, restitution: 0.04, viscosity: 0.12, stain: 0.62 }
};

const MATERIAL_KEYS = Object.keys(MATERIALS);

function clamp01(v) { return Math.max(0, Math.min(1, v)); }

export function materialFor(seed, gx, gy) {
  const n = hashString(`${seed}:${gx}:${gy}`);
  return MATERIAL_KEYS[n % MATERIAL_KEYS.length];
}

export function createReactiveField({ width = 900, height = 480, cellSize = 20, seed = 1 } = {}) {
  const cols = Math.ceil(width / cellSize);
  const rows = Math.ceil(height / cellSize);
  const cells = Array.from({ length: cols * rows }, (_, index) => {
    const gx = index % cols, gy = Math.floor(index / cols);
    const material = materialFor(seed, gx, gy);
    const h = (hashString(`height:${seed}:${gx}:${gy}`) % 1000) / 1000;
    return {
      gx, gy, material,
      height: h,
      ink: 0,
      moisture: material === 'water' ? 0.9 : material === 'mud' ? 0.65 : 0.08,
      deformation: 0,
      heat: 0
    };
  });
  return { width, height, cellSize, cols, rows, seed, revision: 0, cells };
}

export function fieldIndex(field, x, y) {
  const gx = Math.max(0, Math.min(field.cols - 1, Math.floor(x / field.cellSize)));
  const gy = Math.max(0, Math.min(field.rows - 1, Math.floor(y / field.cellSize)));
  return gy * field.cols + gx;
}

export function sampleField(field, x, y) {
  return field.cells[fieldIndex(field, x, y)];
}

export function depositReaction(field, { x, y, impulse = 0.25, ink = 0.35, heat = 0, radius = 1 } = {}) {
  const center = sampleField(field, x, y);
  const next = { ...field, cells: field.cells.map(c => ({ ...c })), revision: field.revision + 1 };
  for (let oy = -radius; oy <= radius; oy++) {
    for (let ox = -radius; ox <= radius; ox++) {
      const gx = center.gx + ox, gy = center.gy + oy;
      if (gx < 0 || gy < 0 || gx >= next.cols || gy >= next.rows) continue;
      const idx = gy * next.cols + gx;
      const d = Math.hypot(ox, oy);
      const falloff = Math.max(0, 1 - d / (radius + 0.8));
      const cell = next.cells[idx];
      cell.ink = clamp01(cell.ink + ink * falloff);
      cell.deformation = clamp01(cell.deformation + impulse * falloff);
      cell.heat = clamp01(cell.heat + heat * falloff);
      cell.moisture = clamp01(cell.moisture + ink * 0.08 * falloff);
    }
  }
  return next;
}

export function stepReactiveField(field, dt = 1/60) {
  const nextCells = field.cells.map((cell, i) => {
    const x = i % field.cols, y = Math.floor(i / field.cols);
    let neighborInk = 0, count = 0;
    const neighbors = [[-1,0],[1,0],[0,-1],[0,1]];
    for (const [dx,dy] of neighbors) {
      const nx=x+dx, ny=y+dy;
      if(nx<0||ny<0||nx>=field.cols||ny>=field.rows) continue;
      neighborInk += field.cells[ny*field.cols+nx].ink; count++;
    }
    const avg = count ? neighborInk / count : cell.ink;
    const diffusion = (avg - cell.ink) * Math.min(0.35, dt * 2.1);
    return {
      ...cell,
      ink: clamp01((cell.ink + diffusion) * Math.max(0, 1 - dt * 0.035)),
      deformation: clamp01(cell.deformation * Math.max(0, 1 - dt * 0.015)),
      heat: clamp01(cell.heat * Math.max(0, 1 - dt * 0.12)),
      moisture: clamp01(cell.moisture * Math.max(0.15, 1 - dt * 0.004))
    };
  });
  return { ...field, cells: nextCells };
}

export function contactResponse(field, x, y, speed = 1, altitude = 0) {
  const cell = sampleField(field, x, y);
  const mat = MATERIALS[cell.material] || MATERIALS.stone;
  const grounded = altitude <= 2;
  const friction = grounded ? Math.max(0.28, mat.friction - cell.moisture * 0.12 - cell.ink * 0.08) : 1;
  const footprint = grounded ? Math.min(0.5, 0.035 + speed * 0.02 + mat.stain * 0.05) : 0;
  return { material: cell.material, friction, footprint, viscosity: mat.viscosity, grounded };
}

export function serializeFieldPatch(field, cellIndices) {
  const unique = [...new Set(cellIndices)].filter(i => i >= 0 && i < field.cells.length).sort((a,b)=>a-b);
  return {
    kind: 'reactive-field-patch',
    seed: field.seed,
    revision: field.revision,
    cells: unique.map(i => ({ index:i, ...field.cells[i] }))
  };
}

export function applyFieldPatch(field, patch) {
  if (!patch || patch.kind !== 'reactive-field-patch' || patch.seed !== field.seed) return field;
  const cells = field.cells.map(c => ({ ...c }));
  for (const incoming of patch.cells || []) {
    if (!Number.isInteger(incoming.index) || incoming.index < 0 || incoming.index >= cells.length) continue;
    const current = cells[incoming.index];
    // Merge reactive media conservatively: strongest visible reaction wins, then decays locally.
    cells[incoming.index] = {
      ...current,
      ink: Math.max(current.ink, incoming.ink || 0),
      moisture: Math.max(current.moisture, incoming.moisture || 0),
      deformation: Math.max(current.deformation, incoming.deformation || 0),
      heat: Math.max(current.heat, incoming.heat || 0)
    };
  }
  return { ...field, cells, revision: Math.max(field.revision, patch.revision || 0) };
}
