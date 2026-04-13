/**
 * Block Wire — grid builder drag demo
 * Change GRID_SIZE to resize the board (CSS variable --grid-size is synced).
 */

const GRID_SIZE = 9;

const BLOCK_TYPES = [
  { id: "cube", label: "Power — tap on grid to send surge", className: "cube" },
  { id: "wire", label: "Wire — carries power to touching wires", className: "wire" },
  {
    id: "dirWire",
    label: "Directed wire — tap to rotate; surge follows the arrow",
    className: "dir-wire",
  },
  { id: "bulb", label: "Bulb — glows when a surge passes nearby", className: "bulb" },
  {
    id: "dirPulse",
    label:
      "Pulse director — directed wire; surge arms 1s pulses (tap: rotate / off / on). Orange",
    className: "dir-pulse",
  },
];

const POWER_TYPE = "cube";
const WIRE_TYPE = "wire";
const DIR_WIRE_TYPE = "dirWire";
const BULB_TYPE = "bulb";
const DIR_PULSE_TYPE = "dirPulse";

/** Arrow points this way for exit: 0=E, 1=S, 2=W, 3=N (clockwise from east). */
const DIR_E = 0;
const DIR_S = 1;
const DIR_W = 2;
const DIR_N = 3;

/** Dwell time (z): surge stays on a block this long before forwarding. */
const SURGE_DWELL_MS = 400;
/** Single “active” visual per type (y / u) — overlapping surges extend with max(deadline). */
const WIRE_SURGE_ACTIVE_MS = 1000;
const DIR_WIRE_SURGE_ACTIVE_MS = 1000;
const DIR_PULSE_SURGE_ACTIVE_MS = 1000;
const BULB_SURGE_ACTIVE_MS = 3000;
/** Interval between auto-emitted surges once armed (ms). */
const DIR_PULSE_INTERVAL_MS = 1000;
/** Legacy CSS var for any future pulse animation length. */
const SURGE_WAVE_TOTAL_MS = 720;
const DRAG_THRESHOLD_PX = 8;

/** Inline SVG icons (cartoon style). Cube: hand right + electricity. */
// Font Awesome Free 6 — "hand-point-right" (solid). License: https://fontawesome.com/license/free
const SVG_HAND_RIGHT = `<svg class="block-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="M480 96c17.7 0 32 14.3 32 32s-14.3 32-32 32l-208 0 0-64 208 0zM320 288c17.7 0 32 14.3 32 32s-14.3 32-32 32l-64 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l64 0zm64-64c0 17.7-14.3 32-32 32l-48 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l48 0c17.7 0 32 14.3 32 32zM288 384c17.7 0 32 14.3 32 32s-14.3 32-32 32l-64 0c-17.7 0-32-14.3-32-32s14.3-32 32-32l64 0zm-88-96l.6 0c-5.4 9.4-8.6 20.3-8.6 32c0 13.2 4 25.4 10.8 35.6C177.9 364.3 160 388.1 160 416c0 11.7 3.1 22.6 8.6 32l-8.6 0C71.6 448 0 376.4 0 288l0-61.7c0-42.4 16.9-83.1 46.9-113.1l11.6-11.6C82.5 77.5 115.1 64 149 64l27 0c35.3 0 64 28.7 64 64l0 88c0 22.1-17.9 40-40 40s-40-17.9-40-40l0-56c0-8.8-7.2-16-16-16s-16 7.2-16 16l0 56c0 39.8 32.2 72 72 72z"/></svg>`;

const SVG_BOLT = `<svg class="block-icon-svg" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M19 2 9 18h7l-3 12 13-20h-8l1-8z"/></svg>`;

/** Insulated cable / conductor (cartoon wire). */
const SVG_WIRE = `<svg class="block-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16c3-6 7-6 10 0s7 6 10 0 7-6 10 0" opacity="0.55" stroke-width="3"/><path d="M4 16c3-6 7-6 10 0s7 6 10 0 7-6 10 0"/><circle cx="4" cy="16" r="2" fill="currentColor" stroke="none"/><circle cx="28" cy="16" r="2" fill="currentColor" stroke="none"/></svg>`;

/** Arrow points east by default; `.dir-wire-arrow-wrap` uses `--dir` (0–3) for 90° steps CW. */
const SVG_DIR_WIRE = `<span class="dir-wire-arrow-wrap" style="--dir:0"><svg class="block-icon-svg dir-wire-arrow" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M5 15h12l-3.5-4 1.4-1.4L22 16l-7.1 6.4-1.4-1.4 3.5-4H5v-2z"/></svg></span>`;

