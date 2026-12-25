import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizePasscode,
  encryptWithPasscode,
  decryptWithPasscode,
  encodeGiftToken,
  decodeGiftToken,
  resolveGiftContent
} from '../js/crypto-gifts.js';

test('test_case_and_whitespace_insensitive_passcode_with_predetermined_prize', async () => {
  assert.equal(normalizePasscode('  love-1225 '), 'LOVE-1225');

  const sample = {
    title: '致最特别的你',
    paragraphs: ['平安夜快乐，愿初雪替我拥抱你。'],
    signature: '圣诞守夜人',
    themeId: 'rose-snow',
    category: '特别关注',
    giftPrize: {
      icon: '📸',
      name: '富士拍立得相机心愿兑换券',
      subtitle: '截屏此盲盒即可随时找我兑现这份圣诞专属礼物',
      decoys: ['冬日热红酒微醺券', '全天候免生气金牌']
    }
  };

  const enc = await encryptWithPasscode(sample, '  love-1225 ');
  const dec = await decryptWithPasscode(enc, 'love-1225');
  assert.deepEqual(dec, sample);
  assert.equal(await decryptWithPasscode(enc, 'WRONG-CODE'), null);
});

test('test_builtin_preset_codes_unlock_distinct_predetermined_gifts', async () => {
  const loveRes = await resolveGiftContent({
    name: '小鹿',
    avatar: '🦌',
    month: 3,
    day: 15,
    code: 'love'
  });
  const starRes = await resolveGiftContent({
    name: '小鹿',
    avatar: '🦌',
    month: 3,
    day: 15,
    code: 'STAR'
  });

  assert.equal(loveRes.matchedMode, 'preset-code');
  assert.equal(starRes.matchedMode, 'preset-code');
  assert.notEqual(loveRes.giftPrize.name, starRes.giftPrize.name);
  assert.ok(Array.isArray(loveRes.giftPrize.decoys) && loveRes.giftPrize.decoys.length >= 2);
});

test('test_corrupted_gift_token_returns_null_and_falls_back_gracefully', async () => {
  const custom = {
    title: '给你的专属密函',
    paragraphs: ['第一段悄悄话'],
    signature: '你的朋友',
    themeId: 'starlight-blue',
    category: '挚友',
    giftPrize: {
      icon: '🧣',
      name: '羊绒温暖围巾礼盒',
      subtitle: '凭此卡随时领取你的冬日温暖',
      decoys: ['平安夜苹果盲盒', '星辰好运签']
    }
  };
  const token = encodeGiftToken(custom);
  const decoded = decodeGiftToken(token);
  assert.deepEqual(decoded, custom);
  assert.equal(decodeGiftToken('%%%truncated-by-chat%%%'), null);

  const fallback = await resolveGiftContent({
    name: '星晴',
    avatar: '❄️',
    month: 7,
    day: 25,
    hashGiftToken: '%%%truncated-by-chat%%%'
  });
  assert.equal(fallback.matchedMode, 'zodiac-fallback');
  assert.ok(fallback.title.includes('星晴'));
  assert.ok(fallback.giftPrize && fallback.giftPrize.name.includes('好运'));
});
