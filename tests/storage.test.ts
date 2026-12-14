import assert from 'node:assert/strict';
import { replaceFutureDataBlock } from '../src/markdown-data';

const prefix = '# Before\nKeep this paragraph.\n';
const suffix = '\n# After\nKeep this too.\n';
const original = prefix + '```future-data\n[]\n```' + suffix;
for (const value of ['$&', '$$', '$`', "$'", '$1 $<name>', '日本語\n二行目\n<script>alert(1)</script>', '```future-data\n[]\n```']) {
  const items = [{ id: 'test', path: ['Category', value], metrics: { future: value, now: '', gap: '' }, timeline: [], plan: { steps: [{ id: 'step', title: value, notes: value, date: '2026-11-01', period: 'date', status: 'todo' }] } }];
  const json = JSON.stringify(items, null, 2);
  const saved = replaceFutureDataBlock(original, json);
  assert.equal(saved, prefix + '```future-data\n' + json + '\n```' + suffix);
  const block = saved.match(/```future-data\s*\n([\s\S]*?)\n```/)!;
  assert.deepEqual(JSON.parse(block[1]), items);
  assert.equal(replaceFutureDataBlock(saved, json), saved);
}
assert.throws(() => replaceFutureDataBlock('No data block', '[]'));
const second = '\n```future-data\n[{"id":"untouched"}]\n```';
assert.throws(() => replaceFutureDataBlock(original + second, '[]'));
console.log('Markdown storage: dollar tokens, Unicode, multiline notes, surrounding content and repeat saves passed.');

// The review flagged Array.isArray narrowing JSON to any[]. Validate nested
// values as unknown and preserve accepted data, including extension fields.
const { parseFlatItems, readFutureDataBlock } = await import('../src/markdown-data');
const validItem = {
  id: 'category', path: ['制作'], metrics: { future: '作品', now: '', gap: '' },
  timeline: [{ year: 2026, text: '展示' }],
  plan: { dueDate: '2026-12-31', steps: [{
    id: 'draft', title: '下書き', date: '2026-11-29', period: 'week', status: 'done',
    startDate: '2026-11-29', endDate: '2026-12-05', notes: '一行目\n二行目',
  }] }, extension: { preserve: true },
};
const validJson = JSON.stringify([validItem]);
assert.deepEqual(parseFlatItems(readFutureDataBlock(replaceFutureDataBlock(original, validJson))), [validItem]);
for (const malformed of [
  null, {}, [null], [42], [[]], [{ ...validItem, path: [5] }],
  [{ ...validItem, metrics: [] }], [{ ...validItem, metrics: null }],
  [{ ...validItem, timeline: [null] }], [{ ...validItem, timeline: [{ year: '2026', text: '' }] }],
  [{ ...validItem, plan: [] }], [{ ...validItem, plan: { steps: [null] } }],
  ...[{ period: 1 }, { status: {} }, { notes: [] }, { startDate: null },
    { endDate: '2026-11-01' }, { date: null }].map(patch => [{ ...validItem,
      plan: { steps: [{ ...validItem.plan.steps[0], ...patch }] },
    }]),
]) {
  const note = prefix + '```future-data\n' + JSON.stringify(malformed) + '\n```' + suffix;
  let persisted = note;
  assert.throws(() => {
    const loaded = parseFlatItems(readFutureDataBlock(persisted));
    persisted = replaceFutureDataBlock(persisted, JSON.stringify(loaded));
  });
  assert.equal(persisted, note, 'Invalid data must be rejected before writing');
}
console.log('Review regression: nested unknown JSON rejected without writes; multiline/range/extension data retained.');
