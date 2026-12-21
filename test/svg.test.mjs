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
  eyebrow: 'SOFTWARE DEVELOPER · CHENNAI',
  headlineSuffix: 'WEB APPS, TOOLS & INTERFACES',
  stackLine: 'web apps · Python data pipelines · dev tools in TS & Python',
  coordinatesLabel: 'SEC-01 · 13.08°N',
  handles: { chesscom: 'daikdiil' },
  packages: {
    npm: 'conventionalize',
    openVsxNamespace: 'akil4',
    openVsxExtension: 'conventionalize-vscode',
  },
  defaults: {
    contributions12m: 364,
    publicRepos: 9,
    totalStars: 3,
    topLanguages: [
      { name: 'TypeScript', pct: 43 },
      { name: 'Python', pct: 33 },
      { name: 'JavaScript', pct: 24 },
    ],
    npmLastMonth: 30,
    openVsxDownloads: 404,
    openVsxVersion: '1.1.1',
    chesscomRapid: 632,
    updatedAt: '2026-12-21',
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
  assert.equal(svg.includes('#63'), false);
  assert.equal(svg.includes('#37'), false);
  assert.ok(svg.includes('TypeScript &amp; C++ &lt;Core&gt;'));
  assert.equal(svg.includes('@import'), false);
  assert.equal(/\b(NaN|undefined)\b/.test(svg), false);
  assert.ok(svg.includes('fill="#858585"'));
  assert.equal(svg.includes('fill="#525252"'), false);
  assert.ok(svg.includes('NO BLOAT · FIRST PRINCIPLES · CHENNAI'));
});

test('renderTelemetrySvg renders live telemetry, chess.com only, cycling/climbing, and no quotes or MotoGP', () => {
  const svg = renderTelemetrySvg(
    sampleConfig,
    { ...sampleConfig.defaults, updatedAt: '2026-12-21' },
    new Date('2026-12-21T00:00:00Z')
  );

  assert.match(svg, /^<svg\b/);
  assert.ok(svg.includes('viewBox="0 0 780 220"'));
  assert.ok(svg.includes('npm 30/mo'));
  assert.ok(svg.includes('openvsx 404 (v1.1.1)'));
  assert.ok(svg.includes('364 contributions'));
  assert.ok(svg.includes('9 public repos'));
  assert.ok(svg.includes('chess.com 632 rapid'));
  assert.ok(svg.includes('cycling · climbing'));
  assert.ok(svg.includes('CHESS.COM/MEMBER/DAIKDIIL'));
  assert.ok(svg.includes('2026-12-21 UTC'));

  assert.equal(svg.includes('stars'), false);
  assert.equal(svg.includes('lichess'), false);
  assert.equal(svg.includes('MotoGP'), false);
  assert.equal(svg.includes('ApexClean'), false);
  assert.equal(svg.includes('#63'), false);
  assert.equal(svg.includes('#37'), false);
  assert.equal(svg.includes('MTB'), false);
  assert.equal(svg.includes('running'), false);
  assert.equal(svg.includes('data-quote-line'), false);

  const barWidths = [...svg.matchAll(/data-lang-bar="[^"]+"\s+x="\d+"\s+y="\d+"\s+width="(\d+)"/g)].map(
    (m) => Number.parseInt(m[1], 10)
  );
  assert.equal(barWidths.length, 3);
  const sumWidth = barWidths.reduce((a, b) => a + b, 0);
  assert.equal(sumWidth, 380);

  assert.equal(/\b(NaN|undefined)\b/.test(svg), false);
  assert.ok(svg.includes('fill="#858585"'));
  assert.equal(svg.includes('fill="#525252"'), false);
});

