import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDraftPayload } from '../src/draft.mjs';

test('buildDraftPayload creates draft status and attribution link', () => {
  const payload = buildDraftPayload({
    title: 'Osun residents get market update',
    description: 'The update affects traders and shoppers across the state.',
    geography: 'Osun',
    topics_json: JSON.stringify(['local-news', 'markets']),
    original_url: 'https://example.com/story',
    source_name: 'Example News',
    reliability_score: 90,
    engagement_score: 80,
    editor_notes: 'Verify before publishing.'
  });

  assert.equal(payload.status, 'draft');
  assert.match(payload.content, /Source:/);
  assert.match(payload.content, /https:\/\/example.com\/story/);
  assert.deepEqual(payload.tag_names, ['local-news', 'markets']);
  assert.equal(payload.category_name, 'Osun');
});