// Font Awesome Free 6 — "lightbulb" (solid). License: https://fontawesome.com/license/free
const SVG_BULB = `<svg class="block-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 384 512" aria-hidden="true"><path fill="currentColor" d="M272 384c9.6-31.9 29.5-59.1 49.2-86.2c0 0 0 0 0 0c5.2-7.1 10.4-14.2 15.4-21.4c19.8-28.5 31.4-63 31.4-100.3C368 78.8 289.2 0 192 0S16 78.8 16 176c0 37.3 11.6 71.9 31.4 100.3c5 7.2 10.2 14.3 15.4 21.4c0 0 0 0 0 0c19.8 27.1 39.7 54.4 49.2 86.2l160 0zM192 512c44.2 0 80-35.8 80-80l0-16-160 0 0 16c0 44.2 35.8 80 80 80zM112 176c0 8.8-7.2 16-16 16s-16-7.2-16-16c0-61.9 50.1-112 112-112c8.8 0 16 7.2 16 16s-7.2 16-16 16c-44.2 0-80 35.8-80 80z"/></svg>`;

/** Static light-switch art (does not animate). */
const SVG_LIGHT_SWITCH = `<svg class="block-icon-svg dir-pulse-switch-icon" viewBox="0 0 28 32" aria-hidden="true" fill="currentColor"><path opacity="0.4" d="M10 4h8c1.1 0 2 .9 2 2v20c0 1.1-.9 2-2 2h-8c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><ellipse cx="14" cy="12" rx="3" ry="4.5"/></svg>`;

/**
 * @param {string} typeId
 * @returns {string}
 */
function blockIconsMarkup(typeId) {
  switch (typeId) {
    case "cube":
      return `<span class="block-icons block-icons--dual">${SVG_HAND_RIGHT}${SVG_BOLT}</span>`;
    case "wire":
      return `<span class="block-icons">${SVG_WIRE}</span>`;
    case "dirWire":
      return `<span class="block-icons">${SVG_DIR_WIRE}</span>`;
    case "dirPulse":
      return `<span class="block-icons block-icons--dir-pulse"><span class="dir-pulse-arrow-slot">${SVG_DIR_WIRE}</span>${SVG_LIGHT_SWITCH}</span>`;
    case "bulb":
      return `<span class="block-icons">${SVG_BULB}</span>`;
    default:
      return `<span class="block-icons">${SVG_WIRE}</span>`;
  }
}

/** @type {Map<string, { id: string, typeId: string, col: number, row: number, arrowDir?: number, dirActive?: boolean, tapCount?: number, pulseTimerId?: ReturnType<typeof setInterval> | null }>} */
const blocks = new Map();
let nextId = 1;

/**
 * @param {number} col
 * @param {number} row
 * @returns {{ id: string, typeId: string, col: number, row: number } | null}
 */
function blockAt(col, row) {
  for (const b of blocks.values()) {
    if (b.col === col && b.row === row) return b;
  }
  return null;
}

const NEIGHBOR_DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

/** Directed routing: dir wire, or pulse block when switched on. */
function isDirWireLikeForFlow(b) {
  return b.typeId === DIR_WIRE_TYPE || (b.typeId === DIR_PULSE_TYPE && b.dirActive === true);
}

/** Pulse block when off: solid (no surge through). */
function isDirPulseWall(b) {
  return b.typeId === DIR_PULSE_TYPE && !b.dirActive;
}

/**
 * @param {{ typeId: string, dirActive?: boolean }} b
 */
function isConductingBlock(b) {
  if (b.typeId === WIRE_TYPE) return true;
  if (b.typeId === DIR_WIRE_TYPE) return true;
  if (b.typeId === DIR_PULSE_TYPE) return b.dirActive === true;
  return false;
}

/**
 * Direction from (fc,fr) toward (tc,tr); 0=E,1=S,2=W,3=N. Orthogonal neighbors only.
 */
function dirFromTo(fc, fr, tc, tr) {
  if (tc > fc) return DIR_E;
  if (tr > fr) return DIR_S;
  if (tc < fc) return DIR_W;
  if (tr < fr) return DIR_N;
  return DIR_E;
}

/**
 * @param {number} d
 */
function oppositeDir(d) {
  return (d + 2) % 4;
}

const powerFlowStub = { typeId: POWER_TYPE };

/**
 * Directed tile: surge may enter only from the side opposite the arrow (exit).
 * `dirFromTileTowardSource` = direction from the directed cell toward the neighbor sending surge.
 */
function directedWireAcceptsIncoming(exitArrow, dirFromTileTowardSource) {
  return dirFromTileTowardSource === oppositeDir(exitArrow);
}

