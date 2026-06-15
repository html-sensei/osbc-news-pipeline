export function buildDraftPayload(item) {
  const topics = JSON.parse(item.topics_json || '[]');
  const title = makeHeadline(item.title);
  const excerpt = makeExcerpt(item);
  const content = [
    `<p>${escapeHtml(excerpt)}</p>`,
    `<p>${escapeHtml(item.description || 'OSBC editors should review the linked source and expand this brief with verified local context before publication.')}</p>`,
    `<p><strong>Source:</strong> <a href="${escapeAttribute(item.original_url)}">${escapeHtml(item.source_name)}</a></p>`,
    `<hr>`,
    `<p><strong>Editor notes</strong><br>${escapeHtml(item.editor_notes).replace(/\n/g, '<br>')}</p>`
  ].join('\n');

  return {
    title,
    status: 'draft',
    excerpt,
    content,
    slug: slugify(title),
    tag_names: topics,
    category_name: item.geography
  };
}

export function makeHeadline(title) {
  const cleaned = cleanBriefText(title);
  if (cleaned.length <= 105) return cleaned;
  return `${cleaned.slice(0, 102).trim()}...`;
}

export function makeExcerpt(item) {
  const location = item.geography === 'Global' ? 'Global update' : `${item.geography} update`;
  const summary = cleanBriefText(item.description || item.title);
  const clipped = summary.length > 180 ? `${summary.slice(0, 177).trim()}...` : summary;
  return `${location}: ${clipped}`;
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
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/Read More:\s*https?:\/\/\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
