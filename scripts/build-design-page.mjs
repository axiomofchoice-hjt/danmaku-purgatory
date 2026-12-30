#!/usr/bin/env node
// 由 design.md 生成只读的 design.html（无外部依赖）。
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'design.md'), 'utf8').replace(/\r\n?/g, '\n');
const lines = source.split('\n');

let title = '设计';
let idSeq = 0;
const nextId = () => `section-${++idSeq}`;

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inline(text) {
  let html = escapeHtml(text);
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html;
}

function renderCell(raw) {
  const text = raw.trim();
  if (text === '？') return '<span class="mark mark-todo">？</span>';
  if (text === '—') return '<span class="mark mark-none">—</span>';
  return inline(raw);
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

// ---- 参考 DPS ----
// 生成页面时按武器表的伤害、攻速、弹丸数、特效和特效概率计算。
// 只计暴击、溅射、燃烧；燃烧假设无限持续。相关数值从 design.md 第 4 / 7 节的表格读取。
function findTableRow(firstCell) {
  for (const line of lines) {
    if (!line.trim().startsWith('|')) continue;
    const cells = splitRow(line);
    if (cells[0] === firstCell) return cells;
  }
  return null;
}

function readRuleNumber(pattern, text, label) {
  const match = pattern.exec(text ?? '');
  const value = match ? Number(match[1]) : NaN;
  if (!Number.isFinite(value)) {
    throw new Error(`无法从 design.md 读取${label}，请检查对应表格的写法`);
  }
  return value;
}

const DPS_RULES = (() => {
  const critRow = findTableRow('暴击特效');
  const splashRow = findTableRow('溅射特效');
  const burnRow = findTableRow('燃烧');
  const critBonus = readRuleNumber(/额外造成\s*(\d+(?:\.\d+)?)\s*倍/, critRow?.[1], '暴击倍率');
  const splashDamage = readRuleNumber(/造成\s*(\d+(?:\.\d+)?)\s*伤害/, splashRow?.[1], '溅射伤害');
  const burnInterval = readRuleNumber(/每\s*(\d+(?:\.\d+)?)\s*秒/, burnRow?.[1], '燃烧间隔');
  const burnDamage = readRuleNumber(
    /每\s*\d+(?:\.\d+)?\s*秒受到一次\s*自适应伤害（初始\s*(\d+(?:\.\d+)?)）|每\s*\d+(?:\.\d+)?\s*秒受到一次\s*(\d+(?:\.\d+)?)\s*伤害/,
    burnRow?.[1],
    '燃烧伤害',
  );
  return { critBonus, splashDamage, burnDps: burnDamage / burnInterval };
})();

function isUnknownCell(value) {
  const text = value.trim();
  return text === '？' || text === '?';
}

function isNoneCell(value) {
  const text = value.trim();
  return text === '—' || text === '-' || text === '无';
}

function parseNumberCell(value) {
  const text = value.trim();
  return /^-?\d+(?:\.\d+)?$/.test(text) ? Number(text) : null;
}

function parsePercentCell(value) {
  const match = /^(\d+(?:\.\d+)?)%$/.exec(value.trim());
  return match ? Number(match[1]) / 100 : null;
}

function formatNumber(value) {
  return String(Math.round(value * 100) / 100);
}

function weaponTableLayout(header) {
  const damage = header.indexOf('伤害');
  const rate = header.findIndex((cell) => cell.startsWith('攻速'));
  const pellets = header.findIndex((cell) => cell.startsWith('弹丸数'));
  const effect = header.indexOf('特效');
  const chance = header.indexOf('特效概率');
  if (
    header.some((cell) => /参考\s*DPS/.test(cell)) ||
    damage < 0 ||
    rate < 0 ||
    pellets < 0 ||
    effect < 0 ||
    chance < 0
  ) {
    return null;
  }
  return { damage, rate, pellets, effect, chance, insertAt: chance + 1 };
}

function referenceDps(row, layout) {
  const cell = (index) => (row[index] ?? '').trim();
  const damageText = cell(layout.damage);
  const rateText = cell(layout.rate);
  const pelletsText = cell(layout.pellets);
  const effectText = cell(layout.effect);
  const chanceText = cell(layout.chance);

  const damage = isUnknownCell(damageText) ? null : parseNumberCell(damageText);
  const rate = isUnknownCell(rateText) ? null : parseNumberCell(rateText);
  // 弹丸数未定且无多发机制时按 1 发计。
  const pellets = isUnknownCell(pelletsText) ? 1 : parseNumberCell(pelletsText);
  const base = damage !== null && rate !== null && pellets !== null ? damage * rate * pellets : null;

  let effectTotal = 0;
  let effectUnknown = false;

  if (isUnknownCell(effectText)) {
    effectUnknown = true;
  } else if (!isNoneCell(effectText)) {
    const effects = effectText
      .split(/[、,，]/)
      .map((name) => name.trim())
      .filter(Boolean);
    const hasCrit = effects.includes('暴击');
    const hasSplash = effects.includes('溅射');
    const hasBurn = effects.includes('燃烧');
    const chance = isUnknownCell(chanceText)
      ? null
      : (parsePercentCell(chanceText) ?? (isNoneCell(chanceText) ? 0 : null));

    if (hasCrit) {
      if (chance === null || base === null) effectUnknown = true;
      else effectTotal += base * chance * DPS_RULES.critBonus;
    }
    if (hasSplash) {
      if (chance === null || rate === null || pellets === null) effectUnknown = true;
      else effectTotal += rate * pellets * chance * DPS_RULES.splashDamage;
    }
    if (hasBurn && chance !== 0) {
      // 有燃烧就假设无限持续：不按概率折算，直接计燃烧每秒伤害。
      effectTotal += DPS_RULES.burnDps;
    }
  }

  const baseText = base === null ? '？' : formatNumber(base);
  const effectTextOut = effectUnknown ? '？' : formatNumber(effectTotal);
  return `${baseText} + ${effectTextOut}`;
}

function renderTable(tableLines) {
  const rows = tableLines.map(splitRow);
  const header = rows[0] ?? [];
  let body = rows.slice(1);
  if (body.length > 0 && body[0].length > 0 && body[0].every((cell) => /^:?-{3,}:?$/.test(cell))) {
    body = body.slice(1);
  }

  let headColumns = header;
  const layout = weaponTableLayout(header);
  if (layout) {
    headColumns = [...header];
    headColumns.splice(layout.insertAt, 0, '参考 DPS');
    body = body.map((row) => {
      const cells = [...row];
      cells.splice(layout.insertAt, 0, referenceDps(row, layout));
      return cells;
    });
  }

  const headHtml = headColumns
    .map((cell) => {
      const title = cell === '参考 DPS' ? ' title="页面生成时自动计算，只计暴击、溅射、燃烧；燃烧假设无限持续"' : '';
      return `<th${title}>${inline(cell)}</th>`;
    })
    .join('');
  const bodyHtml = body
    .map((row) => `<tr>${row.map((cell) => `<td>${renderCell(cell)}</td>`).join('')}</tr>`)
    .join('\n');
  return `<div class="table-wrap"><table><thead><tr>${headHtml}</tr></thead><tbody>\n${bodyHtml}\n</tbody></table></div>\n`;
}

function countTableRows(blockLines) {
  let count = 0;
  for (let i = 0; i < blockLines.length; i += 1) {
    if (!blockLines[i].trim().startsWith('|')) continue;
    const tableLines = [];
    while (i < blockLines.length && blockLines[i].trim().startsWith('|')) {
      tableLines.push(blockLines[i]);
      i += 1;
    }
    i -= 1;
    const rows = tableLines.map(splitRow);
    let body = rows.slice(1);
    if (body.length > 0 && body[0].length > 0 && body[0].every((cell) => /^:?-{3,}:?$/.test(cell))) {
      body = body.slice(1);
    }
    count += body.length;
  }
  return count;
}

const HEADING_RE = /^(#{3,6})\s+(.+?)\s*$/;
const QUOTE_RE = /^\s*> ?/;
const LIST_RE = /^\s*[-*]\s+/;

function renderBlocks(blockLines, tocChildren) {
  let html = '';
  let i = 0;
  while (i < blockLines.length) {
    const line = blockLines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }

    const heading = HEADING_RE.exec(line);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const id = nextId();
      if (level === 3) tocChildren.push({ text, id });
      html += `<h${level} id="${id}">${inline(text)}</h${level}>\n`;
      i += 1;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const quoteLines = [];
      while (i < blockLines.length && QUOTE_RE.test(blockLines[i])) {
        quoteLines.push(blockLines[i].replace(QUOTE_RE, ''));
        i += 1;
      }
      html += `<blockquote><p>${inline(quoteLines.join(' '))}</p></blockquote>\n`;
      continue;
    }

    if (line.trim().startsWith('|')) {
      const tableLines = [];
      while (i < blockLines.length && blockLines[i].trim().startsWith('|')) {
        tableLines.push(blockLines[i]);
        i += 1;
      }
      html += renderTable(tableLines);
      continue;
    }

    if (LIST_RE.test(line)) {
      const items = [];
      while (i < blockLines.length && LIST_RE.test(blockLines[i])) {
        items.push(blockLines[i].replace(LIST_RE, ''));
        i += 1;
      }
      html += `<ul>\n${items.map((item) => `<li>${inline(item)}</li>`).join('\n')}\n</ul>\n`;
      continue;
    }

    const paragraph = [];
    while (
      i < blockLines.length &&
      blockLines[i].trim() !== '' &&
      !HEADING_RE.test(blockLines[i]) &&
      !QUOTE_RE.test(blockLines[i]) &&
      !blockLines[i].trim().startsWith('|') &&
      !LIST_RE.test(blockLines[i])
    ) {
      paragraph.push(blockLines[i].trim());
      i += 1;
    }
    html += `<p>${inline(paragraph.join(' '))}</p>\n`;
  }
  return html;
}

