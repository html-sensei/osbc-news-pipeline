import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../src/feed.mjs';

test('parseFeed extracts RSS item metadata', () => {
  const items = parseFeed(`
<rss><channel>
  <item>
    <title>Osun opens new health centre</title>
    <link>https://example.com/story?utm_source=x</link>
    <guid>abc-123</guid>
    <description><![CDATA[Residents welcome the update.]]></description>
    <pubDate>Mon, 15 Jun 2026 10:00:00 GMT</pubDate>
  </item>
</channel></rss>
`);

  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Osun opens new health centre');
  assert.equal(items[0].guid, 'abc-123');
  assert.equal(items[0].description, 'Residents welcome the update.');
});

