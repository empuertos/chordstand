CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT 'Unknown',
  key TEXT NOT NULL DEFAULT 'G',
  category TEXT NOT NULL DEFAULT 'Custom',
  bpm INTEGER NOT NULL DEFAULT 90,
  capo INTEGER NOT NULL DEFAULT 0,
  scrollSpeed INTEGER NOT NULL DEFAULT 24,
  body TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_songs_updated_at ON songs(updated_at);

INSERT OR IGNORE INTO songs (id, title, artist, key, category, bpm, capo, scrollSpeed, body, deleted, updated_at)
VALUES
(
  'bahay-kubo',
  'Bahay Kubo',
  'Traditional Filipino Folk',
  'G',
  'Folk',
  112,
  0,
  24,
  '{Intro}
[G]  [C]  [D7]  [G]

{Verse 1}
[G]Bahay kubo, kahit [C]munti
Ang ha[D7]laman doon ay sari-[G]sari
Singkamas at [C]talong, sigarilyas at ma[D7]ni
Sitaw, bataw, pa[G]tani.',
  0,
  '2026-01-01T00:00:00.000Z'
),
(
  'amazing-grace',
  'Amazing Grace',
  'Public Domain Hymn (John Newton)',
  'G',
  'Ballad',
  78,
  0,
  20,
  '{Verse 1}
A[G]mazing grace, how [C]sweet the [G]sound
That saved a wretch like [D7]me
I [G]once was lost, but [C]now am [G]found
Was [Em]blind, but [D]now I [G]see.',
  0,
  '2026-01-01T00:00:00.000Z'
);
