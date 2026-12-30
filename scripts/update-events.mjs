#!/usr/bin/env node
// Validate + clean data/events.json before committing a scan update.
// Usage: node scripts/update-events.mjs [--check]
// Muse's 8-hour scan: edit/merge data/events.json, run this, commit + push.
// Cloudflare Pages then auto-deploys. Never commit if this exits non-zero.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const path = new URL('../data/events.json', import.meta.url);
const checkOnly = process.argv.includes('--check');
const data = JSON.parse(readFileSync(path, 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const errors = [];
const httpsOnly = (u, label) => { if (u && !String(u).startsWith('https://')) errors.push(`${label}: non-https URL ${u}`); };

const seen = new Set(); const events = [];
for (const e of data.events ?? []) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) { errors.push(`bad date: ${JSON.stringify(e)}`); continue; }
  if (e.date < today) continue;                       // drop past
  if (!e.title || !e.musician) { errors.push(`missing title/musician: ${JSON.stringify(e)}`); continue; }
  if (!['jazz', 'sacred'].includes(e.category)) errors.push(`bad category ${e.category}: ${e.title}`);
  httpsOnly(e.postUrl, e.title); httpsOnly(e.ticketUrl, e.title); httpsOnly(e.image, e.title);
  // about: 1-2 plain sentences for visitors, no source notes. image: verified direct https poster/artist photo, else "".
  e.about = typeof e.about === 'string' ? e.about.trim() : '';
  // status: '' | 'sold_out' | 'low' — verified on ticket page or artist/venue Instagram only.
  e.status = ['sold_out','low'].includes(e.status) ? e.status : '';
  e.image = typeof e.image === 'string' ? e.image.trim() : '';
  // titleHe: Hebrew name only as artist/venue spells it, else "". aboutHe: Hebrew description, else "".
  e.titleHe = typeof e.titleHe === 'string' ? e.titleHe.trim() : '';
  e.aboutHe = typeof e.aboutHe === 'string' ? e.aboutHe.trim() : '';
  if (e.about.length > 400) errors.push(`about too long (${e.about.length}): ${e.title}`);
  if (e.aboutHe.length > 400) errors.push(`aboutHe too long (${e.aboutHe.length}): ${e.title}`);
  e.id = createHash('sha1').update(`${e.date}|${e.time}|${e.title}|${e.venue}`).digest('hex').slice(0, 12);
  const key = `${e.date}|${e.time}|${e.title.toLowerCase()}|${(e.venue || '').toLowerCase()}`;
  if (seen.has(key)) continue;                        // dedupe
  seen.add(key); events.push(e);
}
events.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));

const mus = new Map();
for (const m of data.musicians ?? []) {
  if (!m.name) continue;
  httpsOnly(m.spotify, m.name); httpsOnly(m.youtube, m.name);
  if (!mus.has(m.name)) mus.set(m.name, m);
}
for (const e of events) if (!mus.has(e.musician))
  mus.set(e.musician, { name: e.musician, category: e.category, spotify: null, youtube: null });

if (errors.length) { console.error('INVALID:\n' + errors.join('\n')); process.exit(1); }
const out = { updated: today, updatedAt: new Date().toISOString(), events, musicians: [...mus.values()].sort((a, b) => a.name.localeCompare(b.name)) };
if (!checkOnly) writeFileSync(path, JSON.stringify(out, null, 2) + '\n');
console.log(`OK: ${events.length} events, ${out.musicians.length} musicians, ` +
  `${events.filter(e => mus.get(e.musician)?.spotify).length} shows with Spotify, updated=${today}${checkOnly ? ' (check only)' : ''}`);
