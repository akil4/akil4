import test from 'node:test';
import assert from 'node:assert/strict';

import {
  escapeXml,
  formatCompactNumber,
  parseContributionsHtml,
  computeLanguageShares,
  pickDailyQuote,
  wrapLines,
  mergeTelemetry,
  fetchAllTelemetry,
} from '../scripts/telemetry.mjs';

test('escapeXml escapes XML special characters', () => {
  assert.equal(
    escapeXml(`A & B <C> "D" 'E'`),
    'A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;'
  );
  assert.equal(escapeXml(null), '');
  assert.equal(escapeXml(42), '42');
});

test('formatCompactNumber formats small, thousand, and million counts cleanly', () => {
  assert.equal(formatCompactNumber(357), '357');
  assert.equal(formatCompactNumber(1000), '1k');
  assert.equal(formatCompactNumber(1250), '1.3k');
  assert.equal(formatCompactNumber(1200000), '1.2M');
  assert.equal(formatCompactNumber(Number.NaN), '0');
});

test('parseContributionsHtml handles newlines, commas, zero, and missing data', () => {
  assert.equal(
    parseContributionsHtml('<h2>357\n      contributions\n        in the last year</h2>'),
    357
  );
  assert.equal(
    parseContributionsHtml('<span>1,240 contributions in the last year</span>'),
    1240
  );
  assert.equal(
    parseContributionsHtml('<span>0 contributions in the last year</span>'),
    0
  );
  assert.equal(parseContributionsHtml('<div>unexpected html</div>'), null);
});

test('computeLanguageShares aggregates bytes and normalizes top languages to 100', () => {
  const shares = computeLanguageShares(
    [
      { TypeScript: 800, JavaScript: 200 },
      { TypeScript: 200, Python: 1000, CSS: 100 },
      {},
    ],
    3
  );
  // Python 1000/2200 (45.45%), TypeScript 1000/2200 (45.45%), JavaScript 200/2200 (9.09%)
  assert.deepEqual(shares, [
    { name: 'Python', pct: 46 },
    { name: 'TypeScript', pct: 45 },
    { name: 'JavaScript', pct: 9 },
  ]);
  const total = shares.reduce((sum, item) => sum + item.pct, 0);
  assert.equal(total, 100);
  assert.deepEqual(computeLanguageShares([{}]), []);
});

test('pickDailyQuote selects deterministically by UTC day of year', () => {
  const quotes = [
    { text: 'Q0', author: 'A0' },
    { text: 'Q1', author: 'A1' },
    { text: 'Q2', author: 'A2' },
  ];
  const day1 = pickDailyQuote(quotes, new Date('2026-01-01T12:00:00Z'));
  const day2 = pickDailyQuote(quotes, new Date('2026-01-02T12:00:00Z'));
  const day4 = pickDailyQuote(quotes, new Date('2026-01-04T12:00:00Z'));
  assert.notEqual(day1.text, day2.text);
  assert.equal(day4.text, day1.text);
});

test('wrapLines wraps at word boundaries and clamps to maxLines with ellipsis', () => {
  const quote =
    'It is the privilege of the gods to want nothing, and of godlike men to want little.';
  const wrapped = wrapLines(quote, 44, 2);
  assert.ok(wrapped.length <= 2);
  for (const line of wrapped) {
    assert.ok(line.length <= 44, `line exceeded 44 chars: ${line}`);
  }
  assert.equal(wrapped.join(' '), quote);

  const clamped = wrapLines(
    'This is an exceptionally long book title that definitely cannot fit inside two short lines of svg text.',
    28,
    2
  );
  assert.equal(clamped.length, 2);
  assert.ok(clamped[1].endsWith('...'));
  assert.ok(clamped[1].length <= 28);
});

