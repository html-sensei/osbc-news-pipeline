# OSBC News Pipeline

A lightweight editorial pipeline for finding reliable, engaging Osun, Nigerian, and global news, then preparing attributed WordPress draft briefs for OSBC editors.

The pipeline does not auto-publish. It creates WordPress drafts only, with source links and editor notes.

## Requirements

- Node.js 24 or newer
- WordPress REST API access
- A WordPress user with permission to create posts
- A WordPress application password for that user

## Setup

```bash
cp .env.example .env
mkdir -p data
```

Edit `.env` with the WordPress URL and credentials.

Review `sources.yml` before live use. The starter registry contains placeholders and examples; keep only sources OSBC is allowed to ingest and attribute.

## Commands

```bash
npm run ingest
npm run score
npm run dry-run
npm run draft
npm test
```

`dry-run` prints candidate drafts without touching WordPress. `draft` creates WordPress posts with `status: draft`.

## Editorial Model

- Free/public attributed sources only in v1.
- Balanced coverage across `Osun`, `Nigeria`, and `Global`.
- Short original briefs, not copied full articles.
- Reliability and engagement are scored separately; low reliability blocks draft creation.
- Editors verify and approve every post before publishing.