/**
 * Surge may propagate from `fromB` to adjacent `toB` (step direction `dirFromTo(from,to)`).
 * @param {{ typeId: string, arrowDir?: number }} fromB
 * @param {{ typeId: string, arrowDir?: number }} toB
 * @param {number} fc
 * @param {number} fr
 * @param {number} tc
 * @param {number} tr
 */
function canSurgeFlowFromTo(fromB, toB, fc, fr, tc, tr) {
  if (isDirPulseWall(fromB)) return false;

  /** Inactive pulse director still receives surges from the back (arrow entry side) for toggle-on logic. */
  if (toB.typeId === DIR_PULSE_TYPE && !toB.dirActive) {
    const activeAs = { ...toB, dirActive: true };
    return canSurgeFlowFromTo(fromB, activeAs, fc, fr, tc, tr);
  }

  const d = dirFromTo(fc, fr, tc, tr);
  const dBack = oppositeDir(d);

  if (toB.typeId === BULB_TYPE) {
    if (fromB.typeId === POWER_TYPE) return true;
    if (fromB.typeId === WIRE_TYPE) return true;
    if (isDirWireLikeForFlow(fromB)) return (fromB.arrowDir ?? 0) === d;
    return false;
  }

  if (toB.typeId === POWER_TYPE) {
    if (fromB.typeId === WIRE_TYPE) return true;
    if (isDirWireLikeForFlow(fromB)) return (fromB.arrowDir ?? 0) === d;
    return false;
  }

  if (fromB.typeId === POWER_TYPE) {
    if (toB.typeId === WIRE_TYPE) return true;
    if (isDirWireLikeForFlow(toB)) {
      return directedWireAcceptsIncoming(toB.arrowDir ?? 0, dBack);
    }
    return false;
  }

  if (fromB.typeId === WIRE_TYPE) {
    if (toB.typeId === WIRE_TYPE) return true;
    if (isDirWireLikeForFlow(toB)) {
      return directedWireAcceptsIncoming(toB.arrowDir ?? 0, dBack);
    }
    return false;
  }

  if (isDirWireLikeForFlow(fromB)) {
    if ((fromB.arrowDir ?? 0) !== d) return false;
    if (toB.typeId === WIRE_TYPE) return true;
    if (isDirWireLikeForFlow(toB)) {
      return directedWireAcceptsIncoming(toB.arrowDir ?? 0, dBack);
    }
    return false;
  }

  return false;
}

const gridEl = document.getElementById("grid");
const paletteListEl = document.getElementById("palette-list");
const dragLayerEl = document.getElementById("drag-layer");

let nextSurgeId = 1;

/** @type {Map<string, number>} blockId → performance.now() deadline for “active” visual */
const blockSurgeActiveUntil = new Map();
/** @type {Map<string, ReturnType<typeof setTimeout>>} */
const blockSurgeOffTimers = new Map();

/**
 * @typedef {{ surgeId: string, sourceId: string, fromBlockId: string, fromDir: number }} SurgePayload
 */

/**
 * @param {string} typeId
 */
function surgeActiveMsForType(typeId) {
  switch (typeId) {
    case WIRE_TYPE:
      return WIRE_SURGE_ACTIVE_MS;
    case DIR_WIRE_TYPE:
      return DIR_WIRE_SURGE_ACTIVE_MS;
    case DIR_PULSE_TYPE:
      return DIR_PULSE_SURGE_ACTIVE_MS;
    case BULB_TYPE:
      return BULB_SURGE_ACTIVE_MS;
    default:
      return 0;
  }
}

/**
 * Extends single “active” state: active until max(previous deadline, now + hold).
 * @param {string} blockId
 */
function extendBlockSurgeActive(blockId) {
  const b = blocks.get(blockId);
  if (!b) return;
  const addMs = surgeActiveMsForType(b.typeId);
  if (addMs <= 0) return;

  const now = performance.now();
  const prev = blockSurgeActiveUntil.get(blockId) || 0;
  const until = Math.max(prev, now + addMs);
  blockSurgeActiveUntil.set(blockId, until);

  const el = gridEl.querySelector(`[data-block-id="${blockId}"]`);
  if (el instanceof HTMLElement) el.classList.add("is-surge-active");

  const oldT = blockSurgeOffTimers.get(blockId);
  if (oldT != null) window.clearTimeout(oldT);

  const delay = Math.max(0, until - performance.now());
  const t = window.setTimeout(() => {
    blockSurgeOffTimers.delete(blockId);
    if (blockSurgeActiveUntil.get(blockId) == null) return;
    blockSurgeActiveUntil.delete(blockId);
    gridEl.querySelector(`[data-block-id="${blockId}"]`)?.classList.remove("is-surge-active");
  }, delay);
  blockSurgeOffTimers.set(blockId, t);
}

