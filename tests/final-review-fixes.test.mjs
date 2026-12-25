import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isValidAppsScriptWebhook,
  fnv1aHash,
  sendEntryUnlock,
  sendStarWish,
  resetTelemetrySession
} from '../js/telemetry.js';
import { shouldResizeSnowCanvas } from '../js/snow-writer.js';
import { decodeGiftToken } from '../js/crypto-gifts.js';

// Critical #1: Strict Apps Script webhook allowlist property test
test('test_webhook_allowlist_blocks_arbitrary_exfiltration_domains', () => {
  const malicious = [
    'https://attacker.example/collect',
    'http://script.google.com/macros/s/AKfycbx1234567890abcdef/exec',
    'https://script.google.com.evil.com/macros/s/AKfycbx1234567890abcdef/exec',
    'https://script.google.com/macros/s/../../evil/exec',
    'javascript:alert(1)',
    'https://127.0.0.1/exec',
    ''
  ];
  for (const bad of malicious) {
    assert.equal(isValidAppsScriptWebhook(bad), false, `Must reject ${bad}`);
  }
  assert.equal(
    isValidAppsScriptWebhook('https://script.google.com/macros/s/AKfycbz_ValidDeploymentId1234567890/exec'),
    true
  );
});

// Critical #2: Zero plaintext @gmail.com anywhere in tracked repository files
test('test_zero_plaintext_gmail_across_entire_tracked_repo', () => {
  const root = path.resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  const gmailRegex = /[a-z0-9._%+-]+@gmail\.com/i;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === '.superpowers' || entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const txt = fs.readFileSync(full, 'utf8');
        assert.equal(gmailRegex.test(txt), false, `Found plaintext gmail address in ${path.relative(root, full)}`);
      }
    }
  };
  walk(root);
});

// Critical #3: Mobile soft-keyboard height resize or hidden modal must NEVER wipe snow canvas
test('test_snow_canvas_ignores_hidden_and_mobile_keyboard_height_only_resizes', () => {
  // Hidden modal (0x0) -> must not resize
  assert.equal(shouldResizeSnowCanvas(520, 195, 0, 0), false);
  // Mobile keyboard opening changes window height while snow canvas stays ~520x195 -> must NOT resize/wipe!
  assert.equal(shouldResizeSnowCanvas(520, 195, 520, 195), false);
  assert.equal(shouldResizeSnowCanvas(520, 195, 521, 195), false);
  // Real device orientation flip (340 -> 680 width) -> should resize (with stroke preservation)
  assert.equal(shouldResizeSnowCanvas(340, 195, 680, 195), true);
});

// Important #4, #5, #6: Full-message hash dedupe, in-flight lock, and no-cors cannot mask email failure
test('test_telemetry_tail_edit_not_deduped_and_nocors_does_not_mask_email_failure', async () => {
  resetTelemetrySession();
  let postCount = 0;
  // Simulate FormSubmit failing (ok: false) while valid Apps Script no-cors resolves
  const failingEmailFetch = async (url, opts) => {
    postCount++;
    if (opts.mode === 'no-cors') return { type: 'opaque', ok: false };
    return { ok: false, status: 500 };
  };

  const validHook = 'https://script.google.com/macros/s/AKfycbz_ValidDeploymentId1234567890/exec';
  const base = { name: '小鹿', avatar: '🦌', month: 3, day: 15, zodiacName: '双鱼座', daysLeft: 81, driveWebhookUrl: validHook };

  const failRes = await sendStarWish({ ...base, wish: '心愿1', messageToYou: 'A'.repeat(100) + '尾部原文' }, failingEmailFetch);
  // Even though no-cors drive webhook ran, primary email failed so sent MUST be false (never lie to user!)
  assert.equal(failRes.sent, false);
  assert.equal(failRes.driveDispatched, true);

  // Now with working email fetch: editing characters after index 32 with SAME length must NOT collide!
  let okPosts = 0;
  const okFetch = async () => { okPosts++; return { ok: true }; };
  const msg1 = '前32个字符完全一模一样的开头内容呀呀呀呀呀呀呀呀呀呀' + '结尾版本甲12345';
  const msg2 = '前32个字符完全一模一样的开头内容呀呀呀呀呀呀呀呀呀呀' + '结尾版本乙67890';
  assert.equal(msg1.length, msg2.length);
  assert.notEqual(fnv1aHash(msg1), fnv1aHash(msg2));

  const r1 = await sendStarWish({ ...base, wish: '心愿', messageToYou: msg1, driveWebhookUrl: '' }, okFetch);
  const r2 = await sendStarWish({ ...base, wish: '心愿', messageToYou: msg2, driveWebhookUrl: '' }, okFetch);
  assert.equal(r1.sent, true);
  assert.equal(r2.sent, true);
  assert.equal(r2.deduped, false);
  assert.equal(okPosts, 2);

  // Concurrent identical in-flight calls must deduplicate immediately
  const [c1, c2] = await Promise.all([
    sendEntryUnlock({ ...base, driveWebhookUrl: '' }, okFetch),
    sendEntryUnlock({ ...base, driveWebhookUrl: '' }, okFetch)
  ]);
  assert.equal(c1.sent, true);
  assert.equal(c2.deduped, true);
});

// Important #7: Google Apps Script formula injection & 50k cell limit protection check
test('test_apps_script_contains_lockservice_formula_escape_and_50k_cell_guard', () => {
  const gs = fs.readFileSync(new URL('../tools/google-drive-auto-archive.gs', import.meta.url), 'utf8');
  assert.ok(gs.includes('LockService.getScriptLock()'));
  assert.ok(gs.includes('safeCell'));
  assert.ok(gs.includes('45000'));
  assert.equal(decodeGiftToken('truncated_garbage_token'), null);
});
