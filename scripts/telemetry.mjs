/**
 * Escape XML/SVG special characters for safe text interpolation.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeXml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Format large counts compactly while preserving smaller exact numbers.
 * @param {number} value
 * @returns {string}
 */
export function formatCompactNumber(value) {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value < 1000) return String(Math.round(value));
  if (value < 1_000_000) {
    const k = (value / 1000).toFixed(1).replace(/\.0$/, '');
    return `${k}k`;
  }
  const m = (value / 1_000_000).toFixed(1).replace(/\.0$/, '');
  return `${m}M`;
}

/**
 * Parse 12-month contribution count from GitHub's public contributions HTML fragment.
 * @param {string} html
 * @returns {number | null}
 */
export function parseContributionsHtml(html) {
  if (typeof html !== 'string') return null;
  const match = html.match(/([\d,]+)\s+contributions?\s+in the last year/i);
  if (!match) return null;
  const parsed = Number.parseInt(match[1].replaceAll(',', ''), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Aggregate language byte counts across repositories and normalize top shares to 100%.
 * @param {Array<Record<string, number>>} languageMaps
 * @param {number} [limit=3]
 * @returns {Array<{ name: string, pct: number }>}
 */
export function computeLanguageShares(languageMaps, limit = 3) {
  if (!Array.isArray(languageMaps) || limit <= 0) return [];

  const totals = new Map();
  for (const map of languageMaps) {
    if (!map || typeof map !== 'object') continue;
    for (const [name, bytes] of Object.entries(map)) {
      if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) continue;
      totals.set(name, (totals.get(name) ?? 0) + bytes);
    }
  }

  const ranked = [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);

  const sum = ranked.reduce((acc, [, bytes]) => acc + bytes, 0);
  if (sum <= 0) return [];

  const rows = ranked.map(([name, bytes]) => {
    const exact = (bytes / sum) * 100;
    const floorPct = Math.floor(exact);
    return { name, pct: floorPct, remainder: exact - floorPct };
  });

  let remaining = 100 - rows.reduce((acc, row) => acc + row.pct, 0);
  const byRemainder = [...rows].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remaining && i < byRemainder.length; i++) {
    byRemainder[i].pct += 1;
  }

  return rows.map(({ name, pct }) => ({ name, pct }));
}

/**
 * Pick a deterministic philosophy quote for the current UTC day of year.
 * @param {Array<{ text: string, author: string }>} quotes
 * @param {Date} [date=new Date()]
 * @returns {{ text: string, author: string }}
 */
export function pickDailyQuote(quotes, date = new Date()) {
  if (!Array.isArray(quotes) || quotes.length === 0) {
    return { text: '', author: '' };
  }
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const currentUtcDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dayIndex = Math.floor((currentUtcDay - startOfYear) / 86_400_000);
  return quotes[((dayIndex % quotes.length) + quotes.length) % quotes.length];
}

/**
 * Wrap text on word boundaries within maxChars per line, clamping to maxLines.
 * @param {string} text
 * @param {number} [maxChars=42]
 * @param {number} [maxLines=2]
 * @returns {string[]}
 */
