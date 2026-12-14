import {
  escapeXml,
  formatCompactNumber,
  pickDailyQuote,
  wrapLines,
} from './telemetry.mjs';

const SANS_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';
const MONO_FONT = 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace';
const BAR_COLORS = ['#E10600', '#A3A3A3', '#3F3F46'];

/**
 * Render the 780x156 Pit-Wall Telemetry hero banner SVG.
 * Uses explicit system font stacks only (GitHub camo proxy blocks external fonts).
 * @param {object} config
 * @returns {string}
 */
export function renderHeroSvg(config) {
  const eyebrow = escapeXml(config.eyebrow || 'FULL-STACK DEVELOPER');
  const displayName = escapeXml(config.displayName || config.username || 'AKIL S');
  const headlineSuffix = escapeXml(config.headlineSuffix || 'WEB APPS, TOOLS & INTERFACES');
  const stackLine = escapeXml(config.stackLine || '');
  const coordinates = escapeXml(config.coordinatesLabel || 'SEC-01');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 156" width="780" height="156" role="img" aria-label="${displayName} — ${headlineSuffix}">
  <rect width="780" height="156" fill="#080808" />
  <rect x="0.5" y="0.5" width="779" height="155" fill="none" stroke="#262626" />
  <rect x="0" y="0" width="780" height="4" fill="#E10600" />

  <!-- Subtle cycling & climbing elevation contour -->
  <path d="M600 84 L628 54 L648 68 L676 36 L704 64 L726 46 L756 60" fill="none" stroke="#262626" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="676" cy="36" r="2.5" fill="#E10600" />

  <!-- Minimal geometric chess knight silhouette -->
  <path d="M722 108 L744 108 L742 100 L738 88 L741 78 L733 73 L731 69 L725 75 L720 80 L724 84 L730 83 L727 93 L722 102 Z" fill="none" stroke="#3F3F46" stroke-width="1.25" stroke-linejoin="round" />

  <circle cx="28" cy="32" r="3.5" fill="#E10600" />
  <text x="40" y="36" fill="#E10600" font-family='${MONO_FONT}' font-size="11" font-weight="700" letter-spacing="1.8">${eyebrow}</text>

  <text x="24" y="78" font-family='${SANS_FONT}' letter-spacing="0.4">
    <tspan fill="#FAFAFA" font-size="27" font-weight="800">${displayName}</tspan>
    <tspan fill="#E10600" font-size="25" font-weight="800"> / </tspan>
    <tspan fill="#D4D4D4" font-size="20" font-weight="700">${headlineSuffix}</tspan>
  </text>

  <text x="24" y="108" fill="#A3A3A3" font-family='${MONO_FONT}' font-size="12">${stackLine}</text>

  <line x1="24" y1="122" x2="756" y2="122" stroke="#181818" stroke-width="1" />
  <text x="24" y="140" fill="#858585" font-family='${MONO_FONT}' font-size="10.5" letter-spacing="1.1">NO BLOAT · FIRST PRINCIPLES · CHENNAI</text>
  <text x="756" y="140" fill="#858585" font-family='${MONO_FONT}' font-size="10.5" letter-spacing="1.1" text-anchor="end">${coordinates}</text>
</svg>
`;
}

function buildLanguageBarRects(topLanguages, xStart = 24, y = 142, totalWidth = 380) {
  if (!Array.isArray(topLanguages) || topLanguages.length === 0) {
    return `<rect data-lang-bar="other" x="${xStart}" y="${y}" width="${totalWidth}" height="7" fill="#262626" />`;
  }

  const pctSum = topLanguages.reduce((sum, item) => sum + (item.pct > 0 ? item.pct : 0), 0);
  if (pctSum <= 0) {
    return `<rect data-lang-bar="other" x="${xStart}" y="${y}" width="${totalWidth}" height="7" fill="#262626" />`;
  }

  let currentX = xStart;
  let usedWidth = 0;
  return topLanguages
    .map((lang, index) => {
      const isLast = index === topLanguages.length - 1;
      const width = isLast
        ? Math.max(0, totalWidth - usedWidth)
        : Math.max(0, Math.round((lang.pct / pctSum) * totalWidth));
      const rect = `<rect data-lang-bar="${escapeXml(lang.name)}" x="${currentX}" y="${y}" width="${width}" height="7" fill="${BAR_COLORS[index] || '#525252'}" />`;
      currentX += width;
      usedWidth += width;
      return rect;
    })
    .join('\n  ');
}

function renderReadingBlock(config, nowDate) {
  const quote = pickDailyQuote(config.quotes, nowDate);
  const reading = typeof config.currentlyReading === 'string' ? config.currentlyReading.trim() : '';

  if (reading) {
    const readingLine = wrapLines(reading, 34, 1)[0] || '';
    const quoteLine = quote.text ? wrapLines(quote.text, 40, 1)[0] : '';
    const parts = [
      `<text x="458" y="172" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11.5">reading: ${escapeXml(readingLine)}</text>`,
    ];
    if (quoteLine) {
      parts.push(
        `<text data-quote-line="1" x="458" y="196" fill="#A3A3A3" font-family='${SANS_FONT}' font-size="11.5" font-style="italic">&quot;${escapeXml(quoteLine)}&quot;</text>`
      );
    }
    if (quote.author) {
      parts.push(
        `<text x="458" y="218" fill="#858585" font-family='${MONO_FONT}' font-size="10.5">— ${escapeXml(quote.author)}</text>`
      );
    }
    return parts.join('\n  ');
  }

  const lines = wrapLines(quote.text, 44, 2);
  const quoteTexts = lines.map((line, index) => {
    const prefix = index === 0 ? '&quot;' : '';
    const suffix = index === lines.length - 1 ? '&quot;' : '';
    return `<text data-quote-line="${index + 1}" x="458" y="${172 + index * 19}" fill="#A3A3A3" font-family='${SANS_FONT}' font-size="12" font-style="italic">${prefix}${escapeXml(line)}${suffix}</text>`;
  });

  if (quote.author) {
    quoteTexts.push(
      `<text x="458" y="218" fill="#858585" font-family='${MONO_FONT}' font-size="10.5">— ${escapeXml(quote.author)}</text>`
    );
  }
  return quoteTexts.join('\n  ');
}