test('renderTelemetrySvg avoids double-escaping, clamps long top stack text, and guards missing fields', () => {
  const svg = renderTelemetrySvg(
    sampleConfig,
    {
      contributions12m: 364,
      publicRepos: undefined,
      topLanguages: [
        { name: 'Jupyter Notebook & ML', pct: 40 },
        { name: 'Objective-C++ <Legacy>', pct: 35 },
        { name: 'CoffeeScript', pct: 25 },
      ],
      npmLastMonth: 30,
      openVsxDownloads: 404,
      openVsxVersion: '1.1&<beta>',
      chesscomRapid: undefined,
      updatedAt: '2026-12-21',
    },
    new Date('2026-12-21T00:00:00Z')
  );

  assert.ok(svg.includes('1.1&amp;&lt;beta&gt;'));
  assert.equal(svg.includes('1.1&amp;amp;'), false);
  assert.equal(/\b(NaN|undefined|null)\b/.test(svg), false);

  const stackMatch = svg.match(/data-stack-summary="1"[^>]*>([^<]+)<\/text>/);
  assert.ok(stackMatch, 'expected data-stack-summary attribute on top stack text');
  const unescapedStack = stackMatch[1]
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
  assert.ok(unescapedStack.length <= 44, `stack summary too long: ${unescapedStack.length}`);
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

    const seenUrls = [];
    const fakeFetch = async (url) => {
      seenUrls.push(url);
      if (url.includes('/contributions')) return new Response('<span>400 contributions in the last year</span>');
      if (url.includes('/users/akil4/repos')) return Response.json([]);
      if (url.includes('npmjs.org')) return Response.json({ downloads: 45 });
      if (url.includes('open-vsx.org')) return Response.json({ downloadCount: 450, version: '1.2.0' });
      if (url.includes('chess.com')) return Response.json({ chess_rapid: { last: { rating: 700 } } });
      throw new Error(`Unexpected URL: ${url}`);
    };

    const dryResult = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: fakeFetch,
      nowDate: new Date('2026-12-21T00:00:00Z'),
    });

    assert.equal(dryResult.telemetry.npmLastMonth, 45);
    assert.equal(
      seenUrls.some((u) => u.includes('lichess.org')),
      false
    );
    await assert.rejects(fs.access(path.join(tmpDir, 'assets', 'hero-banner.svg')));
    const untouchedCache = JSON.parse(
      await fs.readFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), 'utf8')
    );
    assert.equal(untouchedCache.npmLastMonth, 30);

    await runUpdate({
      rootDir: tmpDir,
      dryRun: false,
      fetchFn: fakeFetch,
      nowDate: new Date('2026-12-21T00:00:00Z'),
    });

    const hero = await fs.readFile(path.join(tmpDir, 'assets', 'hero-banner.svg'), 'utf8');
    const card = await fs.readFile(path.join(tmpDir, 'assets', 'telemetry-card.svg'), 'utf8');
    const writtenCache = JSON.parse(
      await fs.readFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), 'utf8')
    );

    assert.ok(hero.startsWith('<svg'));
    assert.ok(card.includes('npm 45/mo'));
    assert.ok(card.includes('chess.com 700 rapid'));
    assert.equal(writtenCache.npmLastMonth, 45);
    assert.equal(writtenCache.chesscomRapid, 700);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('runUpdate backfills config.defaults when telemetry-cache.json is empty or corrupt', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'akil4-corrupt-cache-'));
  try {
    await fs.mkdir(path.join(tmpDir, 'data'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, 'profile.json'), JSON.stringify(sampleConfig));
    await fs.writeFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), JSON.stringify({ publicRepos: 10 }));

    const failingFetch = async () => new Response('down', { status: 503 });

    const resPartial = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: failingFetch,
      nowDate: new Date('2026-12-21T00:00:00Z'),
    });
    assert.equal(resPartial.telemetry.publicRepos, 10);
    assert.equal(resPartial.telemetry.chesscomRapid, 632);
    assert.equal(/\b(NaN|undefined)\b/.test(resPartial.telemetrySvg), false);

    await fs.writeFile(path.join(tmpDir, 'data', 'telemetry-cache.json'), '{not-valid-json');
    const resCorrupt = await runUpdate({
      rootDir: tmpDir,
      dryRun: true,
      fetchFn: failingFetch,
      nowDate: new Date('2026-12-21T00:00:00Z'),
    });
    assert.equal(resCorrupt.telemetry.publicRepos, 9);
    assert.equal(resCorrupt.telemetry.npmLastMonth, 30);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
