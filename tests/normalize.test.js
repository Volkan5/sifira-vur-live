import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mapGift, readGift, readLike } from '../server/normalize.js';
const cfg = JSON.parse(fs.readFileSync(new URL('../config/gifts.json', import.meta.url), 'utf8'));
const user = { displayId: 'ayse', nickname: 'Ayşe', avatarThumb: { urlList: ['https://x.test/a.webp'] } };

test('a running streak is ignored, its end counts once', () => {
  const rose = { giftId: '5655', gift: { name: 'Rose', type: 1, diamondCount: 1 }, user };
  assert.equal(readGift({ ...rose, repeatCount: 3, repeatEnd: 0 }), null);
  assert.deepEqual(readGift({ ...rose, repeatCount: 4, repeatEnd: 1 }), { user: 'Ayşe', avatar: 'https://x.test/a.webp', name: 'Rose', diamonds: 1, count: 4 });
});
test('old field names still work', () => {
  assert.equal(readGift({ giftDetails: { giftName: 'Rose', giftType: 1, diamondCount: 1 }, repeatEnd: true, repeatCount: 2, user: { uniqueId: 'ali' } }).user, 'ali');
});
test('likes use the real count', () => assert.equal(readLike({ count: 15, user }).count, 15));
test('only https avatars pass', () => assert.equal(readLike({ count: 1, user: { nickname: 'x', avatarThumb: { urlList: ['javascript:alert(1)'] } } }).avatar, ''));
test('gifts map by name, then by value', () => {
  assert.deepEqual(mapGift(cfg, 'rose', 1), { action: 'add', amount: 5000, icon: '🌹' });
  assert.equal(mapGift(cfg, 'Bilinmeyen', 1200).amount, 500000);
  for (const d of [1, 4, 5, 19, 20, 30, 98, 99, 498, 499, 998, 999, 50000]) assert.notEqual(mapGift(cfg, 'yok', d).action, 'thanks', `${d}`);
});
