import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STARDUST_COLORS } from '../js/tree3d.js';

test('fusion: stardust palette from trippreview', () => {
  assert.deepEqual(STARDUST_COLORS.map(c => c.name), ['月银','烟粉','杏桃','琥珀','翡翠','鸢尾']);
});
test('fusion: main page has fused features, no chapter nav', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const id of ['giftOpenBtn','stardustPalette','galaxyBtn','scatterBtn','photoBtn','codeOverlayBtn','cardDownloadBtn','replayBtn','pureModeBtn'])
    assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(!html.includes('chapter-nav'));
  assert.ok(!html.includes('./tree/') && !html.includes('./snowletter/') && !html.includes('./teardown/'));
});
test('fusion: engine exposes galaxy/scatter/paint/photo/reset', () => {
  const src = readFileSync(new URL('../js/tree3d.js', import.meta.url), 'utf8');
  for (const m of ['paintStardust','toggleGalaxy','toggleScatter','addPhoto','resetShow','_drawScenery','_firework'])
    assert.ok(src.includes(m), m);
});
