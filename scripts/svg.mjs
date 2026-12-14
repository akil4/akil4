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
 * Render the 840x160 Pit-Wall Telemetry hero banner SVG.
 * Uses explicit system font stacks only (GitHub camo proxy blocks external fonts).
 * @param {object} config
 * @returns {string}
 */
export function renderHeroSvg(config) {
  const eyebrow = escapeXml(config.eyebrow || 'FULL-STACK DEVELOPER');
  const displayName = escapeXml(config.displayName || config.username || 'AKIL S');
  const headlineSuffix = escapeXml(config.headlineSuffix || 'WEB APPS, APIS & DEV TOOLS');
  const stackLine = escapeXml(config.stackLine || '');
  const coordinates = escapeXml(config.coordinatesLabel || 'SEC-01');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 160" width="840" height="160" role="img" aria-label="${displayName} — ${headlineSuffix}">
  <rect width="840" height="160" fill="#080808" />
  <rect x="0.5" y="0.5" width="839" height="159" fill="none" stroke="#262626" />
  <rect x="0" y="0" width="840" height="4" fill="#E10600" />

  <!-- Subtle cycling & climbing elevation contour -->
  <path d="M640 88 L672 58 L694 72 L724 38 L754 66 L778 48 L810 64" fill="none" stroke="#262626" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="724" cy="38" r="2.5" fill="#E10600" />

  <!-- Minimal geometric chess knight silhouette -->
  <path d="M776 112 L798 112 L796 104 L792 92 L795 82 L787 77 L785 73 L779 79 L774 84 L778 88 L784 87 L781 97 L776 106 Z" fill="none" stroke="#3F3F46" stroke-width="1.25" stroke-linejoin="round" />

  <circle cx="32" cy="33" r="3.5" fill="#E10600" />
  <text x="44" y="37" fill="#E10600" font-family='${MONO_FONT}' font-size="11" font-weight="700" letter-spacing="1.8">${eyebrow}</text>

  <text x="28" y="80" font-family='${SANS_FONT}' letter-spacing="0.4">
    <tspan fill="#FAFAFA" font-size="28" font-weight="800">${displayName}</tspan>
    <tspan fill="#E10600" font-size="26" font-weight="800"> / </tspan>
    <tspan fill="#D4D4D4" font-size="21" font-weight="700">${headlineSuffix}</tspan>
  </text>

  <text x="28" y="112" fill="#A3A3A3" font-family='${MONO_FONT}' font-size="12">${stackLine}</text>

  <line x1="28" y1="126" x2="812" y2="126" stroke="#181818" stroke-width="1" />
  <text x="28" y="144" fill="#858585" font-family='${MONO_FONT}' font-size="10" letter-spacing="1.2">NO BLOAT · FIRST PRINCIPLES · CHENNAI</text>
  <text x="812" y="144" fill="#858585" font-family='${MONO_FONT}' font-size="10" letter-spacing="1.2" text-anchor="end">${coordinates}</text>
</svg>
`;
}

function buildLanguageBarRects(topLanguages, xStart = 28, y = 148, totalWidth = 340) {
  if (!Array.isArray(topLanguages) || topLanguages.length === 0) {
    return `<rect data-lang-bar="other" x="${xStart}" y="${y}" width="${totalWidth}" height="6" fill="#262626" />`;
  }

  const pctSum = topLanguages.reduce((sum, item) => sum + (item.pct > 0 ? item.pct : 0), 0);
  if (pctSum <= 0) {
    return `<rect data-lang-bar="other" x="${xStart}" y="${y}" width="${totalWidth}" height="6" fill="#262626" />`;
  }

  let currentX = xStart;
  let usedWidth = 0;
  return topLanguages
    .map((lang, index) => {
      const isLast = index === topLanguages.length - 1;
      const width = isLast
        ? Math.max(0, totalWidth - usedWidth)
        : Math.max(0, Math.round((lang.pct / pctSum) * totalWidth));
      const rect = `<rect data-lang-bar="${escapeXml(lang.name)}" x="${currentX}" y="${y}" width="${width}" height="6" fill="${BAR_COLORS[index] || '#525252'}" />`;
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
      `<text x="490" y="172" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11">reading: ${escapeXml(readingLine)}</text>`,
    ];
    if (quoteLine) {
      parts.push(
        `<text data-quote-line="1" x="490" y="194" fill="#A3A3A3" font-family='${SANS_FONT}' font-size="11" font-style="italic">&quot;${escapeXml(quoteLine)}&quot;</text>`
      );
    }
    if (quote.author) {
      parts.push(
        `<text x="490" y="214" fill="#858585" font-family='${MONO_FONT}' font-size="10">— ${escapeXml(quote.author)}</text>`
      );
    }
    return parts.join('\n  ');
  }

  const lines = wrapLines(quote.text, 44, 2);
  const quoteTexts = lines.map((line, index) => {
    const prefix = index === 0 ? '&quot;' : '';
    const suffix = index === lines.length - 1 ? '&quot;' : '';
    return `<text data-quote-line="${index + 1}" x="490" y="${172 + index * 18}" fill="#A3A3A3" font-family='${SANS_FONT}' font-size="11" font-style="italic">${prefix}${escapeXml(line)}${suffix}</text>`;
  });

  if (quote.author) {
    quoteTexts.push(
      `<text x="490" y="214" fill="#858585" font-family='${MONO_FONT}' font-size="10">— ${escapeXml(quote.author)}</text>`
    );
  }
  return quoteTexts.join('\n  ');
}

