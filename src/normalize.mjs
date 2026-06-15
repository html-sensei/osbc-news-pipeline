import crypto from 'node:crypto';

export function normalizeFeedItem(source, rawItem, fetchedAt = new Date()) {
  const title = cleanText(rawItem.title);
  const description = cleanText(rawItem.description);
  const originalUrl = canonicalUrl(rawItem.link || rawItem.guid || source.homepage_url);
  const publishedAt = toIsoDate(rawItem.pubDate);
  const normalizedTitle = normalizeTitle(title);
  const stableKey = rawItem.guid || originalUrl || `${source.key}:${title}`;
  const id = hash(`${source.key}|${stableKey}`);
  const dedupeHash = hash(`${normalizedTitle}|${publishedAt?.slice(0, 10) || ''}`);

  return {
    id,
    source_key: source.key,
    source_name: source.name,
    source_url: source.homepage_url,
    geography: source.geography,
    topics_json: JSON.stringify(source.topics),
    reliability_tier: source.reliability_tier,
    original_url: originalUrl,
    title,
    description,
    published_at: publishedAt,
    fetched_at: fetchedAt.toISOString(),
    normalized_title: normalizedTitle,
    dedupe_hash: dedupeHash,
    reliability_score: 0,
    engagement_score: 0,
    attention_score: 0,
    total_score: 0,
    status: 'candidate',
    editor_notes: ''
  };
}

export function canonicalUrl(value) {
  try {
    const url = new URL(value);
    for (const param of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_)/i.test(param)) url.searchParams.delete(param);
    }
    url.hash = '';
    return url.toString();
  } catch {
    return value;
  }
}

export function cleanText(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, '-')
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/Read More:\s*https?:\/\/\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .trim();
}

export function normalizeTitle(value = '') {
  return cleanText(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toIsoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