test('mergeTelemetry keeps cached metrics when partial update has invalid or missing values', () => {
  const previous = {
    contributions12m: 357,
    publicRepos: 7,
    totalStars: 4,
    topLanguages: [{ name: 'TypeScript', pct: 100 }],
    npmLastMonth: 20,
    openVsxDownloads: 70,
    openVsxVersion: '1.0.1',
    lichessRapid: 1328,
    chesscomRapid: 632,
    updatedAt: '2026-12-08',
  };

  const merged = mergeTelemetry(
    previous,
    {
      npmLastMonth: 25,
      lichessRapid: null,
      chesscomRapid: Number.NaN,
      contributions12m: -1,
      topLanguages: [],
    },
    '2026-12-09'
  );

  assert.equal(merged.npmLastMonth, 25);
  assert.equal(merged.lichessRapid, 1328);
  assert.equal(merged.chesscomRapid, 632);
  assert.equal(merged.contributions12m, 357);
  assert.deepEqual(merged.topLanguages, [{ name: 'TypeScript', pct: 100 }]);
  assert.equal(merged.updatedAt, '2026-12-09');
});

test('fetchAllTelemetry isolates source failures, skips forks, and forwards auth/UA headers', async () => {
  const seenCalls = [];
  const fakeFetch = async (url, init = {}) => {
    seenCalls.push({ url, headers: init.headers || {} });

    if (url === 'https://github.com/users/akil4/contributions') {
      return new Response('<span>412 contributions in the last year</span>', { status: 200 });
    }
    if (url.startsWith('https://api.github.com/users/akil4/repos')) {
      return Response.json([
        {
          name: 'own-repo',
          fork: false,
          stargazers_count: 5,
          languages_url: 'https://api.github.com/repos/akil4/own-repo/languages',
        },
        {
          name: 'forked-repo',
          fork: true,
          stargazers_count: 99,
          languages_url: 'https://api.github.com/repos/akil4/forked-repo/languages',
        },
      ]);
    }
    if (url === 'https://api.github.com/repos/akil4/own-repo/languages') {
      return Response.json({ TypeScript: 700, Python: 300 });
    }
    if (url === 'https://api.npmjs.org/downloads/point/last-month/conventionalize') {
      return Response.json({ downloads: 33 });
    }
    if (url === 'https://open-vsx.org/api/akil4/conventionalize-vscode') {
      return Response.json({ downloadCount: 85, version: '1.0.2' });
    }
    if (url === 'https://lichess.org/api/user/akil4') {
      return new Response('Service Unavailable', { status: 503 });
    }
    if (url === 'https://api.chess.com/pub/player/daikdiil/stats') {
      throw new Error('network timeout');
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const config = {
    username: 'akil4',
    handles: { lichess: 'akil4', chesscom: 'daikdiil' },
    packages: {
      npm: 'conventionalize',
      openVsxNamespace: 'akil4',
      openVsxExtension: 'conventionalize-vscode',
    },
  };

  const partial = await fetchAllTelemetry(config, { fetchFn: fakeFetch, token: 'gh-test-token' });

  assert.equal(partial.contributions12m, 412);
  assert.equal(partial.publicRepos, 1);
  assert.equal(partial.totalStars, 5);
  assert.deepEqual(partial.topLanguages, [
    { name: 'TypeScript', pct: 70 },
    { name: 'Python', pct: 30 },
  ]);
  assert.equal(partial.npmLastMonth, 33);
  assert.equal(partial.openVsxDownloads, 85);
  assert.equal(partial.openVsxVersion, '1.0.2');
  assert.equal(partial.lichessRapid, undefined);
  assert.equal(partial.chesscomRapid, undefined);

  const ghReposCall = seenCalls.find((c) => c.url.includes('/users/akil4/repos'));
  assert.equal(ghReposCall.headers.Authorization, 'Bearer gh-test-token');
  const chessCall = seenCalls.find((c) => c.url.includes('api.chess.com'));
  assert.ok(
    typeof chessCall.headers['User-Agent'] === 'string' &&
      chessCall.headers['User-Agent'].length > 0
  );
  assert.equal(
    seenCalls.some((c) => c.url.includes('forked-repo')),
    false
  );
});

test('fetchAllTelemetry handles HTTP 200 malformed payloads, invalid types, and partial repo language failures', async () => {
  const fakeFetch = async (url) => {
    if (url.includes('/contributions')) {
      return new Response('<html>error</html>', { status: 200 });
    }
    if (url.includes('/users/akil4/repos')) {
      return Response.json([
        {
          name: 'repo-ok',
          fork: false,
          stargazers_count: 2,
          languages_url: 'https://api.github.com/repos/akil4/repo-ok/languages',
        },
        {
          name: 'repo-bad-lang',
          fork: false,
          stargazers_count: 3,
          languages_url: 'https://api.github.com/repos/akil4/repo-bad-lang/languages',
        },
      ]);
    }
    if (url.includes('repo-ok/languages')) {
      return Response.json({ TypeScript: 800, Python: 200 });
    }
    if (url.includes('repo-bad-lang/languages')) {
      return new Response('rate limited', { status: 500 });
    }
    if (url.includes('npmjs.org')) {
      return Response.json({ downloads: 'bad-number' });
    }
    if (url.includes('open-vsx.org')) {
      return new Response('not json at all', { status: 200 });
    }
    if (url.includes('lichess.org')) {
      return Response.json({ perfs: { rapid: { rating: -5 } } });
    }
    if (url.includes('chess.com')) {
      return Response.json({ chess_rapid: { last: { rating: 'nan' } } });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const config = {
    username: 'akil4',
    handles: { lichess: 'akil4', chesscom: 'daikdiil' },
    packages: {
      npm: 'conventionalize',
      openVsxNamespace: 'akil4',
      openVsxExtension: 'conventionalize-vscode',
    },
  };

  const partial = await fetchAllTelemetry(config, { fetchFn: fakeFetch });

  assert.equal(partial.contributions12m, undefined);
  assert.equal(partial.publicRepos, 2);
  assert.equal(partial.totalStars, 5);
  assert.deepEqual(partial.topLanguages, [
    { name: 'TypeScript', pct: 80 },
    { name: 'Python', pct: 20 },
  ]);
  assert.equal(partial.npmLastMonth, undefined);
  assert.equal(partial.openVsxDownloads, undefined);
  assert.equal(partial.openVsxVersion, undefined);
  assert.equal(partial.lichessRapid, undefined);
  assert.equal(partial.chesscomRapid, undefined);
});

test('fetchAllTelemetry excludes the profile repo itself from topLanguages while counting publicRepos', async () => {
  const seenUrls = [];
  const fakeFetch = async (url) => {
    seenUrls.push(url);
    if (url.includes('/contributions')) return new Response('<span>356 contributions in the last year</span>');
    if (url.includes('/users/akil4/repos')) {
      return Response.json([
        {
          name: 'akil4',
          fork: false,
          stargazers_count: 1,
          languages_url: 'https://api.github.com/repos/akil4/akil4/languages',
        },
        {
          name: 'conventionalize',
          fork: false,
          stargazers_count: 4,
          languages_url: 'https://api.github.com/repos/akil4/conventionalize/languages',
        },
      ]);
    }
    if (url.includes('/repos/akil4/akil4/languages')) {
      return Response.json({ JavaScript: 99999 });
    }
    if (url.includes('/repos/akil4/conventionalize/languages')) {
      return Response.json({ TypeScript: 800, Python: 200 });
    }
    return new Response('{}', { status: 404 });
  };

  const partial = await fetchAllTelemetry(
    {
      username: 'akil4',
      handles: { lichess: 'akil4', chesscom: 'daikdiil' },
      packages: { npm: 'conventionalize', openVsxNamespace: 'akil4', openVsxExtension: 'conventionalize-vscode' },
    },
    { fetchFn: fakeFetch }
  );

  assert.equal(partial.publicRepos, 2);
  assert.equal(partial.totalStars, 5);
  assert.deepEqual(partial.topLanguages, [
    { name: 'TypeScript', pct: 80 },
    { name: 'Python', pct: 20 },
  ]);
  assert.equal(
    seenUrls.some((u) => u.includes('/repos/akil4/akil4/languages')),
    false
  );
});
