const RELIABILITY = {
  official: 95,
  wire: 92,
  national: 82,
  sports: 78,
  culture: 74,
  local: 72,
  unknown: 45
};

const ENGAGEMENT_KEYWORDS = [
  'osun', 'osogbo', 'nigeria', 'fg', 'governor', 'election', 'security',
  'school', 'health', 'market', 'fuel', 'naira', 'jobs', 'students',
  'residents', 'breaking', 'court', 'police'
];

const ATTENTION_KEYWORDS = [
  'tiktok', 'viral', 'instagram', 'whatsapp', 'twitter', 'afrobeats',
  'wizkid', 'davido', 'burna', 'rema', 'asake', 'football', 'super eagles',
  'premier league', 'champions league', 'transfer', 'scholarship', 'admission',
  'jamb', 'waec', 'nysc', 'student', 'campus', 'jobs', 'salary', 'money',
  'price', 'fuel', 'transport', 'rent', 'relationship', 'dating', 'food',
  'security', 'scam', 'fraud', 'phone', 'internet', 'startup', 'app'
];

const YOUTH_TOPICS = new Set([
  'music', 'afrobeats', 'entertainment', 'sports', 'football', 'tech',
  'startups', 'money', 'youth-culture', 'internet-culture'
]);

const OFFICIAL_TOPICS = new Set(['government', 'policy', 'politics', 'public-service']);

export function scoreItem(item, now = new Date()) {
  const reliability = RELIABILITY[item.reliability_tier] || RELIABILITY.unknown;
  const topics = parseTopics(item);
  const haystack = (item.title + ' ' + (item.description || '') + ' ' + topics.join(' ')).toLowerCase();
  const keywordHits = ENGAGEMENT_KEYWORDS.filter((keyword) => haystack.includes(keyword)).length;
  const attentionHits = ATTENTION_KEYWORDS.filter((keyword) => haystack.includes(keyword)).length;
  const recency = recencyScore(item.published_at, now);
  const localBoost = item.geography === 'Osun' ? 14 : item.geography === 'Nigeria' ? 10 : 6;
  const clarity = item.title.length >= 35 && item.title.length <= 95 ? 12 : 6;
  const youthTopicBoost = topics.some((topic) => YOUTH_TOPICS.has(topic)) ? 18 : 0;
  const officialDrag = isOfficialPolitics(item, topics) ? 14 : 0;
  const engagement = clamp(25 + keywordHits * 4 + attentionHits * 7 + recency + localBoost + clarity + youthTopicBoost - officialDrag, 0, 100);
  const attention_score = clamp(20 + attentionHits * 10 + youthTopicBoost + recency + usefulnessScore(haystack) - officialDrag, 0, 100);
  const total = Math.round(reliability * 0.36 + engagement * 0.34 + attention_score * 0.3);
  const notes = buildEditorNotes(item, reliability, engagement, attention_score);

  return {
    ...item,
    reliability_score: reliability,
    engagement_score: engagement,
    attention_score,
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
  let officialCount = 0;
  const sourceCounts = new Map();
  const maxPerSource = Math.max(2, Math.ceil(maxDrafts / 3));
  while (selected.length < maxDrafts) {
    let added = false;
    for (const geography of ['Osun', 'Nigeria', 'Global']) {
      while (buckets.get(geography).length > 0) {
        const next = buckets.get(geography).shift();
        if (isOfficialPolitics(next, parseTopics(next)) && officialCount >= 2) continue;
        const sourceKey = next.source_key || next.source_name || next.id;
        const sourceCount = sourceCounts.get(sourceKey) || 0;
        if (sourceCount >= maxPerSource) continue;
        selected.push(next);
        sourceCounts.set(sourceKey, sourceCount + 1);
        if (isOfficialPolitics(next, parseTopics(next))) officialCount += 1;
        added = true;
        break;
      }
      if (selected.length >= maxDrafts) break;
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

function buildEditorNotes(item, reliability, engagement, attention) {
  return [
    'Reliability: ' + reliability + '/100 from ' + item.reliability_tier + ' source.',
    'Engagement: ' + engagement + '/100 based on timeliness, location, and public-interest keywords.',
    'Attention: ' + attention + '/100 based on youth relevance, usefulness, and fast-hook potential.',
    'Verify facts and update headline before publishing.',
    'Attribution required: ' + item.source_name + ' (' + item.original_url + ').'
  ].join('\n');
}

function usefulnessScore(text) {
  let score = 0;
  if (/(job|salary|scholarship|admission|nysc|jamb|waec|student|campus)/.test(text)) score += 18;
  if (/(fuel|price|money|rent|transport|food|market|naira)/.test(text)) score += 16;
  if (/(security|police|scam|fraud|court)/.test(text)) score += 12;
  if (/(football|music|afrobeats|entertainment|tech|startup|app)/.test(text)) score += 14;
  return score;
}

function parseTopics(item) {
  try {
    return JSON.parse(item.topics_json || '[]');
  } catch {
    return [];
  }
}

function isOfficialPolitics(item, topics) {
  if (item.reliability_tier === 'official') return true;
  return topics.some((topic) => OFFICIAL_TOPICS.has(topic));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