/**
 * @param {string} sourceId
 * @param {string} fromBlockId
 * @param {number} fromDir direction from the **receiving** cell toward the block the surge came from
 * @returns {SurgePayload}
 */
function makeSurgePayload(sourceId, fromBlockId, fromDir) {
  return {
    surgeId: `s${nextSurgeId++}`,
    sourceId,
    fromBlockId,
    fromDir,
  };
}

/**
 * @param {string} targetBlockId
 * @param {number} delayMs
 * @param {SurgePayload} surge
 */
function scheduleSurgeArrive(targetBlockId, delayMs, surge) {
  window.setTimeout(() => {
    handleSurgeArrive(targetBlockId, surge);
  }, delayMs);
}

/**
 * @param {string} blockId
 */
function stopPulseEmitter(blockId) {
  const b = blocks.get(blockId);
  if (b && b.pulseTimerId != null) {
    window.clearInterval(b.pulseTimerId);
    b.pulseTimerId = null;
  }
  syncPulseEmittingDom(blockId, false);
}

/**
 * @param {string} blockId
 * @param {boolean} emitting
 */
function syncPulseEmittingDom(blockId, emitting) {
  const el = gridEl.querySelector(`[data-block-id="${blockId}"]`);
  if (!(el instanceof HTMLElement)) return;
  el.classList.toggle("is-pulse-emitting", emitting);
}

/**
 * Emit one surge along the arrow (same as forwarding); source is this block.
 * @param {string} blockId
 */
function emitPulseOnce(blockId) {
  const b = blocks.get(blockId);
  if (!b || b.typeId !== DIR_PULSE_TYPE || !b.dirActive) return;
  const exit = b.arrowDir ?? 0;
  const [dc, dr] = NEIGHBOR_DIRS[exit];
  const n = blockAt(b.col + dc, b.row + dr);
  if (!n || n.typeId === POWER_TYPE) return;
  if (!canSurgeFlowFromTo(b, n, b.col, b.row, n.col, n.row)) return;
  const fromDir = dirFromTo(n.col, n.row, b.col, b.row);
  scheduleSurgeArrive(n.id, 0, makeSurgePayload(blockId, blockId, fromDir));
}

/**
 * First valid surge arms immediate emit + 1s interval; does not re-arm if already running.
 * @param {string} blockId
 */
function tryArmPulseEmitter(blockId) {
  const b = blocks.get(blockId);
  if (!b || b.typeId !== DIR_PULSE_TYPE || !b.dirActive) return;
  if (b.pulseTimerId != null) return;
  emitPulseOnce(blockId);
  syncPulseEmittingDom(blockId, true);
  b.pulseTimerId = window.setInterval(() => {
    const bb = blocks.get(blockId);
    if (!bb || bb.typeId !== DIR_PULSE_TYPE || !bb.dirActive) {
      stopPulseEmitter(blockId);
      return;
    }
    emitPulseOnce(blockId);
  }, DIR_PULSE_INTERVAL_MS);
}

/**
 * @param {string} targetBlockId
 * @param {SurgePayload} surge
 */
function handleSurgeArrive(targetBlockId, surge) {
  const b = blocks.get(targetBlockId);
  const fromB = blocks.get(surge.fromBlockId);
  if (!b || !fromB) return;

  if (b.typeId === POWER_TYPE) return;

  const flowOk =
    fromB.typeId === POWER_TYPE
      ? canSurgeFlowFromTo(powerFlowStub, b, fromB.col, fromB.row, b.col, b.row)
      : canSurgeFlowFromTo(fromB, b, fromB.col, fromB.row, b.col, b.row);
  if (!flowOk) return;

  /**
   * Back-of-arrow surge (normal directed entry): fromDir === oppositeDir(arrow).
   * If pulse interval is running → deactivate and absorb. If not → turn on (does not change tapCount / arrowDir).
   */
  if (b.typeId === DIR_PULSE_TYPE && surge.fromDir === oppositeDir(b.arrowDir ?? 0)) {
    if (b.pulseTimerId != null) {
      b.dirActive = false;
      stopPulseEmitter(b.id);
      syncDirPulseDom(b.id, false);
      return;
    }
    b.dirActive = true;
    syncDirPulseDom(b.id, true);
  }

  if (b.typeId === BULB_TYPE) {
    extendBlockSurgeActive(targetBlockId);
    return;
  }

  if (!isConductingBlock(b)) return;

  const mayRoute =
    b.typeId === WIRE_TYPE ||
    (isDirWireLikeForFlow(b) && directedWireAcceptsIncoming(b.arrowDir ?? 0, surge.fromDir));

  if (mayRoute) {
    extendBlockSurgeActive(targetBlockId);
  }

  if (b.typeId === DIR_PULSE_TYPE && b.dirActive && mayRoute) {
    tryArmPulseEmitter(targetBlockId);
  }

  if (!mayRoute) return;

  const cameFromId = surge.fromBlockId;
  window.setTimeout(() => {
    forwardSurgeFromBlock(targetBlockId, surge.sourceId, cameFromId);
  }, SURGE_DWELL_MS);
}