// 拆出 H1 / H2；H3 及以下留在章节体内解析
const preamble = [];
const sections = [];
let currentSection = null;

for (const line of lines) {
  const h1 = /^#\s+(.+?)\s*$/.exec(line);
  if (h1) {
    title = h1[1];
    continue;
  }
  const h2 = /^##\s+(.+?)\s*$/.exec(line);
  if (h2) {
    currentSection = { text: h2[1], id: nextId(), lines: [], children: [] };
    sections.push(currentSection);
    continue;
  }
  if (currentSection) currentSection.lines.push(line);
  else preamble.push(line);
}

function firstParagraph(blockLines) {
  for (const line of blockLines) {
    const text = line.trim();
    if (!text) continue;
    if (text.startsWith('#') || text.startsWith('|') || text.startsWith('>') || /^[-*]\s+/.test(text)) continue;
    return text.split('。')[0];
  }
  return '';
}

const preambleHtml = renderBlocks(preamble, []);
const subtitle = (sections.length > 0 && firstParagraph(sections[0].lines)) || '游戏设计文档';

// 武器 / 模块章节标题旁显示条目数，随 design.md 的表格行数自动更新。
function sectionCount(section) {
  if (!/武器|模块/.test(section.text)) return null;
  const count = countTableRows(section.lines);
  return count > 0 ? count : null;
}