const safeInt = (value, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;

/**
 * Render the 780x244 two-column Pit-Wall live telemetry and off-the-clock SVG card.
 * @param {object} config
 * @param {object} telemetry
 * @param {Date} [nowDate=new Date()]
 * @returns {string}
 */
export function renderTelemetrySvg(config, telemetry, nowDate = new Date()) {
  const version = typeof telemetry.openVsxVersion === 'string' && telemetry.openVsxVersion.trim()
    ? telemetry.openVsxVersion.trim()
    : '1.0.0';
  const npmLine = `npm ${formatCompactNumber(telemetry.npmLastMonth)}/mo · openvsx ${formatCompactNumber(telemetry.openVsxDownloads)} (v${version})`;
  const githubLine = `${formatCompactNumber(telemetry.contributions12m)} contributions · ${safeInt(telemetry.publicRepos)} public repos`;
  const rawStack = (telemetry.topLanguages || [])
    .slice(0, 3)
    .map((lang) => `${lang?.name || 'Other'} ${safeInt(lang?.pct)}%`)
    .join(' · ');
  const stackSummary = rawStack ? wrapLines(rawStack, 44, 1)[0] || '' : 'TypeScript 100%';
  const chessLine = `lichess ${safeInt(telemetry.lichessRapid)} rapid`;
  const updatedAt = escapeXml(telemetry.updatedAt || nowDate.toISOString().slice(0, 10));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 244" width="780" height="244" role="img" aria-label="Live telemetry and off-the-clock status">
  <rect width="780" height="244" fill="#080808" />
  <rect x="0.5" y="0.5" width="779" height="243" fill="none" stroke="#262626" />
  <line x1="436" y1="20" x2="436" y2="224" stroke="#1C1C1C" stroke-width="1" />

  <!-- Left Column: Live Telemetry -->
  <text x="24" y="38" fill="#E10600" font-family='${MONO_FONT}' font-size="11.5" font-weight="700" letter-spacing="1.6">LIVE TELEMETRY</text>

  <text x="24" y="72" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">conventionalize</text>
  <text x="138" y="72" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11.5">${escapeXml(npmLine)}</text>

  <text x="24" y="100" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">github (12m)</text>
  <text x="138" y="100" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11.5">${escapeXml(githubLine)}</text>

  <text x="24" y="128" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">top stack</text>
  ${buildLanguageBarRects(telemetry.topLanguages, 24, 142, 380)}
  <text data-stack-summary="1" x="24" y="172" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11.5">${escapeXml(stackSummary)}</text>

  <text x="24" y="218" fill="#858585" font-family='${MONO_FONT}' font-size="10.5" letter-spacing="1.0">UPDATED DAILY VIA GITHUB ACTIONS · ${updatedAt} UTC</text>

  <!-- Right Column: Off the Clock -->
  <text x="458" y="38" fill="#E10600" font-family='${MONO_FONT}' font-size="11.5" font-weight="700" letter-spacing="1.6">// OFF_THE_CLOCK</text>

  <text x="458" y="72" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">chess</text>
  <text x="512" y="72" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11.5">${escapeXml(chessLine)}</text>

  <text x="458" y="100" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">track</text>
  <text x="512" y="100" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11.5">MotoGP (#63 / #37) · ApexClean</text>

  <text x="458" y="128" fill="#737373" font-family='${MONO_FONT}' font-size="11.5">move</text>
  <text x="512" y="128" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11.5">${escapeXml('29" MTB · climbing · running')}</text>

  <line x1="458" y1="148" x2="756" y2="148" stroke="#1C1C1C" stroke-width="1" />

  ${renderReadingBlock(config, nowDate)}
</svg>
`;
}
