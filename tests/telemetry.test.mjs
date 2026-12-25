import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  getRecipientEndpoint,
  sendEntryUnlock,
  sendStarWish,
  resetTelemetrySession
} from '../js/telemetry.js';

test('test_no_plaintext_email_in_source_but_valid_runtime_endpoint', () => {
  const src = fs.readFileSync(new URL('../js/telemetry.js', import.meta.url), 'utf8');
  const forbidden = String.fromCharCode(121, 97, 110, 103, 110, 117, 55, 55, 64, 103, 109, 97, 105, 108, 46, 99, 111, 109);
  assert.equal(src.includes(forbidden), false);
  assert.ok(getRecipientEndpoint().startsWith('https://formsubmit.co/ajax/'));
});

test('test_telemetry_dedupes_never_throws_and_preserves_unlimited_message_length', async () => {
  resetTelemetrySession();
  const capturedBodies = [];
  const mockFetch = async (url, opts) => {
    capturedBodies.push({ url, body: JSON.parse(opts.body) });
    return { ok: true, json: async () => ({ success: 'true' }) };
  };

  const base = {
    name: '小鹿',
    avatar: '🦌',
    category: '特别挚爱',
    month: 3,
    day: 15,
    year: null,
    zodiacName: '双鱼座',
    daysLeft: 81,
    codeTag: 'PRESET:1c7f95'
  };

  const first = await sendEntryUnlock(base, mockFetch);
  const second = await sendEntryUnlock(base, mockFetch);
  assert.equal(first.sent, true);
  assert.equal(second.deduped, true);
  assert.equal(capturedBodies.length, 1);

  // 35,000+ chars unlimited message + snow signature PNG snapshot + predetermined prize
  const longParagraph = '平安夜想对你说很多很多心里话，雪落下来的时候我一直在想你。'.repeat(1200);
  assert.ok(longParagraph.length > 30000);

  const wishRes = await sendStarWish({
    ...base,
    drawnPrize: '💎 圣诞心愿任意门 · 专属定制大礼兑换券',
    wish: '希望明年一起去看极光',
    messageToYou: longParagraph,
    snowSignatureDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    driveWebhookUrl: 'https://script.google.com/macros/s/AKfycbz_MockValidExecutionToken12345/exec'
  }, mockFetch);

  assert.equal(wishRes.sent, true);
  // Both FormSubmit and Google Drive webhook received the full 30,000+ char message without a single character truncated
  assert.equal(capturedBodies.length, 3);
  assert.equal(capturedBodies[1].body.message_to_you, longParagraph);
  assert.equal(capturedBodies[2].body.messageToYou, longParagraph);
  assert.ok(capturedBodies[2].body.snowSignatureDataUrl.startsWith('data:image/png;base64,'));

  // Offline / network failure never throws
  const failingFetch = async () => { throw new Error('Network unreachable'); };
  const failRes = await sendStarWish({ ...base, wish: '第二次追加心愿', messageToYou: '补充一句晚安' }, failingFetch);
  assert.equal(failRes.sent, false);
});
