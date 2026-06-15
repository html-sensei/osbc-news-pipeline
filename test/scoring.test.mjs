import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreItem, selectBalanced } from '../src/scoring.mjs';

function item(id, geography, total_score = 70) {
  return {
    id,
    title: `${geography} governor health update for residents`,
    description: 'A public-interest story for readers.',
    geography,
    reliability_tier: geography === 'Global' ? 'wire' : 'official',
    published_at: '2026-06-15T10:00:00.000Z',
    original_url: `https://example.com/${id}`,
    source_key: id,
    source_name: 'Example ' + id,
    total_score,
    status: 'scored'
  };
}

test('scoreItem separates reliability and engagement scores', () => {
  const scored = scoreItem(item('a', 'Osun'), new Date('2026-06-15T12:00:00.000Z'));
  assert.equal(scored.reliability_score, 95);
  assert.ok(scored.engagement_score > 0);
  assert.ok(scored.total_score > 0);
  assert.equal(scored.status, 'scored');
});

test('selectBalanced rotates across coverage buckets', () => {
  const selected = selectBalanced([
    item('o1', 'Osun'),
    item('o2', 'Osun'),
    item('n1', 'Nigeria'),
    item('g1', 'Global')
  ], { maxDrafts: 3, minScore: 50 });

  assert.deepEqual(selected.map((entry) => entry.geography), ['Osun', 'Nigeria', 'Global']);
});

