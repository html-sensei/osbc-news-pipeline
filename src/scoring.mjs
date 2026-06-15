const RELIABILITY = {
  official: 95,
  wire: 92,
  national: 82,
  local: 72,
  unknown: 45
};

const ENGAGEMENT_KEYWORDS = [
  'osun',
  'osogbo',
  'nigeria',
  'fg',
  'governor',
  'election',
  'security',
  'school',
  'health',
  'market',
  'fuel',
  'naira',
  'jobs',
  'students',
  'residents',
  'breaking',
  'court',
  'police'
];

export function scoreItem(item, now = new Date()) {
  const reliability = RELIABILITY[item.reliability_tier] || RELIABILITY.unknown;
  const title = `${item.title} ${item.description || ''}`.toLowerCase();
  const keywordHits = ENGAGEMENT_KEYWORDS.filter((keyword) => title.includes(keyword)).length;
  const recency = recencyScore(item.published_at, now);
  const localBoost = item.geography === 'Osun' ? 14 : item.geography === 'Nigeria' ? 10 : 6;
  const clarity = item.title.length >= 35 && item.title.length <= 95 ? 12 : 6;
  const engagement = clamp(25 + keywordHits * 5 + recency + localBoost + clarity, 0, 100);
  const total = Math.round(reliability * 0.58 + engagement * 0.42);
  const notes = buildEditorNotes(item, reliability, engagement);

  return {
    ...item,
    reliability_score: reliability,
    engagement_score: engagement,
    total_score: total,
    status: reliability < 60 ? 'skipped' : 'scored',
    editor_notes: notes
  };
}

export function selectBalanced(items, { maxDrafts = 9, minScore = 50 } = {}) {
  const seenDedupe = new Set();
  const eligible = items
    .filter((item) => item.status === 'scored' && item.total_score >= minScore)
    .sort((a, b) => b.total_score - a.total_score)
    .filter((item) => {
      const key = item.dedupe_hash || item.normalized_title || item.original_url;
      if (seenDedupe.has(key)) return false;
      seenDedupe.add(key);
      return true;
    });

  const buckets = new Map([
    ['Osun', []],
    ['Nigeria', []],
    ['Global', []]
  ]);

  for (const item of eligible) {
    if (buckets.has(item.geography)) buckets.get(item.geography).push(item);
  }

  const selected = [];
  while (selected.length < maxDrafts) {
    let added = false;
    for (const geography of ['Osun', 'Nigeria', 'Global']) {
      const next = buckets.get(geography).shift();
      if (next) {
        selected.push(next);
        added = true;
        if (selected.length >= maxDrafts) break;
      }
    }
    if (!added) break;
  }

  return selected;
}

function recencyScore(publishedAt, now) {
  if (!publishedAt) return 6;
  const ageHours = Math.max(0, (now.getTime() - new Date(publishedAt).getTime()) / 36e5);
  if (ageHours <= 6) return 20;
  if (ageHours <= 24) return 16;
  if (ageHours <= 72) return 10;
  if (ageHours <= 168) return 5;
  return 0;
}

function buildEditorNotes(item, reliability, engagement) {
  return [
    `Reliability: ${reliability}/100 from ${item.reliability_tier} source.`,
    `Engagement: ${engagement}/100 based on timeliness, location, and public-interest keywords.`,
    `Verify facts and update headline before publishing.`,
    `Attribution required: ${item.source_name} (${item.original_url}).`
  ].join('\n');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

