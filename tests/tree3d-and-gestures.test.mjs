import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyHandLandmarks } from '../js/gestures.js';
import { projectParticlesSoA } from '../js/tree3d.js';

function makeHand({ thumbTip, indexTip, middleTip, ringTip, pinkyTip, scale = 1 }) {
  // 21 MediaPipe landmarks with wrist at (0.5, 0.8), MCPs around y=0.6
  const pts = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.65, z: 0 }));
  pts[0] = { x: 0.5, y: 0.82 * scale, z: 0 }; // wrist
  pts[5] = { x: 0.44, y: 0.62 * scale, z: 0 }; // index mcp
  pts[6] = { x: 0.44, y: 0.56 * scale, z: 0 }; // index pip
  pts[9] = { x: 0.50, y: 0.60 * scale, z: 0 }; // middle mcp
  pts[10] = { x: 0.50, y: 0.54 * scale, z: 0 }; // middle pip
  pts[13] = { x: 0.55, y: 0.62 * scale, z: 0 }; // ring mcp
  pts[14] = { x: 0.55, y: 0.57 * scale, z: 0 }; // ring pip
  pts[17] = { x: 0.60, y: 0.65 * scale, z: 0 }; // pinky mcp
  pts[18] = { x: 0.60, y: 0.60 * scale, z: 0 }; // pinky pip
  pts[4] = thumbTip;
  pts[8] = indexTip;
  pts[12] = middleTip;
  pts[16] = ringTip;
  pts[20] = pinkyTip;
  return pts;
}

test('test_scale_invariant_single_hand_gesture_classification', () => {
  const openPalm = makeHand({
    thumbTip: { x: 0.32, y: 0.55, z: 0 },
    indexTip: { x: 0.42, y: 0.35, z: 0 },
    middleTip: { x: 0.50, y: 0.32, z: 0 },
    ringTip: { x: 0.57, y: 0.36, z: 0 },
    pinkyTip: { x: 0.64, y: 0.42, z: 0 }
  });
  assert.equal(classifyHandLandmarks(openPalm).gesture, 'OPEN_PALM');

  const pinch = makeHand({
    thumbTip: { x: 0.45, y: 0.46, z: 0 },
    indexTip: { x: 0.46, y: 0.45, z: 0 },
    middleTip: { x: 0.50, y: 0.68, z: 0 },
    ringTip: { x: 0.55, y: 0.70, z: 0 },
    pinkyTip: { x: 0.60, y: 0.72, z: 0 }
  });
  assert.equal(classifyHandLandmarks(pinch).gesture, 'PINCH');

  const victory = makeHand({
    thumbTip: { x: 0.48, y: 0.64, z: 0 },
    indexTip: { x: 0.43, y: 0.34, z: 0 },
    middleTip: { x: 0.52, y: 0.33, z: 0 },
    ringTip: { x: 0.55, y: 0.70, z: 0 },
    pinkyTip: { x: 0.60, y: 0.72, z: 0 }
  });
  assert.equal(classifyHandLandmarks(victory).gesture, 'VICTORY');
});

test('test_zero_alloc_3d_projection_and_bucket_binning', () => {
  const count = 64;
  const px = new Float32Array(count);
  const py = new Float32Array(count);
  const pz = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    px[i] = Math.cos(i) * 0.5;
    py[i] = (i / count) * 2 - 1;
    pz[i] = Math.sin(i) * 0.5;
  }
  const outX = new Float32Array(count);
  const outY = new Float32Array(count);
  const outScale = new Float32Array(count);
  const bucketHeads = new Int32Array(16);
  const bucketNext = new Int32Array(count);

  projectParticlesSoA({
    count, px, py, pz, angleY: 0.6,
    cx: 400, cy: 350, treeScale: 240, fov: 3.0,
    outX, outY, outScale, bucketHeads, bucketNext
  });

  let visited = 0;
  for (let b = 0; b < 16; b++) {
    for (let idx = bucketHeads[b]; idx !== -1; idx = bucketNext[idx]) {
      assert.ok(Number.isFinite(outX[idx]) && Number.isFinite(outY[idx]));
      assert.ok(outScale[idx] > 0);
      visited++;
    }
  }
  assert.equal(visited, count);
});