/**
 * @param {string} blockId block forwarding the surge
 * @param {string} sourceId
 * @param {string} cameFromBlockId block the surge arrived from (wires do not send straight back)
 */
function forwardSurgeFromBlock(blockId, sourceId, cameFromBlockId) {
  const b = blocks.get(blockId);
  if (!b) return;

  if (b.typeId === WIRE_TYPE) {
    for (const [dc, dr] of NEIGHBOR_DIRS) {
      const n = blockAt(b.col + dc, b.row + dr);
      if (!n || n.typeId === POWER_TYPE) continue;
      if (n.id === cameFromBlockId) continue;
      if (!canSurgeFlowFromTo(b, n, b.col, b.row, n.col, n.row)) continue;
      const fromDir = dirFromTo(n.col, n.row, b.col, b.row);
      scheduleSurgeArrive(n.id, 0, makeSurgePayload(sourceId, b.id, fromDir));
    }
    return;
  }

  if (b.typeId === DIR_WIRE_TYPE || b.typeId === DIR_PULSE_TYPE) {
    const exit = b.arrowDir ?? 0;
    const [dc, dr] = NEIGHBOR_DIRS[exit];
    const n = blockAt(b.col + dc, b.row + dr);
    if (!n || n.typeId === POWER_TYPE) return;
    if (!canSurgeFlowFromTo(b, n, b.col, b.row, n.col, n.row)) return;
    const fromDir = dirFromTo(n.col, n.row, b.col, b.row);
    scheduleSurgeArrive(n.id, 0, makeSurgePayload(sourceId, b.id, fromDir));
  }
}

/**
 * Power emits to all four neighbors that accept a handoff; power never forwards returning surges.
 * @param {string} powerBlockId
 */
function emitSurgeFromPower(powerBlockId) {
  const pb = blocks.get(powerBlockId);
  if (!pb || pb.typeId !== POWER_TYPE) return;

  for (const [dc, dr] of NEIGHBOR_DIRS) {
    const n = blockAt(pb.col + dc, pb.row + dr);
    if (!n || n.typeId === POWER_TYPE) continue;
    if (!canSurgeFlowFromTo(powerFlowStub, n, pb.col, pb.row, n.col, n.row)) continue;
    const fromDir = dirFromTo(n.col, n.row, pb.col, pb.row);
    scheduleSurgeArrive(n.id, 0, makeSurgePayload(powerBlockId, powerBlockId, fromDir));
  }
}

function clearSurgeVisualForBlock(blockId) {
  const t = blockSurgeOffTimers.get(blockId);
  if (t != null) {
    window.clearTimeout(t);
    blockSurgeOffTimers.delete(blockId);
  }
  blockSurgeActiveUntil.delete(blockId);
  gridEl.querySelector(`[data-block-id="${blockId}"]`)?.classList.remove("is-surge-active");
}

document.documentElement.style.setProperty("--grid-size", String(GRID_SIZE));
document.documentElement.style.setProperty("--wire-surge-duration", `${SURGE_WAVE_TOTAL_MS}ms`);

/** @type {{ kind: 'palette' | 'grid', typeId: string, pointerId: number, ghost: HTMLElement, grabOffsetX: number, grabOffsetY: number, blockId?: string, originCol?: number, originRow?: number } | null} */
let dragState = null;

/** @type {((e: PointerEvent) => void) | null} */
let boundMove = null;
/** @type {((e: PointerEvent) => void) | null} */
let boundUp = null;
/** @type {((e: PointerEvent) => void) | null} */
let boundCancel = null;

function removeDragDocumentListeners() {
  if (boundMove) document.removeEventListener("pointermove", boundMove);
  if (boundUp) document.removeEventListener("pointerup", boundUp);
  if (boundCancel) document.removeEventListener("pointercancel", boundCancel);
  boundMove = null;
  boundUp = null;
  boundCancel = null;
}

function addDragDocumentListeners() {
  removeDragDocumentListeners();
  boundMove = (e) => onWindowPointerMove(e);
  boundUp = (e) => {
    if (dragState && e.pointerId === dragState.pointerId) {
      onWindowPointerUp(e);
      removeDragDocumentListeners();
    }
  };
  boundCancel = (e) => {
    if (dragState && e.pointerId === dragState.pointerId) {
      onWindowPointerCancel(e);
      removeDragDocumentListeners();
    }
  };
  document.addEventListener("pointermove", boundMove);
  document.addEventListener("pointerup", boundUp);
  document.addEventListener("pointercancel", boundCancel);
}

