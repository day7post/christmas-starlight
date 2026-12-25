import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFestivalChapters,
  buildFestivalCalendarICS
} from '../js/festivals.js';

test('test_festival_chapters_include_christmas_lunar_new_year_and_personal_birthday', () => {
  const now = new Date(2026, 11, 24, 20, 0, 0);
  const chapters = getFestivalChapters({
    name: '小鹿',
    avatar: '🦌',
    month: 3,
    day: 15,
    now
  });

  assert.equal(chapters.length, 3);
  assert.equal(chapters[0].id, 'christmas');
  assert.equal(chapters[0].unlocked, true);

  const spring = chapters.find((c) => c.id === 'lunar-new-year');
  assert.ok(spring);
  assert.equal(spring.unlocked, false);
  assert.ok(spring.daysLeft > 0);
  assert.ok(spring.hookTeaser.includes('窗花') || spring.hookTeaser.includes('烟火'));

  const bday = chapters.find((c) => c.id === 'personal-birthday');
  assert.ok(bday);
  assert.ok(bday.title.includes('小鹿'));
  assert.equal(bday.daysLeft, 81);
});

test('test_builds_valid_ics_calendar_reminder_for_next_hook', () => {
  const ics = buildFestivalCalendarICS({
    title: '除夕新春星辰盲盒解锁 · 小鹿专属',
    targetDateStr: '2027-02-05',
    url: 'https://day7post.github.io/christmas-starlight/',
    description: '凭你的圣诞星辰通行证回归开启新春专属盲盒'
  });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270205'));
  assert.ok(ics.includes('https://day7post.github.io/christmas-starlight/'));
  assert.ok(ics.trim().endsWith('END:VCALENDAR'));
});
