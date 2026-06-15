import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSourcesYaml } from '../src/config.mjs';

test('parseSourcesYaml reads source registry entries', () => {
  const sources = parseSourcesYaml(`
sources:
  - key: example
    name: Example News
    feed_url: https://example.com/feed
    homepage_url: https://example.com
    geography: Osun
    topics: [local, policy]
    reliability_tier: official
    attribution: Attribute clearly.
    poll_minutes: 60
`);

  assert.equal(sources.length, 1);
  assert.equal(sources[0].key, 'example');
  assert.deepEqual(sources[0].topics, ['local', 'policy']);
  assert.equal(sources[0].poll_minutes, 60);
});