const cellHighlightEl = document.createElement("div");
cellHighlightEl.className = "grid-cell-highlight";
gridEl.appendChild(cellHighlightEl);

function typeMeta(typeId) {
  return BLOCK_TYPES.find((t) => t.id === typeId) || BLOCK_TYPES[0];
}

function syncGridBackground() {
  gridEl.style.backgroundSize = `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`;
}

function getGridRect() {
  return gridEl.getBoundingClientRect();
}

/**
 * @param {number} clientX
 * @param {number} clientY
 * @returns {{ col: number, row: number } | null}
 */
function pointerToCell(clientX, clientY) {
  const r = getGridRect();
  if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) {
    return null;
  }
  const x = clientX - r.left;
  const y = clientY - r.top;
  const cellW = r.width / GRID_SIZE;
  const cellH = r.height / GRID_SIZE;
  const col = Math.floor(x / cellW);
  const row = Math.floor(y / cellH);
  if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;
  return { col, row };
}

function isOccupied(col, row, exceptId) {
  for (const b of blocks.values()) {
    if (b.id === exceptId) continue;
    if (b.col === col && b.row === row) return true;
  }
  return false;
}

function setHighlightCell(col, row) {
  if (col == null || row == null) {
    cellHighlightEl.classList.remove("is-visible");
    return;
  }
  const pct = 100 / GRID_SIZE;
  cellHighlightEl.style.left = `${col * pct}%`;
  cellHighlightEl.style.top = `${row * pct}%`;
  cellHighlightEl.style.width = `${pct}%`;
  cellHighlightEl.style.height = `${pct}%`;
  cellHighlightEl.classList.add("is-visible");
}

function clearHighlight() {
  cellHighlightEl.classList.remove("is-visible");
}

/**
 * @param {string} typeId
 * @param {number} col
 * @param {number} row
 */
function syncDirWireArrowDom(blockId, arrowDir) {
  const el = gridEl.querySelector(`[data-block-id="${blockId}"]`);
  el?.querySelector(".dir-wire-arrow-wrap")?.style.setProperty("--dir", String(arrowDir ?? 0));
}

/**
 * @param {{ id: string, arrowDir?: number }} b
 */
function rotateDirWire(b) {
  b.arrowDir = ((b.arrowDir ?? 0) + 1) % 4;
  syncDirWireArrowDom(b.id, b.arrowDir);
}

/**
 * Tap cycle: rotate → deactivate → activate → …
 * @param {{ id: string, arrowDir?: number, dirActive?: boolean, tapCount?: number }} b
 */
function applyDirPulseTap(b) {
  b.tapCount = (b.tapCount ?? 0) + 1;
  const r = (b.tapCount - 1) % 3;
  if (r === 0) {
    b.arrowDir = ((b.arrowDir ?? 0) + 1) % 4;
    syncDirWireArrowDom(b.id, b.arrowDir);
  } else if (r === 1) {
    b.dirActive = false;
    stopPulseEmitter(b.id);
  } else {
    b.dirActive = true;
  }
  syncDirPulseDom(b.id, b.dirActive === true);
}

/**
 * @param {string} blockId
 * @param {boolean} active
 */
function syncDirPulseDom(blockId, active) {
  const el = gridEl.querySelector(`[data-block-id="${blockId}"]`);
  if (!(el instanceof HTMLElement)) return;
  el.classList.toggle("is-dir-pulse-on", active);
  el.classList.toggle("is-dir-pulse-off", !active);
}

function renderPlacedBlock(typeId, col, row, blockId) {
  const meta = typeMeta(typeId);
  const el = document.createElement("div");
  el.className = `placed-block placed-block--${meta.className}`;
  el.dataset.blockId = blockId;
  el.setAttribute("aria-label", meta.label);
  el.innerHTML = blockIconsMarkup(typeId);
  el.style.width = `${100 / GRID_SIZE}%`;
  el.style.height = `${100 / GRID_SIZE}%`;
  el.style.left = `${(col * 100) / GRID_SIZE}%`;
  el.style.top = `${(row * 100) / GRID_SIZE}%`;
  gridEl.appendChild(el);
  if (typeId === DIR_WIRE_TYPE) {
    const bb = blocks.get(blockId);
    syncDirWireArrowDom(blockId, bb?.arrowDir ?? 0);
  }
  if (typeId === DIR_PULSE_TYPE) {
    const bb = blocks.get(blockId);
    syncDirWireArrowDom(blockId, bb?.arrowDir ?? 0);
    syncDirPulseDom(blockId, bb?.dirActive !== false);
  }
  attachGridInteraction(el, blockId, typeId);
  return el;
}

