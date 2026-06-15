export function buildDraftPayload(item) {
  const topics = JSON.parse(item.topics_json || '[]');
  const title = makeHeadline(item.title);
  const excerpt = makeExcerpt(item);
  const hook = makeHook(item);
  const quickRead = makeQuickRead(item);
  const whyItMatters = makeWhyItMatters(item);
  const content = [
    '<p><strong>' + escapeHtml(hook) + '</strong></p>',
    '<p>' + escapeHtml(excerpt) + '</p>',
    '<ul>' + quickRead.map((point) => '<li>' + escapeHtml(point) + '</li>').join('') + '</ul>',
    '<p><strong>Why it matters:</strong> ' + escapeHtml(whyItMatters) + '</p>',
    '<p>' + escapeHtml(item.description || 'OSBC editors should review the linked source and expand this brief with verified local context before publication.') + '</p>',
    '<p><strong>Source:</strong> <a href="' + escapeAttribute(item.original_url) + '">' + escapeHtml(item.source_name) + '</a></p>',
    '<hr>',
    '<p><strong>Editor notes</strong><br>' + escapeHtml(item.editor_notes).replace(/\n/g, '<br>') + '</p>'
  ].join('\n');

  return {
    title,
    status: 'draft',
    excerpt,
    content,
    slug: slugify(title),
    tag_names: topics,
    category_name: item.geography,
    hook,
    quick_read: quickRead,
    why_it_matters: whyItMatters,
    attention_score: item.attention_score || 0
  };
}

export function makeHeadline(title) {
  const cleaned = cleanBriefText(title);
  if (cleaned.length <= 105) return cleaned;
  return cleaned.slice(0, 102).trim() + '...';
}

export function makeExcerpt(item) {
  const location = item.geography === 'Global' ? 'Global update' : item.geography + ' update';
  const summary = cleanBriefText(item.description || item.title);
  const clipped = summary.length > 180 ? summary.slice(0, 177).trim() + '...' : summary;
  return location + ': ' + clipped;
}

export function makeHook(item) {
  const text = cleanBriefText(item.description || item.title);
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0] || text;
  if (firstSentence.length <= 140) return firstSentence;
  return firstSentence.slice(0, 137).trim() + '...';
}

export function makeQuickRead(item) {
  const title = cleanBriefText(item.title).replace(/\.$/, '');
  const description = cleanBriefText(item.description || '');
  const source = cleanBriefText(item.source_name);
  return [
    title,
    description ? clip(description, 120) : 'Editors should confirm the main details from ' + source + '.',
    'Source: ' + source + '. Verify before publishing.'
  ];
}

export function makeWhyItMatters(item) {
  const topics = safeTopics(item);
  if (topics.some((topic) => ['music', 'afrobeats', 'entertainment'].includes(topic))) {
    return 'Entertainment stories can bring younger readers into the OSBC blog while keeping attribution clear.';
  }
  if (topics.some((topic) => ['sports', 'football'].includes(topic))) {
    return 'Sports stories are quick-entry content for readers who may not open formal political updates.';
  }
  if (topics.some((topic) => ['tech', 'startups', 'money', 'internet-culture'].includes(topic))) {
    return 'Tech and money stories connect national news to daily decisions young readers make online.';
  }
  if (item.geography === 'Osun') {
    return 'This has local relevance for Osun readers and should be checked for direct community impact.';
  }
  return 'This is a fast news item editors can localize with Nigerian context before publishing.';
}

export function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttribute(value = '') {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function cleanBriefText(value = '') {
  return String(value)
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, '-')
    .replace(/&#8230;/g, '...')
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(new RegExp('Read More: \\s*https?://\\S+', 'gi'), ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clip(value, max) {
  return value.length > max ? value.slice(0, max - 3).trim() + '...' : value;
}

function safeTopics(item) {
  try {
    return JSON.parse(item.topics_json || '[]');
  } catch {
    return [];
  }
}
