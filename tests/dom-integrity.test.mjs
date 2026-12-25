import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('test_every_dom_id_used_in_app_exists_in_index_html_and_reply_has_no_maxlength', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const appJs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

  const htmlIds = new Set(Array.from(html.matchAll(/id="([^"]+)"/g), (m) => m[1]));
  const usedIds = Array.from(appJs.matchAll(/\$\('([^']+)'\)/g), (m) => m[1]);

  assert.ok(usedIds.length >= 25);
  for (const id of usedIds) {
    assert.equal(htmlIds.has(id), true, `Missing id="${id}" in index.html`);
  }

  // Reply textarea must have NO maxlength limit ("话的长度无限")
  const replyTagMatch = html.match(/<textarea[^>]*id="replyTextarea"[^>]*>/);
  assert.ok(replyTagMatch);
  assert.equal(/maxlength/i.test(replyTagMatch[0]), false);

  // Mobile iOS Safari camera compatibility invariant
  const videoTagMatch = html.match(/<video[^>]*id="webcamVideo"[^>]*>/);
  assert.ok(videoTagMatch);
  assert.ok(/playsinline/i.test(videoTagMatch[0]));
  assert.ok(/muted/i.test(videoTagMatch[0]));
});
