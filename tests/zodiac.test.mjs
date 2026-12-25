import test from 'node:test';
import assert from 'node:assert/strict';
import {
  maxDaysInMonth,
  validateBirthday,
  getZodiacProfile,
  daysUntilNextBirthday,
  buildZodiacLetter,
  CHRISTMAS_AVATARS
} from '../js/zodiac.js';

test('test_rejects_impossible_calendar_dates', () => {
  assert.equal(maxDaysInMonth(2), 29);
  assert.equal(maxDaysInMonth(2, 2025), 28);
  assert.equal(maxDaysInMonth(2, 2024), 29);
  assert.equal(validateBirthday(2, 30).valid, false);
  assert.equal(validateBirthday(4, 31).valid, false);
  assert.equal(validateBirthday(0, 15).valid, false);
  assert.equal(validateBirthday(2, 29).valid, true);
  assert.equal(validateBirthday(2, 29, 2025).valid, false);
  assert.equal(validateBirthday(2, 29, 2024).valid, true);
});

test('test_year_wrap_and_leap_day_countdown', () => {
  const xmasEve = new Date(2026, 11, 24, 20, 0, 0);
  assert.equal(daysUntilNextBirthday(12, 24, xmasEve), 0);
  assert.equal(daysUntilNextBirthday(12, 25, xmasEve), 1);
  assert.equal(daysUntilNextBirthday(1, 2, xmasEve), 9);
  assert.equal(daysUntilNextBirthday(2, 29, xmasEve), 66); // 2027 非闰年对齐 2月28日
});

test('test_zodiac_profile_avatars_and_letter_generation', () => {
  assert.ok(Array.isArray(CHRISTMAS_AVATARS) && CHRISTMAS_AVATARS.length >= 10);
  const z = getZodiacProfile(3, 15);
  assert.equal(z.nameZh, '双鱼座');
  assert.ok(z.stars.length >= 5 && z.edges.length >= 4);

  const letter = buildZodiacLetter({
    name: '小鹿',
    avatar: '🦌',
    month: 3,
    day: 15,
    now: new Date(2026, 11, 24, 12, 0, 0)
  });
  assert.ok(letter.title.includes('小鹿'));
  assert.ok(letter.paragraphs.join('').includes('双鱼座'));
  assert.equal(letter.daysLeft, 81);
});