const safeInt = (value, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;

/**
 * Render the 840x240 two-column Pit-Wall live telemetry and off-the-clock SVG card.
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
  const githubLine = `${formatCompactNumber(telemetry.contributions12m)} contributions · ${safeInt(telemetry.publicRepos)} repos · ${safeInt(telemetry.totalStars)} stars`;
  const rawStack = (telemetry.topLanguages || [])
    .slice(0, 3)
    .map((lang) => `${lang?.name || 'Other'} ${safeInt(lang?.pct)}%`)
    .join(' · ');
  const stackSummary = rawStack ? wrapLines(rawStack, 44, 1)[0] || '' : 'TypeScript 100%';
  const chessLine = `lichess ${safeInt(telemetry.lichessRapid)} · chess.com ${safeInt(telemetry.chesscomRapid)}`;
  const updatedAt = escapeXml(telemetry.updatedAt || nowDate.toISOString().slice(0, 10));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 240" width="840" height="240" role="img" aria-label="Live telemetry and off-the-clock status">
  <rect width="840" height="240" fill="#080808" />
  <rect x="0.5" y="0.5" width="839" height="239" fill="none" stroke="#262626" />
  <line x1="468" y1="20" x2="468" y2="220" stroke="#1C1C1C" stroke-width="1" />

  <!-- Left Column: Live Telemetry -->
  <text x="28" y="38" fill="#E10600" font-family='${MONO_FONT}' font-size="11" font-weight="700" letter-spacing="1.6">LIVE TELEMETRY</text>

  <text x="28" y="72" fill="#737373" font-family='${MONO_FONT}' font-size="11">conventionalize</text>
  <text x="144" y="72" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11">${escapeXml(npmLine)}</text>

  <text x="28" y="100" fill="#737373" font-family='${MONO_FONT}' font-size="11">github (12m)</text>
  <text x="144" y="100" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11">${escapeXml(githubLine)}</text>

  <text x="28" y="128" fill="#737373" font-family='${MONO_FONT}' font-size="11">top stack</text>
  <text data-stack-summary="1" x="144" y="128" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11">${escapeXml(stackSummary)}</text>

  ${buildLanguageBarRects(telemetry.topLanguages, 28, 148, 340)}

  <text x="28" y="214" fill="#858585" font-family='${MONO_FONT}' font-size="10" letter-spacing="1.1">UPDATED DAILY VIA GITHUB ACTIONS · ${updatedAt} UTC</text>

  <!-- Right Column: Off the Clock -->
  <text x="490" y="38" fill="#E10600" font-family='${MONO_FONT}' font-size="11" font-weight="700" letter-spacing="1.6">// OFF_THE_CLOCK</text>

  <text x="490" y="72" fill="#737373" font-family='${MONO_FONT}' font-size="11">chess</text>
  <text x="548" y="72" fill="#FAFAFA" font-family='${MONO_FONT}' font-size="11">${escapeXml(chessLine)}</text>

  <text x="490" y="100" fill="#737373" font-family='${MONO_FONT}' font-size="11">track</text>
  <text x="548" y="100" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11">MotoGP (#63 / #37) · ApexClean</text>

  <text x="490" y="128" fill="#737373" font-family='${MONO_FONT}' font-size="11">move</text>
  <text x="548" y="128" fill="#D4D4D4" font-family='${MONO_FONT}' font-size="11">${escapeXml('29" MTB · climbing · running')}</text>

  <line x1="490" y1="148" x2="812" y2="148" stroke="#1C1C1C" stroke-width="1" />

  ${renderReadingBlock(config, nowDate)}
</svg>
`;
}