function updateBlockPosition(blockId, col, row) {
  const b = blocks.get(blockId);
  if (!b) return;
  b.col = col;
  b.row = row;
  const el = gridEl.querySelector(`[data-block-id="${blockId}"]`);
  if (el) {
    el.style.left = `${(col * 100) / GRID_SIZE}%`;
    el.style.top = `${(row * 100) / GRID_SIZE}%`;
  }
}

function removePlacedBlock(blockId) {
  stopPulseEmitter(blockId);
  clearSurgeVisualForBlock(blockId);
  gridEl.querySelector(`[data-block-id="${blockId}"]`)?.remove();
  blocks.delete(blockId);
}

function createGhost(typeId) {
  const meta = typeMeta(typeId);
  const g = document.createElement("div");
  g.className = `drag-ghost drag-ghost--${meta.className}`;
  g.setAttribute("aria-hidden", "true");
  g.innerHTML = blockIconsMarkup(typeId);
  if (typeId === DIR_WIRE_TYPE || typeId === DIR_PULSE_TYPE) {
    g.querySelector(".dir-wire-arrow-wrap")?.style.setProperty("--dir", "0");
  }
  if (typeId === DIR_PULSE_TYPE) {
    g.classList.toggle("is-dir-pulse-on", true);
    g.classList.toggle("is-dir-pulse-off", false);
  }
  const r = getGridRect();
  const approx = Math.min(r.width, r.height) / GRID_SIZE;
  /* Dir-pulse has two icons + rotated arrow — needs a slightly larger ghost than other blocks */
  const size =
    typeId === DIR_PULSE_TYPE ? Math.max(68, Math.round(approx * 1.08)) : Math.max(48, approx);
  g.style.width = `${size}px`;
  g.style.height = `${size}px`;
  dragLayerEl.appendChild(g);
  return g;
}

function positionGhost(ghost, clientX, clientY) {
  ghost.style.left = `${clientX}px`;
  ghost.style.top = `${clientY}px`;
}

/**
 * @param {PointerEvent} e
 */
function onPalettePointerDown(e) {
  if (e.button !== 0) return;
  const item = e.currentTarget;
  if (!(item instanceof HTMLElement)) return;
  const typeId = item.dataset.typeId;
  if (!typeId || dragState) return;

  e.preventDefault();

  const ghost = createGhost(typeId);
  const rect = item.getBoundingClientRect();
  const grabOffsetX = e.clientX - rect.left - rect.width / 2;
  const grabOffsetY = e.clientY - rect.top - rect.height / 2;
  positionGhost(ghost, e.clientX - grabOffsetX, e.clientY - grabOffsetY);

  dragState = {
    kind: "palette",
    typeId,
    pointerId: e.pointerId,
    ghost,
    grabOffsetX,
    grabOffsetY,
  };

  const cell = pointerToCell(e.clientX, e.clientY);
  if (cell) setHighlightCell(cell.col, cell.row);

  addDragDocumentListeners();
}

/**
 * @param {HTMLElement} el
 * @param {PointerEvent} e
 * @param {string} blockId
 * @param {string} typeId
 */
function beginGridDrag(el, e, blockId, typeId) {
  const b = blocks.get(blockId);
  if (!b) return;

  e.preventDefault();

  const ghost = createGhost(typeId);
  const rect = el.getBoundingClientRect();
  const grabOffsetX = e.clientX - rect.left - rect.width / 2;
  const grabOffsetY = e.clientY - rect.top - rect.height / 2;
  positionGhost(ghost, e.clientX - grabOffsetX, e.clientY - grabOffsetY);

  el.style.visibility = "hidden";

  dragState = {
    kind: "grid",
    typeId,
    pointerId: e.pointerId,
    ghost,
    grabOffsetX,
    grabOffsetY,
    blockId,
    originCol: b.col,
    originRow: b.row,
  };

  const cell = pointerToCell(e.clientX, e.clientY);
  if (cell) setHighlightCell(cell.col, cell.row);

  addDragDocumentListeners();
}

/**
 * @param {HTMLElement} el
 * @param {string} blockId
 * @param {string} typeId
 */
