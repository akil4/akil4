import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { renderHeroSvg, renderTelemetrySvg } from '../scripts/svg.mjs';
import { runUpdate } from '../scripts/update-profile.mjs';

const sampleConfig = {
  username: 'akil4',
  displayName: 'AKIL S',
  eyebrow: 'FULL-STACK DEVELOPER · CHENNAI',
  headlineSuffix: 'WEB APPS, APIS & DEV TOOLS',
  stackLine: 'TypeScript · React · Next.js · Python · Node.js · PostgreSQL',
  coordinatesLabel: 'SEC-01 · 13.08°N',
  handles: { lichess: 'akil4', chesscom: 'daikdiil' },
  packages: {
    npm: 'conventionalize',
    openVsxNamespace: 'akil4',
    openVsxExtension: 'conventionalize-vscode',
  },
  currentlyReading: '',
  quotes: [
    { text: 'Happy indeed we live, we who possess nothing.', author: 'Dhammapada 200' },
    {
      text: 'The fault lies not in possessions themselves, but in the attachment to them.',
      author: 'Mahavira',
    },
    {
      text: 'It is the privilege of the gods to want nothing, and of godlike men to want little.',
      author: 'Diogenes',
    },
  ],
  defaults: {
    contributions12m: 357,
    publicRepos: 7,
    totalStars: 4,
    topLanguages: [
      { name: 'TypeScript', pct: 37 },
      { name: 'JavaScript', pct: 36 },
      { name: 'Python', pct: 27 },
    ],
    npmLastMonth: 20,
    openVsxDownloads: 70,
    openVsxVersion: '1.0.1',
    lichessRapid: 1328,
    chesscomRapid: 632,
    updatedAt: '2026-12-08',
  },
};

test('renderHeroSvg outputs Pit-Wall 780x156 SVG without external fonts or unescaped chars', () => {
  const svg = renderHeroSvg({
    ...sampleConfig,
    stackLine: 'TypeScript & C++ <Core>',
  });

  assert.match(svg, /^<svg\b/);
  assert.ok(svg.includes('viewBox="0 0 780 156"'));
  assert.ok(svg.includes('#080808'));
  assert.ok(svg.includes('#E10600'));
  assert.ok(svg.includes('AKIL S'));
  assert.ok(svg.includes('SEC-01 · 13.08°N'));
  assert.ok(svg.includes('TypeScript &amp; C++ &lt;Core&gt;'));
  assert.equal(svg.includes('@import'), false);
  assert.equal(/\b(NaN|undefined)\b/.test(svg), false);
  assert.ok(svg.includes('fill="#858585"'));
  assert.equal(svg.includes('fill="#525252"'), false);
  assert.ok(svg.includes('NO BLOAT · FIRST PRINCIPLES · CHENNAI'));
});

test('renderTelemetrySvg renders live telemetry, proportional bars, and daily quote', () => {
  const svg = renderTelemetrySvg(
    sampleConfig,
    { ...sampleConfig.defaults, updatedAt: '2026-12-09' },
    new Date('2026-12-09T00:00:00Z')
  );

  assert.match(svg, /^<svg\b/);
  assert.ok(svg.includes('viewBox="0 0 780 244"'));
  assert.ok(svg.includes('npm 20/mo'));
  assert.ok(svg.includes('openvsx 70 (v1.0.1)'));
  assert.ok(svg.includes('357 contributions'));
  assert.ok(svg.includes('7 public repos'));
  assert.ok(svg.includes('lichess 1328 rapid'));
  assert.equal(svg.includes('stars'), false);
  assert.equal(svg.includes('chess.com'), false);
  assert.ok(svg.includes('MotoGP (#63 / #37) · ApexClean'));
  assert.ok(svg.includes('29&quot; MTB · climbing · running'));
  assert.ok(svg.includes('2026-12-09 UTC'));

  const barWidths = [...svg.matchAll(/data-lang-bar="[^"]+"\s+x="\d+"\s+y="\d+"\s+width="(\d+)"/g)].map(
    (m) => Number.parseInt(m[1], 10)
  );
  assert.equal(barWidths.length, 3);
  const sumWidth = barWidths.reduce((a, b) => a + b, 0);
  assert.equal(sumWidth, 380);

  const quoteLines = [...svg.matchAll(/data-quote-line="\d+"/g)];
  assert.ok(quoteLines.length >= 1 && quoteLines.length <= 2);
  assert.equal(/\b(NaN|undefined)\b/.test(svg), false);
  assert.ok(svg.includes('fill="#858585"'));
  assert.equal(svg.includes('fill="#525252"'), false);
});

test('renderTelemetrySvg escapes currentlyReading XML characters safely', () => {
  const svg = renderTelemetrySvg(
    { ...sampleConfig, currentlyReading: 'Siddhartha & Co <Draft>' },
    sampleConfig.defaults,
    new Date('2026-12-09T00:00:00Z')
  );

  assert.ok(svg.includes('reading:'));
  assert.ok(svg.includes('Siddhartha &amp; Co &lt;Draft&gt;'));
  assert.equal(svg.includes('<Draft>'), false);
});

