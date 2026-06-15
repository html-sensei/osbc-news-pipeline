#!/usr/bin/env node
import { getSettings, loadSources } from './config.mjs';
import { openDatabase, upsertItem, getCandidateItems, updateScores, markDrafted } from './database.mjs';
import { fetchFeed, parseFeed } from './feed.mjs';
import { normalizeFeedItem } from './normalize.mjs';
import { scoreItem, selectBalanced } from './scoring.mjs';
import { buildDraftPayload } from './draft.mjs';
import { createWordPressDraft } from './wordpress.mjs';

const command = process.argv[2] || 'help';

try {
  const settings = getSettings();
  const db = openDatabase(settings.dbPath);

  if (command === 'ingest') await ingest(settings, db);
  else if (command === 'score') score(db);
  else if (command === 'dry-run') dryRun(settings, db);
  else if (command === 'draft') await draft(settings, db);
  else printHelp();

  db.close();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function ingest(settings, db) {
  const sources = loadSources(settings.sourcesPath);
  let count = 0;

  for (const source of sources) {
    try {
      const xml = await fetchFeed(source);
      const rawItems = parseFeed(xml);
      for (const rawItem of rawItems) {
        if (!rawItem.title) continue;
        upsertItem(db, normalizeFeedItem(source, rawItem));
        count += 1;
      }
      console.log(`${source.key}: ${rawItems.length} fetched`);
    } catch (error) {
      console.error(`${source.key}: ${error.message}`);
    }
  }

  console.log(`Ingested or refreshed ${count} items.`);
}

function score(db) {
  const items = getCandidateItems(db);
  for (const item of items) updateScores(db, scoreItem(item));
  console.log(`Scored ${items.length} candidate items.`);
}

function dryRun(settings, db) {
  const selected = selectBalanced(getCandidateItems(db).map((item) => scoreItem(item)), settings);
  for (const item of selected) {
    const payload = buildDraftPayload(item);
    console.log(JSON.stringify({
      id: item.id,
      geography: item.geography,
      score: item.total_score,
      attention_score: payload.attention_score,
      title: payload.title,
      hook: payload.hook,
      excerpt: payload.excerpt,
      quick_read: payload.quick_read,
      why_it_matters: payload.why_it_matters,
      source: item.original_url
    }, null, 2));
  }
  console.log(`Dry run selected ${selected.length} drafts.`);
}

async function draft(settings, db) {
  const rescored = getCandidateItems(db).map((item) => scoreItem(item));
  for (const item of rescored) updateScores(db, item);

  const selected = selectBalanced(rescored, settings);
  for (const item of selected) {
    const payload = buildDraftPayload(item);
    const post = await createWordPressDraft(settings, payload);
    markDrafted(db, item.id, post.id);
    console.log(`Created draft ${post.id}: ${payload.title}`);
  }
  console.log(`Created ${selected.length} WordPress drafts.`);
}

function printHelp() {
  console.log(`Usage: node src/cli.mjs <command>

Commands:
  ingest   Fetch configured RSS/Atom feeds into SQLite
  score    Score and classify candidate items
  dry-run  Print candidate WordPress drafts without publishing
  draft    Create WordPress draft posts
`);
}