export function wrapLines(text, maxChars = 42, maxLines = 2) {
  const normalized = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (!normalized || maxLines <= 0 || maxChars <= 3) return [];

  const words = normalized.split(' ');
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (lines.length + 1 >= maxLines) {
      const base = current || word.slice(0, maxChars - 3);
      const trimmed = base.length + 3 <= maxChars ? base : base.slice(0, maxChars - 3).trimEnd();
      lines.push(`${trimmed}...`);
      return lines;
    }

    if (current) {
      lines.push(current);
      current = word.length <= maxChars ? word : word.slice(0, maxChars);
    } else {
      lines.push(word.slice(0, maxChars));
      current = '';
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

const isNonNegativeInt = (value) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

/**
 * Merge partial live metrics onto cached telemetry without clobbering on missing/invalid fields.
 * @param {object} previous
 * @param {object} partial
 * @param {string} updatedAt
 * @returns {object}
 */
export function mergeTelemetry(previous, partial = {}, updatedAt) {
  const numericFields = [
    'contributions12m',
    'publicRepos',
    'totalStars',
    'npmLastMonth',
    'openVsxDownloads',
    'lichessRapid',
    'chesscomRapid',
  ];

  const next = { ...previous };
  for (const field of numericFields) {
    if (isNonNegativeInt(partial[field])) {
      next[field] = Math.round(partial[field]);
    }
  }

  if (typeof partial.openVsxVersion === 'string' && partial.openVsxVersion.trim()) {
    next.openVsxVersion = partial.openVsxVersion.trim();
  }

  if (Array.isArray(partial.topLanguages) && partial.topLanguages.length > 0) {
    next.topLanguages = partial.topLanguages;
  }

  next.updatedAt = updatedAt;
  return next;
}

async function fetchWithTimeout(fetchFn, url, headers = {}) {
  const response = await fetchFn(url, {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response;
}

async function fetchJsonOrNull(fetchFn, url, headers = {}) {
  try {
    const response = await fetchWithTimeout(fetchFn, url, headers);
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchTextOrNull(fetchFn, url, headers = {}) {
  try {
    const response = await fetchWithTimeout(fetchFn, url, headers);
    return await response.text();
  } catch {
    return null;
  }
}

/**
 * Fetch live telemetry from GitHub, npm, Open VSX, Lichess, and Chess.com concurrently.
 * Any failed source returns undefined for its fields rather than throwing.
 * @param {object} config
 * @param {{ fetchFn?: typeof fetch, token?: string }} [options]
 * @returns {Promise<object>}
 */
export async function fetchAllTelemetry(config, { fetchFn = fetch, token = '' } = {}) {
  const ghHeaders = {
    'User-Agent': `${config.username}-profile-telemetry`,
    Accept: 'application/vnd.github+json',
  };
  if (token) {
    ghHeaders.Authorization = `Bearer ${token}`;
  }

  const chessHeaders = {
    'User-Agent': `${config.username}-profile-telemetry (github.com/${config.username})`,
  };

  const npmPkg = encodeURIComponent(config.packages.npm);
  const ovsxNs = encodeURIComponent(config.packages.openVsxNamespace);
  const ovsxExt = encodeURIComponent(config.packages.openVsxExtension);
  const lichessUser = config.handles?.lichess ? encodeURIComponent(config.handles.lichess) : '';
  const chesscomUser = config.handles?.chesscom ? encodeURIComponent(config.handles.chesscom) : '';

  const [contribRes, reposRes, npmRes, ovsxRes, lichessRes, chesscomRes] =
    await Promise.allSettled([
      fetchTextOrNull(fetchFn, `https://github.com/users/${encodeURIComponent(config.username)}/contributions`, {
        'User-Agent': ghHeaders['User-Agent'],
      }),
      fetchJsonOrNull(
        fetchFn,
        `https://api.github.com/users/${encodeURIComponent(config.username)}/repos?per_page=100&type=owner`,
        ghHeaders
      ),
      fetchJsonOrNull(fetchFn, `https://api.npmjs.org/downloads/point/last-month/${npmPkg}`),
      fetchJsonOrNull(fetchFn, `https://open-vsx.org/api/${ovsxNs}/${ovsxExt}`),
      lichessUser
        ? fetchJsonOrNull(fetchFn, `https://lichess.org/api/user/${lichessUser}`)
        : Promise.resolve(null),
      chesscomUser
        ? fetchJsonOrNull(fetchFn, `https://api.chess.com/pub/player/${chesscomUser}/stats`, chessHeaders)
        : Promise.resolve(null),
    ]);

  const partial = {};

  if (contribRes.status === 'fulfilled' && contribRes.value) {
    const count = parseContributionsHtml(contribRes.value);
    if (count !== null) partial.contributions12m = count;
  }

  if (reposRes.status === 'fulfilled' && Array.isArray(reposRes.value)) {
    const ownedRepos = reposRes.value.filter((repo) => repo && !repo.fork);
    partial.publicRepos = ownedRepos.length;
    partial.totalStars = ownedRepos.reduce(
      (sum, repo) => sum + (Number.isFinite(repo.stargazers_count) ? repo.stargazers_count : 0),
      0
    );

    const profileRepo = String(config.username || '').toLowerCase();
    const languageMaps = await Promise.all(
      ownedRepos
        .filter(
          (repo) =>
            typeof repo.languages_url === 'string' &&
            repo.languages_url &&
            String(repo.name || '').toLowerCase() !== profileRepo
        )
        .map((repo) => fetchJsonOrNull(fetchFn, repo.languages_url, ghHeaders))
    );
    const shares = computeLanguageShares(languageMaps, 3);
    if (shares.length > 0) {
      partial.topLanguages = shares;
    }
  }

  if (npmRes.status === 'fulfilled' && npmRes.value && isNonNegativeInt(npmRes.value.downloads)) {
    partial.npmLastMonth = npmRes.value.downloads;
  }

  if (ovsxRes.status === 'fulfilled' && ovsxRes.value) {
    if (isNonNegativeInt(ovsxRes.value.downloadCount)) {
      partial.openVsxDownloads = ovsxRes.value.downloadCount;
    }
    if (typeof ovsxRes.value.version === 'string' && ovsxRes.value.version.trim()) {
      partial.openVsxVersion = ovsxRes.value.version.trim();
    }
  }

  const lichessRapid = lichessRes.status === 'fulfilled' ? lichessRes.value?.perfs?.rapid?.rating : null;
  if (isNonNegativeInt(lichessRapid)) {
    partial.lichessRapid = lichessRapid;
  }

  const chesscomRapid =
    chesscomRes.status === 'fulfilled' ? chesscomRes.value?.chess_rapid?.last?.rating : null;
  if (isNonNegativeInt(chesscomRapid)) {
    partial.chesscomRapid = chesscomRapid;
  }

  return partial;
}