test('runUpdate respects dryRun and writes SVGs and cache only when dryRun is false', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'akil4-profile-test-'));
  try {
    await fs.mkdir(path.join(tmpDir, 'data'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'profile.json'), JSON.stringify(sampleConfig));
    await fs.writeFile(
      path.join(tmpDir, 'data', 'telemetry-cache.json'),
      JSON.stringify(sampleConfig.defaults)
    );

    const fakeFetch = async (url) => {
      if (url.includes('/contributions')) return new Response('<span>400 contributions in the last year</span>');
      if (url.includes('/users/akil4/repos')) return Response.json([]);
      if (url.includes('npmjs.org')) return Response.json({ downloads: 45 });
      if (url.includes('open-vsx.org')) return Response.json({ downloadCount: 99, version: '1.1.0' });
      if (url.includes('lichess.org')) return Response.json({ perfs: { rapid: { rating: 1400 } } });
      if (url.includes('chess.com')) return Response.json({ chess_rapid: { last: { rating: 700 } } });
      throw new Error(`Unexpected URL: ${url}`);
    };

    const dryResult = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: fakeFetch,
      nowDate: new Date('2026-12-09T00:00:00Z'),
    });

    assert.equal(dryResult.telemetry.npmLastMonth, 45);
    await assert.rejects(fs.access(path.join(tmpDir, 'assets', 'hero-banner.svg')));
    const untouchedCache = JSON.parse(
      await fs.readFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), 'utf8')
    );
    assert.equal(untouchedCache.npmLastMonth, 20);

    await runUpdate({
      rootDir: tmpDir,
      dryRun: false,
      fetchFn: fakeFetch,
      nowDate: new Date('2026-12-09T00:00:00Z'),
    });

    const hero = await fs.readFile(path.join(tmpDir, 'assets', 'hero-banner.svg'), 'utf8');
    const card = await fs.readFile(path.join(tmpDir, 'assets', 'telemetry-card.svg'), 'utf8');
    const writtenCache = JSON.parse(
      await fs.readFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), 'utf8')
    );

    assert.ok(hero.startsWith('<svg'));
    assert.ok(card.includes('npm 45/mo'));
    assert.equal(writtenCache.npmLastMonth, 45);
    assert.equal(writtenCache.lichessRapid, 1400);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('renderTelemetrySvg avoids double-escaping, clamps long top stack and reading text, and guards missing fields', () => {
  const svg = renderTelemetrySvg(
    {
      ...sampleConfig,
      currentlyReading: 'The Extremely Long Ascetic Philosophy Anthology Volume Twelve',
      quotes: [
        {
          text: 'Detachment from every unnecessary possession frees the mind completely from restless attachment across every waking hour of life.',
          author: 'Ancient Thinker & Sage <Test>',
        },
      ],
    },
    {
      contributions12m: 357,
      publicRepos: undefined,
      totalStars: undefined,
      topLanguages: [
        { name: 'Jupyter Notebook & ML', pct: 40 },
        { name: 'Objective-C++ <Legacy>', pct: 35 },
        { name: 'CoffeeScript', pct: 25 },
      ],
      npmLastMonth: 20,
      openVsxDownloads: 70,
      openVsxVersion: '1.0&<beta>',
      lichessRapid: undefined,
      chesscomRapid: null,
      updatedAt: '2026-12-09',
    },
    new Date('2026-12-09T00:00:00Z')
  );

  assert.ok(svg.includes('1.0&amp;&lt;beta&gt;'));
  assert.equal(svg.includes('1.0&amp;amp;'), false);
  assert.equal(/\b(NaN|undefined|null)\b/.test(svg), false);

  const stackMatch = svg.match(/data-stack-summary="1"[^>]*>([^<]+)<\/text>/);
  assert.ok(stackMatch, 'expected data-stack-summary attribute on top stack text');
  const unescapedStack = stackMatch[1]
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
  assert.ok(unescapedStack.length <= 44, `stack summary too long: ${unescapedStack.length}`);

  const readingMatch = svg.match(/reading:\s*([^<]+)<\/text>/);
  assert.ok(readingMatch && readingMatch[1].endsWith('...'));
  assert.ok(readingMatch[1].length <= 34);

  const quoteMatch = svg.match(/data-quote-line="1"[^>]*>([^<]+)<\/text>/);
  assert.ok(quoteMatch && quoteMatch[1].includes('...'));
});

test('runUpdate backfills config.defaults when telemetry-cache.json is empty or corrupt', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'akil4-corrupt-cache-'));
  try {
    await fs.mkdir(path.join(tmpDir, 'data'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'profile.json'), JSON.stringify(sampleConfig));
    await fs.writeFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), JSON.stringify({ publicRepos: 9 }));

    const failingFetch = async () => new Response('down', { status: 503 });

    const resPartial = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: failingFetch,
      nowDate: new Date('2026-12-09T00:00:00Z'),
    });
    assert.equal(resPartial.telemetry.publicRepos, 9);
    assert.equal(resPartial.telemetry.lichessRapid, 1328);
    assert.equal(resPartial.telemetry.chesscomRapid, 632);
    assert.equal(/\b(NaN|undefined)\b/.test(resPartial.telemetrySvg), false);

    await fs.writeFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), '{not-valid-json');
    const resCorrupt = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: failingFetch,
      nowDate: new Date('2026-12-09T00:00:00Z'),
    });
    assert.equal(resCorrupt.telemetry.publicRepos, 7);
    assert.equal(resCorrupt.telemetry.npmLastMonth, 20);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
