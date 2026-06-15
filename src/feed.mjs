export async function fetchFeed(source) {
  const response = await fetch(source.feed_url, {
    headers: {
      'user-agent': 'OSBCNewsPipeline/0.1 (+https://osbc.ng)',
      accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5'
    }
  });

  if (!response.ok) {
    throw new Error(`${source.key} returned HTTP ${response.status}`);
  }

  return response.text();
}

export function parseFeed(xml) {
  const channelItems = extractBlocks(xml, 'item');
  if (channelItems.length > 0) return channelItems.map(parseRssItem);

  const atomEntries = extractBlocks(xml, 'entry');
  return atomEntries.map(parseAtomEntry);
}

function parseRssItem(block) {
  return {
    title: textOf(block, 'title'),
    link: textOf(block, 'link'),
    guid: textOf(block, 'guid'),
    description: textOf(block, 'description'),
    pubDate: textOf(block, 'pubDate') || textOf(block, 'dc:date'),
    source: textOf(block, 'source')
  };
}

function parseAtomEntry(block) {
  const hrefMatch = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/i);
  return {
    title: textOf(block, 'title'),
    link: hrefMatch ? decodeXml(hrefMatch[1]) : textOf(block, 'link'),
    guid: textOf(block, 'id'),
    description: textOf(block, 'summary') || textOf(block, 'content'),
    pubDate: textOf(block, 'published') || textOf(block, 'updated'),
    source: ''
  };
}

function extractBlocks(xml, tagName) {
  const pattern = new RegExp(`<${escapeTag(tagName)}\\b[^>]*>([\\s\\S]*?)<\\/${escapeTag(tagName)}>`, 'gi');
  return [...xml.matchAll(pattern)].map((match) => match[1]);
}

function textOf(block, tagName) {
  const pattern = new RegExp(`<${escapeTag(tagName)}\\b[^>]*>([\\s\\S]*?)<\\/${escapeTag(tagName)}>`, 'i');
  const match = block.match(pattern);
  if (!match) return '';
  return stripHtml(decodeXml(match[1])).trim();
}

function stripHtml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function escapeTag(tagName) {
  return tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

