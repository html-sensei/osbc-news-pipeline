import fs from 'node:fs';
import path from 'node:path';

export function loadEnv(filePath = '.env') {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

export function getSettings() {
  loadEnv();
  return {
    dbPath: process.env.OSBC_DB_PATH || 'data/osbc-news.sqlite',
    sourcesPath: process.env.OSBC_SOURCES_PATH || 'sources.yml',
    maxDrafts: Number.parseInt(process.env.OSBC_MAX_DRAFTS || '9', 10),
    minScore: Number.parseInt(process.env.OSBC_MIN_SCORE || '50', 10),
    wordpress: {
      baseUrl: process.env.WP_BASE_URL,
      username: process.env.WP_USERNAME,
      appPassword: process.env.WP_APP_PASSWORD
    }
  };
}

export function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

export function loadSources(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return parseSourcesYaml(content);
}

export function parseSourcesYaml(content) {
  const sources = [];
  let current = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+#.*$/, '');
    if (!line.trim() || line.trim() === 'sources:') continue;

    const itemMatch = line.match(/^\s*-\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (itemMatch) {
      if (current) sources.push(current);
      current = {};
      current[itemMatch[1]] = parseScalar(itemMatch[2]);
      continue;
    }

    const propMatch = line.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (propMatch && current) {
      current[propMatch[1]] = parseScalar(propMatch[2]);
    }
  }

  if (current) sources.push(current);
  return sources.map(validateSource);
}

function parseScalar(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  return trimmed.replace(/^["']|["']$/g, '');
}

function validateSource(source) {
  const required = ['key', 'name', 'feed_url', 'homepage_url', 'geography', 'topics', 'reliability_tier'];
  for (const field of required) {
    if (!source[field]) throw new Error(`Source is missing required field: ${field}`);
  }
  if (!['Osun', 'Nigeria', 'Global'].includes(source.geography)) {
    throw new Error(`Invalid geography for ${source.key}: ${source.geography}`);
  }
  if (!Array.isArray(source.topics)) {
    throw new Error(`Source topics must be a list for ${source.key}`);
  }
  return source;
}