function attachGridInteraction(el, blockId, typeId) {
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || dragState) return;

    const b = blocks.get(blockId);
    if (!b) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const pid = e.pointerId;
    let dragStarted = false;

    const cleanup = () => {
      document.removeEventListener("pointermove", onTapMove);
      document.removeEventListener("pointerup", onTapUp);
      document.removeEventListener("pointercancel", onTapUp);
    };

    const onTapMove = (ev) => {
      if (ev.pointerId !== pid) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragStarted && dx * dx + dy * dy > DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
        dragStarted = true;
        cleanup();
        beginGridDrag(el, ev, blockId, typeId);
      }
    };

    const onTapUp = (ev) => {
      if (ev.pointerId !== pid) return;
      cleanup();
      if (!dragStarted && b.typeId === POWER_TYPE) {
        emitSurgeFromPower(b.id);
      } else if (!dragStarted && b.typeId === DIR_WIRE_TYPE) {
        rotateDirWire(b);
      } else if (!dragStarted && b.typeId === DIR_PULSE_TYPE) {
        applyDirPulseTap(b);
      }
    };

    document.addEventListener("pointermove", onTapMove);
    document.addEventListener("pointerup", onTapUp);
    document.addEventListener("pointercancel", onTapUp);
  });
}

/**
 * @param {PointerEvent} e
 */
function onWindowPointerMove(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;

  positionGhost(dragState.ghost, e.clientX - dragState.grabOffsetX, e.clientY - dragState.grabOffsetY);

  const cell = pointerToCell(e.clientX, e.clientY);
  if (cell) {
    const except = dragState.kind === "grid" ? dragState.blockId : undefined;
    const valid = !isOccupied(cell.col, cell.row, except);
    setHighlightCell(cell.col, cell.row);
    cellHighlightEl.style.borderColor = valid ? "var(--frame)" : "#c94a3f";
    cellHighlightEl.style.background = valid ? "" : "rgba(201, 74, 63, 0.25)";
  } else {
    clearHighlight();
    cellHighlightEl.style.borderColor = "";
    cellHighlightEl.style.background = "";
  }
}

/**
 * @param {PointerEvent} e
 */
function onWindowPointerUp(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;

  const state = dragState;
  dragState = null;
  clearHighlight();
  cellHighlightEl.style.borderColor = "";
  cellHighlightEl.style.background = "";

  state.ghost.remove();

  const cell = pointerToCell(e.clientX, e.clientY);

  if (state.kind === "palette") {
    if (!cell || isOccupied(cell.col, cell.row)) return;
    const id = `b${nextId++}`;
    /** @type {{ id: string, typeId: string, col: number, row: number, arrowDir?: number }} */
    const rec = { id, typeId: state.typeId, col: cell.col, row: cell.row };
    if (state.typeId === DIR_WIRE_TYPE) rec.arrowDir = 0;
    if (state.typeId === DIR_PULSE_TYPE) {
      rec.arrowDir = 0;
      rec.dirActive = true;
      rec.tapCount = 0;
      rec.pulseTimerId = null;
    }
    blocks.set(id, rec);
    renderPlacedBlock(state.typeId, cell.col, cell.row, id);
    return;
  }

  if (!cell) {
    removePlacedBlock(state.blockId);
    return;
  }

  const el = gridEl.querySelector(`[data-block-id="${state.blockId}"]`);
  if (el) el.style.visibility = "";

  const except = state.blockId;
  if (isOccupied(cell.col, cell.row, except)) {
    if (state.originCol != null && state.originRow != null) {
      updateBlockPosition(state.blockId, state.originCol, state.originRow);
    }
    return;
  }

  updateBlockPosition(state.blockId, cell.col, cell.row);
}

function onWindowPointerCancel(e) {
  if (!dragState || e.pointerId !== dragState.pointerId) return;

  const state = dragState;
  dragState = null;
  clearHighlight();
  cellHighlightEl.style.borderColor = "";
  cellHighlightEl.style.background = "";
  state.ghost.remove();

  if (state.kind === "grid") {
    const el = gridEl.querySelector(`[data-block-id="${state.blockId}"]`);
    if (el) el.style.visibility = "";
    if (state.originCol != null && state.originRow != null) {
      updateBlockPosition(state.blockId, state.originCol, state.originRow);
    }
  }
}

function buildPalette() {
  for (const t of BLOCK_TYPES) {
    const li = document.createElement("li");
    const btn = document.createElement("div");
    btn.className = `palette-item palette-item--${t.className}`;
    btn.dataset.typeId = t.id;
    btn.setAttribute("aria-label", t.label);
    btn.innerHTML = blockIconsMarkup(t.id);
    if (t.id === DIR_WIRE_TYPE || t.id === DIR_PULSE_TYPE) {
      btn.querySelector(".dir-wire-arrow-wrap")?.style.setProperty("--dir", "0");
    }
    btn.addEventListener("pointerdown", onPalettePointerDown);
    li.appendChild(btn);
    paletteListEl.appendChild(li);
  }
}

function init() {
  syncGridBackground();
  buildPalette();
  window.addEventListener("resize", () => {
    syncGridBackground();
  });
}

init();
