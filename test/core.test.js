import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateSpatialAction, project3D, SPATIAL_PANELS } from '../src/spatial-gate.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VALID_KEY = 'a'.repeat(64);

test('Safe spatial telemetry action inside [-2.5m..2.5m] passes OPEG/1 geofence', () => {
  const res = evaluateSpatialAction({ panelId: 'panel-telemetry', x: -1.1, y: 1.45, z: -1.6 });
  assert.equal(res.ok, true);
  assert.equal(res.gate, 'PASS');
  assert.equal(res.violations.length, 0);
});

test('Out-of-bounds and NaN poses fail closed', () => {
  const oob = evaluateSpatialAction({ panelId: 'panel-deploy', x: 4.2, y: 1.5, z: -1.8 });
  assert.equal(oob.ok, false);
  assert.equal(oob.gate, 'BLOCKED');
  assert.ok(oob.violations[0].includes('outside safe geofence'));

  const nanPose = evaluateSpatialAction({ panelId: 'panel-deploy', x: Number.NaN, y: 1.5, z: -1.8 });
  assert.equal(nanPose.ok, false);
  assert.equal(nanPose.gate, 'BLOCKED');
  assert.ok(nanPose.violations[0].includes('Non-finite'));
});

test('Privileged panel-override requires both two-hand pinch confirmation and 64-hex pinned key', () => {
  const denied = evaluateSpatialAction({ panelId: 'panel-override', x: 1.1, y: 1.45, z: -1.6 });
  assert.equal(denied.ok, false);
  assert.equal(denied.violations.length, 2);

  const allowed = evaluateSpatialAction({
    panelId: 'panel-override',
    x: 1.1,
    y: 1.45,
    z: -1.6,
    twoHandConfirmed: true,
    pinnedKey: VALID_KEY,
  });
  assert.equal(allowed.ok, true);
  assert.equal(allowed.gate, 'PASS');
});

test('3D projection maps all spatial panels onto finite screen coordinates', () => {
  for (const p of SPATIAL_PANELS) {
    const pt = project3D(p, 0.2, -0.1, 600, 320);
    assert.ok(Number.isFinite(pt.sx) && Number.isFinite(pt.sy) && pt.scale > 0);
  }
});

test('Parity: src/spatial-gate.js, docs/, and Android assets/ are byte-identical', () => {
  const srcJs = fs.readFileSync(path.join(ROOT, 'src', 'spatial-gate.js'), 'utf8');
  const docsJs = fs.readFileSync(path.join(ROOT, 'docs', 'spatial-gate.js'), 'utf8');
  const androidJs = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'spatial-gate.js'), 'utf8');
  assert.equal(docsJs, srcJs);
  assert.equal(androidJs, srcJs);

  const docsHtml = fs.readFileSync(path.join(ROOT, 'docs', 'index.html'), 'utf8');
  const androidHtml = fs.readFileSync(path.join(ROOT, 'android', 'app', 'src', 'main', 'assets', 'index.html'), 'utf8');
  assert.equal(androidHtml, docsHtml);
});
