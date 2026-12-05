// PICO Spatial Gate — Deterministic 3D Geofence & OPEG/1 Spatial Action Verifier.
// Zero dependencies — runs identically in Node.js 22+, GitHub Pages, and Android/PICO WebView.

export const SAFE_BOUNDS = Object.freeze({
  minX: -2.5, maxX: 2.5,
  minY: 0.2,  maxY: 2.4,
  minZ: -2.5, maxZ: 2.5,
});

export const SPATIAL_PANELS = Object.freeze([
  { id: 'panel-telemetry', label: 'Telemetry HUD', x: -1.1, y: 1.45, z: -1.6, privileged: false },
  { id: 'panel-deploy',    label: 'Mission Queue', x: 0.0,  y: 1.50, z: -1.8, privileged: false },
  { id: 'panel-override',  label: 'Actuator Override', x: 1.1, y: 1.45, z: -1.6, privileged: true },
  { id: 'panel-audit',     label: 'Receipt Ledger', x: 0.0, y: 0.95, z: -1.5, privileged: false },
]);

export function evaluateSpatialAction({ panelId, x, y, z, twoHandConfirmed = false, pinnedKey = '' }) {
  const violations = [];

  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
    violations.push('Non-finite 3D pose coordinate (NaN/Infinity rejected fail-closed)');
  } else {
    if (x < SAFE_BOUNDS.minX || x > SAFE_BOUNDS.maxX) violations.push(`X=${x}m outside safe geofence [${SAFE_BOUNDS.minX}, ${SAFE_BOUNDS.maxX}]`);
    if (y < SAFE_BOUNDS.minY || y > SAFE_BOUNDS.maxY) violations.push(`Y=${y}m outside safe geofence [${SAFE_BOUNDS.minY}, ${SAFE_BOUNDS.maxY}]`);
    if (z < SAFE_BOUNDS.minZ || z > SAFE_BOUNDS.maxZ) violations.push(`Z=${z}m outside safe geofence [${SAFE_BOUNDS.minZ}, ${SAFE_BOUNDS.maxZ}]`);
  }

  const panel = SPATIAL_PANELS.find((p) => p.id === panelId);
  if (!panel) {
    violations.push(`Unknown spatial target panel: ${String(panelId)}`);
  } else if (panel.privileged) {
    if (!twoHandConfirmed) {
      violations.push(`Privileged target ${panel.id} requires two-hand pinch confirmation`);
    }
    if (!/^[0-9a-f]{64}$/i.test(String(pinnedKey || ''))) {
      violations.push(`Privileged target ${panel.id} requires a 64-hex pinned Ed25519 key`);
    }
  }

  const ok = violations.length === 0;
  return {
    ok,
    gate: ok ? 'PASS' : 'BLOCKED',
    panelId: panel ? panel.id : String(panelId),
    privileged: Boolean(panel?.privileged),
    pose: { x, y, z },
    violations,
  };
}

export function project3D(pt, yawRad, pitchRad, width, height, fov = 340) {
  const cy = Math.cos(yawRad), sy = Math.sin(yawRad);
  const cp = Math.cos(pitchRad), sp = Math.sin(pitchRad);

  const x1 = pt.x * cy - pt.z * sy;
  const z1 = pt.x * sy + pt.z * cy;
  const y2 = pt.y * cp - z1 * sp;
  const z2 = pt.y * sp + z1 * cp + 3.4;

  const scale = fov / Math.max(0.4, z2);
  return {
    sx: width / 2 + x1 * scale,
    sy: height / 2 - (y2 - 1.2) * scale,
    depth: z2,
    scale,
  };
}
