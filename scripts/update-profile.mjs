import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchAllTelemetry, mergeTelemetry } from './telemetry.mjs';
import { renderHeroSvg, renderTelemetrySvg } from './svg.mjs';

async function readJsonIfExists(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Load profile config and cached telemetry, fetch live metrics, render SVGs, and optionally write outputs.
 * @param {{ rootDir?: string, dryRun?: boolean, fetchFn?: typeof fetch, token?: string, nowDate?: Date }} [options]
 * @returns {Promise<{ telemetry: object, heroSvg: string, telemetrySvg: string }>}
 */
export async function runUpdate({
  rootDir = process.cwd(),
  dryRun = false,
  fetchFn = fetch,
  token = process.env.GITHUB_TOKEN || '',
  nowDate = new Date(),
} = {}) {
  const configPath = path.join(rootDir, 'profile.json');
  const cachePath = path.join(rootDir, 'data', 'telemetry-cache.json');
  const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  const rawCache = await readJsonIfExists(cachePath);
  const cachePatch =
    rawCache && typeof rawCache === 'object' && !Array.isArray(rawCache) ? rawCache : {};
  const cached = mergeTelemetry(
    config.defaults,
    cachePatch,
    typeof cachePatch.updatedAt === 'string' && cachePatch.updatedAt.trim()
      ? cachePatch.updatedAt.trim()
      : config.defaults.updatedAt
  );

  const partial = await fetchAllTelemetry(config, { fetchFn, token });
  const updatedAt = nowDate.toISOString().slice(0, 10);
  const telemetry = mergeTelemetry(cached, partial, updatedAt);

  const heroSvg = renderHeroSvg(config);
  const telemetrySvg = renderTelemetrySvg(config, telemetry, nowDate);

  if (!dryRun) {
    await fs.mkdir(path.join(rootDir, 'assets'), { recursive: true });
    await fs.mkdir(path.join(rootDir, 'data'), { recursive: true });
    await Promise.all([
      fs.writeFile(path.join(rootDir, 'assets', 'hero-banner.svg'), heroSvg, 'utf8'),
      fs.writeFile(path.join(rootDir, 'assets', 'telemetry-card.svg'), telemetrySvg, 'utf8'),
      fs.writeFile(cachePath, `${JSON.stringify(telemetry, null, 2)}\n`, 'utf8'),
    ]);
  }

  return { telemetry, heroSvg, telemetrySvg };
}

const isEntrypoint =
  process.argv[1] && path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isEntrypoint) {
  const dryRun = process.argv.includes('--dry-run');
  const result = await runUpdate({ dryRun });
  console.log(
    `${dryRun ? '[dry-run] ' : ''}Updated telemetry (${result.telemetry.updatedAt}): ` +
      `commits/contribs=${result.telemetry.contributions12m}, repos=${result.telemetry.publicRepos}, ` +
      `npm=${result.telemetry.npmLastMonth}, openvsx=${result.telemetry.openVsxDownloads}, ` +
      `lichess=${result.telemetry.lichessRapid}, chesscom=${result.telemetry.chesscomRapid}`
  );
}