let sectionsHtml = '';
for (const section of sections) {
  const body = renderBlocks(section.lines, section.children).trim();
  const count = sectionCount(section);
  const badge = count === null ? '' : `<span class="count-badge" title="条目数">${count}</span>`;
  sectionsHtml += `<section class="card" id="${section.id}">\n<h2>${inline(section.text)}${badge}</h2>\n${body || '<p class="empty">暂无内容</p>'}\n</section>\n`;
}

const tocItems = sections
  .map((section) => {
    const children = section.children.length
      ? `<ol>\n${section.children
          .map((child) => `<li><a href="#${child.id}">${inline(child.text)}</a></li>`)
          .join('\n')}\n</ol>`
      : '';
    const count = sectionCount(section);
    const countHtml = count === null ? '' : `<span class="toc-count">${count}</span>`;
    return `<li><a href="#${section.id}">${inline(section.text)}${countHtml}</a>${children}</li>`;
  })
  .join('\n');

const tocHtml = `<nav class="toc" aria-label="目录">
<div class="toc-title">目录</div>
<ol class="toc-list">
${tocItems}
</ol>
</nav>`;

const css = String.raw`
:root {
  color-scheme: light dark;
  --bg: #f3f5fa;
  --glow: rgba(59, 110, 245, 0.10);
  --panel: #ffffff;
  --panel-soft: #f7f9fc;
  --ink: #1c2434;
  --ink-soft: #5b6679;
  --ink-faint: #8a94a6;
  --line: #e3e8f1;
  --accent: #3d6df2;
  --accent-soft: #edf2ff;
  --row-alt: #fafbfe;
  --row-hover: #f1f5ff;
  --code-bg: #eef1f7;
  --todo: #b26a00;
  --todo-bg: #fff2dc;
  --none: #9aa4b5;
  --shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 10px 30px rgba(16, 24, 40, 0.06);
  --radius: 14px;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #0e131b;
    --glow: rgba(104, 145, 255, 0.12);
    --panel: #151b25;
    --panel-soft: #1a2130;
    --ink: #e7edf6;
    --ink-soft: #a8b3c4;
    --ink-faint: #748195;
    --line: #263041;
    --accent: #7ea6ff;
    --accent-soft: #1b2a45;
    --row-alt: #18202c;
    --row-hover: #1e2a3c;
    --code-bg: #1e2736;
    --todo: #ffb454;
    --todo-bg: #382912;
    --none: #6f7d90;
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 10px 30px rgba(0, 0, 0, 0.35);
  }
}
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  color: var(--ink);
  background: radial-gradient(1100px 520px at 8% -8%, var(--glow), transparent 65%), var(--bg);
  font-family: "Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", "Source Han Sans SC", "WenQuanYi Micro Hei", "Droid Sans Fallback", "Arial Unicode MS", "SimSun", "SimHei", system-ui, -apple-system, sans-serif;
  font-size: 15px;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
}
.page { width: min(1440px, 100%); margin: 0 auto; padding: 32px 24px 56px; }
.hero { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 14px; margin-bottom: 22px; }
.kicker { color: var(--accent); font-size: 11px; font-weight: 700; letter-spacing: 0.22em; }
.hero h1 { margin: 6px 0 4px; font-size: 32px; font-weight: 700; letter-spacing: 0.04em; line-height: 1.2; }
.hero-sub { margin: 0; color: var(--ink-soft); font-size: 13px; }
.readonly { display: inline-flex; align-items: center; gap: 7px; padding: 5px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--panel); color: var(--ink-soft); font-size: 12px; box-shadow: var(--shadow); }
.readonly::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.layout { display: grid; grid-template-columns: 230px minmax(0, 1fr); gap: 22px; align-items: start; }
.sidebar { position: sticky; top: 20px; max-height: calc(100vh - 40px); overflow: auto; }
.toc { padding: 14px 10px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--panel); box-shadow: var(--shadow); }
.toc-title { padding: 0 8px 8px; color: var(--ink-faint); font-size: 11px; font-weight: 700; letter-spacing: 0.14em; }
.toc ol { margin: 0; padding: 0; list-style: none; }
.toc ol ol { margin: 2px 0 8px; padding-left: 9px; border-left: 1px solid var(--line); }
.toc a { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 8px; border-radius: 7px; color: var(--ink-soft); font-size: 13px; line-height: 1.45; text-decoration: none; transition: background-color 0.15s ease, color 0.15s ease; }
.toc-count { color: var(--ink-faint); font-size: 11px; font-weight: 600; }
.toc a:hover { background: var(--accent-soft); color: var(--accent); }
.toc > .toc-list > li > a { color: var(--ink); font-weight: 600; }
.content { min-width: 0; }
.content > blockquote { margin: 0 0 16px; padding: 11px 16px; border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: 10px; background: var(--panel); color: var(--ink-soft); font-size: 13px; box-shadow: var(--shadow); }
.content > blockquote p { margin: 0; }
code { padding: 1px 5px; border-radius: 5px; background: var(--code-bg); color: var(--ink); font-family: "SFMono-Regular", "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace; font-size: 0.92em; }
.card { margin: 0 0 18px; padding: 20px 22px 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--panel); box-shadow: var(--shadow); scroll-margin-top: 20px; }
.card h2 { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; color: var(--ink); font-size: 20px; line-height: 1.3; letter-spacing: 0.01em; }
.card h2::before { content: ""; flex: 0 0 auto; width: 4px; height: 1.1em; border-radius: 2px; background: var(--accent); }
.count-badge { display: inline-flex; align-items: center; padding: 1px 9px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 12px; font-weight: 700; line-height: 1.7; }
.card h3 { margin: 22px 0 10px; color: var(--ink); font-size: 15px; line-height: 1.4; letter-spacing: 0.01em; scroll-margin-top: 20px; }
.card p { margin: 0 0 10px; color: var(--ink); line-height: 1.75; }
.card p:last-child { margin-bottom: 0; }
.card ul { margin: 4px 0 0; padding-left: 20px; }
.card li { margin: 6px 0; color: var(--ink); }
.card strong { color: var(--accent); }
.empty { margin: 0; color: var(--ink-faint); font-size: 13px; font-style: italic; }
.table-wrap { margin: 14px 0 18px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel); overflow-x: auto; }
.table-wrap:last-child { margin-bottom: 0; }
table { width: 100%; min-width: 760px; border-collapse: collapse; font-size: 13.5px; line-height: 1.6; }
th, td { padding: 10px 13px; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; word-break: break-word; }
th { background: var(--panel-soft); color: var(--ink-soft); font-size: 12.5px; font-weight: 650; white-space: nowrap; }
td { color: var(--ink); }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:nth-child(even) td { background: var(--row-alt); }
tbody tr:hover td { background: var(--row-hover); }
tbody td:first-child { color: var(--ink); font-weight: 600; white-space: nowrap; }
th:first-child, td:first-child { position: sticky; left: 0; z-index: 1; }
th:first-child { z-index: 2; background: var(--panel-soft); }
td:first-child { background: var(--panel); }
tbody tr:nth-child(even) td:first-child { background: var(--row-alt); }
tbody tr:hover td:first-child { background: var(--row-hover); }
.mark { display: inline-block; min-width: 1.2em; text-align: center; font-weight: 700; }
.mark-todo { padding: 1px 7px; border-radius: 6px; background: var(--todo-bg); color: var(--todo); }
.mark-none { color: var(--none); font-weight: 500; }
.footer { margin-top: 26px; padding-top: 14px; border-top: 1px solid var(--line); color: var(--ink-faint); font-size: 12px; text-align: center; }
@media (max-width: 960px) {
  .page { padding: 22px 14px 40px; }
  .layout { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .sidebar { position: static; max-height: none; overflow: visible; }
  .toc { padding: 10px; }
  .toc > .toc-list { display: flex; flex-wrap: wrap; gap: 4px; }
  .toc > .toc-list > li { flex: 0 0 auto; }
  .toc ol ol { display: none; }
  .toc a { padding: 4px 8px; font-size: 12px; }
  .hero h1 { font-size: 26px; }
  .card { padding: 16px 14px 14px; }
  .card h2 { font-size: 18px; }
  table { min-width: 700px; }
}
@media print {
  body { background: #fff; }
  .sidebar, .readonly { display: none; }
  .layout { display: block; }
  .card, .table-wrap { box-shadow: none; }
  .table-wrap { overflow: visible; }
  table { min-width: 0; }
}
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · 只读</title>
<style>${css}</style>
</head>
<body>
<div class="page">
  <header class="hero">
    <div>
      <div class="kicker">GAME DESIGN</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="hero-sub">${inline(subtitle)}</p>
    </div>
    <span class="readonly">只读视图</span>
  </header>
  <div class="layout">
    <aside class="sidebar">
      ${tocHtml}
    </aside>
    <main class="content">
      ${preambleHtml}
      ${sectionsHtml}
    </main>
  </div>
  <footer class="footer">由 <code>design.md</code> 生成 · 只读视图</footer>
</div>
</body>
</html>
`;

writeFileSync(resolve(root, 'design.html'), html);
console.log('Wrote design.html');
