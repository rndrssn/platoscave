#!/usr/bin/env node
// Build pipeline: converts published notes/articles from markdown to HTML, and builds tag index and search data.
'use strict';

const fs = require('fs');
const path = require('path');
const { htmlShell, navHtml } = require('./lib/page-shell');
const productManagementHistory = require('../js/product-management-history-data');
const { insertLvhscFigures } = require('./lib/lvhsc-figures');
const { insertIdentityDifferenceFigure } = require('./lib/identity-difference-figure');

const ROOT = path.resolve(__dirname, '..');
const NOTES_CONTENT_ROOT = path.join(ROOT, 'content', 'notes');
const ARTICLES_CONTENT_ROOT = path.join(ROOT, 'content', 'articles');
const PUBLISHED_NOTES_DIR = path.join(NOTES_CONTENT_ROOT, 'published');
const PUBLISHED_ARTICLES_DIR = path.join(ARTICLES_CONTENT_ROOT, 'published');
const OUTPUT_NOTES_DIR = path.join(ROOT, 'notes');
const OUTPUT_ARTICLES_DIR = path.join(ROOT, 'articles');
const OUTPUT_TAGS_DIR = path.join(ROOT, 'tags');
const DATA_DIR = path.join(ROOT, 'data');
const MODULES_META_PATH = path.join(ROOT, 'content', 'meta', 'modules.json');
const CONTENT_STATUSES = new Set(['published', 'draft', 'unpublished']);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function writeFile(filePath, content) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content);
}

function removeDirIfExists(dirPath) {
  if (fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true });
}

function listMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const out = [];

  function walk(current) {
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) out.push(abs);
    }
  }

  walk(dirPath);
  return out.sort();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function isExternalHref(href) {
  const value = String(href || '').trim();
  return /^https?:\/\//i.test(value);
}

function sanitizeHref(hrefRaw) {
  const value = String(hrefRaw || '').trim();
  if (!value) return '#';

  const schemeProbe = value.replace(/[\u0000-\u001F\u007F\s]+/g, '').toLowerCase();
  if (/^(javascript|data|vbscript):/.test(schemeProbe)) return '#';

  if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
  if (/^(#|\?|\/|\.\/|\.\.\/)/.test(value)) return value;

  return '#';
}

function splitFrontmatter(raw) {
  if (!raw.startsWith('---')) return { frontmatter: {}, body: raw };
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: raw };
  return { frontmatter: parseFrontmatterYaml(match[1]), body: match[2] };
}

function parseFrontmatterYaml(yamlText) {
  const lines = yamlText.replace(/\r\n/g, '\n').split('\n');
  const out = {};

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line || !line.trim() || line.trim().startsWith('#')) continue;
    const keyMatch = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!keyMatch) continue;

    const key = keyMatch[1];
    const rest = keyMatch[2].trim();

    if (!rest) {
      const arr = [];
      let j = i + 1;
      while (j < lines.length) {
        const itemMatch = lines[j].match(/^\s*-\s*(.*)$/);
        if (!itemMatch) break;
        arr.push(parseScalar(itemMatch[1].trim()));
        j += 1;
      }
      out[key] = arr;
      i = j - 1;
      continue;
    }

    if (rest.startsWith('[') && rest.endsWith(']')) {
      const inner = rest.slice(1, -1).trim();
      if (!inner) {
        out[key] = [];
      } else {
        out[key] = splitCsv(inner).map((item) => parseScalar(item.trim()));
      }
      continue;
    }

    out[key] = parseScalar(rest);
  }

  return out;
}

function splitCsv(text) {
  const out = [];
  let current = '';
  let quote = null;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ((ch === '"' || ch === "'") && (i === 0 || text[i - 1] !== '\\')) {
      if (!quote) quote = ch;
      else if (quote === ch) quote = null;
      current += ch;
      continue;
    }

    if (ch === ',' && !quote) {
      out.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  if (current) out.push(current);
  return out;
}

function parseScalar(value) {
  if (!value) return '';
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function humanizeTagLabel(label) {
  return String(label || '')
    .trim()
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ');
}

function normalizeTags(tagsValue) {
  const input = Array.isArray(tagsValue)
    ? tagsValue
    : (tagsValue === undefined || tagsValue === null || String(tagsValue).trim() === '' ? [] : [tagsValue]);
  const seen = new Set();
  const tags = [];
  for (const raw of input) {
    const source = String(raw || '').trim();
    if (!source) continue;
    const slug = slugify(source);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    tags.push({ label: humanizeTagLabel(source), slug });
  }
  return tags;
}

function formatCount(count, singular, plural) {
  const n = Number(count) || 0;
  return String(n) + ' ' + (n === 1 ? singular : plural);
}

function resolveRelatedModules(relatedIds, modulesById) {
  if (!Array.isArray(relatedIds) || !relatedIds.length) return [];
  return relatedIds
    .map((id) => String(id || '').trim())
    .filter(Boolean)
    .map((id) => modulesById.get(id))
    .filter(Boolean);
}

function parseDate(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatDate(date) {
  if (!date) return 'Undated';
  return date.toISOString().slice(0, 10);
}

function renderInline(rawText) {
  const codeSlots = [];
  const linkSlots = [];
  let text = String(rawText || '');

  text = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSlots.length;
    codeSlots.push('<code>' + escapeHtml(code) + '</code>');
    return '@@CODE' + idx + '@@';
  });

  // Extract links before escapeHtml so hrefs are sanitised and escaped exactly once.
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const sanitizedHref = sanitizeHref(href);
    const safeHref = escapeAttr(sanitizedHref);
    const externalAttrs = isExternalHref(sanitizedHref)
      ? ' target="_blank" rel="noopener noreferrer"'
      : '';
    const idx = linkSlots.length;
    linkSlots.push({
      open: '<a href="' + safeHref + '"' + externalAttrs + '>',
      close: '</a>'
    });
    return '@@LINK' + idx + 'OPEN@@' + label + '@@LINK' + idx + 'CLOSE@@';
  });

  text = escapeHtml(text);

  text = text.replace(/@@LINK(\d+)OPEN@@/g, (_, idx) => linkSlots[Number(idx)].open);
  text = text.replace(/@@LINK(\d+)CLOSE@@/g, (_, idx) => linkSlots[Number(idx)].close);

  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  text = text.replace(/@@CODE(\d+)@@/g, (_, idx) => codeSlots[Number(idx)] || '');
  return text;
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  function isBlank(line) {
    return !line || !line.trim();
  }

  while (i < lines.length) {
    const line = lines[i];

    if (isBlank(line)) {
      i += 1;
      continue;
    }

    if (/^```/.test(line.trim())) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      html.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      html.push('<h' + level + '>' + renderInline(heading[2].trim()) + '</h' + level + '>');
      i += 1;
      continue;
    }

    if (/^\s*>\s+/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>\s+/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s+/, ''));
        i += 1;
      }
      html.push('<blockquote><p>' + renderInline(quote.join(' ')) + '</p></blockquote>');
      continue;
    }

    if (/^\s*-\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*-\s+/, ''));
        i += 1;
      }
      html.push('<ul>' + items.map((item) => '<li>' + renderInline(item.trim()) + '</li>').join('') + '</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i += 1;
      }
      html.push('<ol>' + items.map((item) => '<li>' + renderInline(item.trim()) + '</li>').join('') + '</ol>');
      continue;
    }

    const paragraph = [];
    while (i < lines.length) {
      if (isBlank(lines[i])) break;
      if (/^```/.test(lines[i].trim())) break;
      if (/^(#{1,6})\s+/.test(lines[i])) break;
      if (/^\s*>\s+/.test(lines[i])) break;
      if (/^\s*-\s+/.test(lines[i])) break;
      if (/^\s*\d+\.\s+/.test(lines[i])) break;
      paragraph.push(lines[i].trim());
      i += 1;
    }
    html.push('<p>' + renderInline(paragraph.join(' ')) + '</p>');
  }

  return html.join('\n');
}

function extractBodyPreview(markdown, maxLines) {
  const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
  const previewLines = [];
  let inCodeFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^```/.test(trimmed)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const plain = trimmed
      .replace(/^#{1,6}\s+/, '')
      .replace(/^\s*>\s?/, '')
      .replace(/^\s*[-*+]\s+/, '')
      .replace(/^\s*\d+\.\s+/, '')
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    if (!plain) continue;
    previewLines.push(plain);
    if (previewLines.length >= maxLines) break;
  }

  return previewLines.join(' ');
}

function renderTagLinks(tags, hrefPrefix) {
  if (!tags.length) return '';
  return '<div class="module-tags note-page-tags">'
    + tags.map((tag) => '<a class="module-tag" href="' + hrefPrefix + 'tags/' + tag.slug + '/">#' + escapeHtml(tag.label) + '</a>').join('')
    + '</div>';
}

function readModulesMeta() {
  if (!fs.existsSync(MODULES_META_PATH)) return [];
  try {
    const parsed = JSON.parse(readFile(MODULES_META_PATH));
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: String(item.id || '').trim(),
      title: String(item.title || '').trim(),
      url: String(item.url || '').trim(),
      summary: String(item.summary || '').trim(),
      tags: normalizeTags(item.tags || [])
    })).filter((item) => item.id && item.title && item.url);
  } catch (err) {
    console.error('FAIL: invalid JSON in content/meta/modules.json');
    console.error(err.message);
    process.exit(1);
  }
}

function collectPublishedContent(publishedDir) {
  const files = listMarkdownFiles(publishedDir);
  const entries = [];
  const slugSet = new Set();

  for (const filePath of files) {
    const raw = readFile(filePath);
    const parsed = splitFrontmatter(raw);
    const fm = parsed.frontmatter;

    const status = String(fm.status || '').trim().toLowerCase();
    if (!status) {
      console.error('FAIL: missing status in', filePath);
      process.exit(1);
    }
    if (!CONTENT_STATUSES.has(status)) {
      console.error('FAIL: invalid status in', filePath, '- expected one of published|draft|unpublished');
      process.exit(1);
    }

    const title = String(fm.title || '').trim();
    if (!title) {
      console.error('FAIL: missing title in', filePath);
      process.exit(1);
    }

    const explicitSlug = String(fm.slug || '').trim();
    if (!explicitSlug) {
      console.error('FAIL: missing slug in', filePath);
      process.exit(1);
    }
    const slug = slugify(explicitSlug);
    if (!slug) {
      console.error('FAIL: could not derive slug for', filePath);
      process.exit(1);
    }
    if (slug !== explicitSlug) {
      console.error('FAIL: slug must be lowercase kebab-case in', filePath);
      process.exit(1);
    }
    if (slugSet.has(slug)) {
      console.error('FAIL: duplicate slug', slug);
      process.exit(1);
    }
    slugSet.add(slug);

    if (status !== 'published') continue;

    const dateRaw = String(fm.date || '').trim();
    if (!dateRaw || !/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) {
      console.error('FAIL: invalid date (expected YYYY-MM-DD) in', filePath);
      process.exit(1);
    }

    const dateObj = parseDate(dateRaw);
    if (!dateObj) {
      console.error('FAIL: invalid date in', filePath);
      process.exit(1);
    }
    const tags = normalizeTags(fm.tags);
    const summary = String(fm.summary || '').trim();
    const fallbackSummary = extractBodyPreview(parsed.body, 4);
    const relatedModules = Array.isArray(fm.related_modules) ? fm.related_modules.map((v) => String(v).trim()).filter(Boolean) : [];

    entries.push({
      sourcePath: filePath,
      title,
      slug,
      summary,
      cardSummary: summary || fallbackSummary,
      usesFallbackSummary: !summary && !!fallbackSummary,
      status,
      dateObj,
      dateIso: formatDate(dateObj),
      tags,
      relatedModules,
      markdown: parsed.body.trim() + '\n',
      htmlBody: renderMarkdown(parsed.body.trim() + '\n')
    });
  }

  entries.sort((a, b) => {
    const aT = a.dateObj ? a.dateObj.getTime() : 0;
    const bT = b.dateObj ? b.dateObj.getTime() : 0;
    if (aT !== bT) return bT - aT;
    return a.title.localeCompare(b.title);
  });

  return entries;
}

function collectNotes() {
  return collectPublishedContent(PUBLISHED_NOTES_DIR);
}

function collectArticles() {
  return collectPublishedContent(PUBLISHED_ARTICLES_DIR);
}

function assertNoCrossCollectionSlugCollision(notes, articles) {
  const noteSlugs = new Set(notes.map((note) => note.slug));
  for (const article of articles) {
    if (!noteSlugs.has(article.slug)) continue;
    console.error('FAIL: duplicate slug across collections', article.slug);
    process.exit(1);
  }
}

function renderWritingIndexCard(entry, options) {
  const searchText = [
    entry.title,
    entry.cardSummary || '',
    entry.dateIso,
    entry.tags.map((tag) => tag.label).join(' ')
  ].join(' ').toLowerCase();
  const tagsLine = entry.tags.length
    ? entry.tags.map((tag) => '<a href="../tags/' + tag.slug + '/" class="module-tag">#' + escapeHtml(tag.label) + '</a>').join('')
    : '<span class="module-tag">#untagged</span>';
  const cardClasses = ['note-index-card'];

  if (options.cardClassName) cardClasses.push(options.cardClassName);

  return '          <article class="' + cardClasses.join(' ') + '" ' + options.searchAttrName + '="' + escapeAttr(searchText) + '">\n'
    + '            <a class="note-index-link" href="./' + entry.slug + '/">\n'
    + '              <span class="note-index-head">\n'
    + '                <span class="note-index-title">' + escapeHtml(entry.title) + '</span>\n'
    + '                <span class="note-index-date">Published ' + escapeHtml(entry.dateIso) + '</span>\n'
    + '              </span>\n'
    + (entry.cardSummary
      ? (entry.usesFallbackSummary
        ? ('              <span class="note-index-summary note-index-summary--fallback">' + escapeHtml(entry.cardSummary) + '</span>\n')
        : ('              <span class="note-index-summary">' + escapeHtml(entry.cardSummary) + '</span>\n'))
        + '              <span class="note-index-more">...more</span>\n'
      : '')
    + '            </a>\n'
    + '            <div class="module-tags note-index-tags">' + tagsLine + '</div>\n'
    + '          </article>';
}

function writeWritingPage(entry, options) {
  const prefix = '../../';
  const articleExperience = options.articleExperience || null;
  const tagsHtml = renderTagLinks(entry.tags, prefix);
  const summaryHtml = entry.summary
    ? '<p class="module-header-body">' + escapeHtml(entry.summary) + '</p>'
    : '';

  const body = '    <div class="module-page">\n'
    + '      <header class="module-header">\n'
    + '        <h1 class="module-header-title">' + escapeHtml(entry.title) + '</h1>\n'
    + summaryHtml + '\n'
    + '        <p class="positioning-caption">Published ' + escapeHtml(entry.dateIso) + '</p>\n'
    + (tagsHtml ? ('        ' + tagsHtml + '\n') : '')
    + '      </header>\n\n'
    + '      <article class="module-essay note-content">\n'
    + '        <section class="essay-section">\n'
    + (articleExperience
      ? articleExperience.transformBody(entry.htmlBody).split('\n').map((line) => '          ' + line).join('\n')
      : entry.htmlBody.split('\n').map((line) => '          ' + line).join('\n')) + '\n'
    + '        </section>\n'
    + '      </article>\n\n'
    + '      <nav class="module-footer-nav module-footer-nav--section" aria-label="Section navigation">\n'
    + '        <a class="footer-nav-link" href="../" aria-label="' + escapeAttr(options.backLabelAria) + '">\n'
    + '          <span class="footer-nav-label-full">' + options.backLabelFull + '</span>\n'
    + '          <span class="footer-nav-label-short">' + options.backLabelShort + '</span>\n'
    + '        </a>\n'
    + (options.secondaryFooterLink
      ? ('        <a class="footer-nav-link" href="' + options.secondaryFooterLink.href + '" aria-label="' + escapeAttr(options.secondaryFooterLink.ariaLabel) + '">\n'
        + '          <span class="footer-nav-label-full">' + options.secondaryFooterLink.labelFull + '</span>\n'
        + '          <span class="footer-nav-label-short">' + options.secondaryFooterLink.labelShort + '</span>\n'
        + '        </a>\n')
      : '        <span></span>\n')
    + '      </nav>\n'
    + '    </div>';

  const html = htmlShell({
    title: entry.title + ' · ' + options.collectionTitle + ' · To the Bedrock',
    description: entry.summary || (options.itemLabel + ': ' + entry.title),
    prefix,
    nav: navHtml(prefix, options.navActive),
    main: body,
    mainClass: articleExperience ? articleExperience.mainClass : undefined,
    extraStyles: articleExperience ? articleExperience.styles.map((href) => prefix + href) : [],
    extraScripts: articleExperience ? articleExperience.scripts.map((src) => prefix + src) : []
  });

  const outDir = path.join(options.outputDir, entry.slug);
  ensureDir(outDir);
  writeFile(path.join(outDir, 'index.html'), html);
}

function writeNotePage(note) {
  writeWritingPage(note, {
    collectionTitle: 'Notes',
    itemLabel: 'Note',
    navActive: 'notes',
    outputDir: OUTPUT_NOTES_DIR,
    backLabelAria: 'Back to Notes',
    backLabelFull: '&larr; Back to Notes',
    backLabelShort: '&larr; Notes',
    secondaryFooterLink: null
  });
}

function writeNotesIndex(notes) {
  const prefix = '../';
  const listHtml = notes.length
    ? ('<div id="notes-list" class="essay-links essay-links--notes">\n'
      + notes.map((note) => renderWritingIndexCard(note, {
        searchAttrName: 'data-note-search',
        cardClassName: ''
      })).join('\n')
      + '\n        </div>')
    : '<p class="essay-body">No published notes yet.</p>';

  const body = '    <div class="module-page">\n'
    + '      <header class="module-header">\n'
    + '        <h1 class="module-header-title">Notes</h1>\n'
    + '        <p class="module-header-body prose-measure-wide">\n'
    + '          My notes are stories and reflections about the way we organise work, the way we do that work, related feedback loops, and the emergent phenomena that lead to tensions, fragility, and unexpected behaviors in organisations and technologies. Some notes become future <a href="../modules/">catalogue entries</a>. Longer essays live in <a href="../articles/">articles</a>. This is not a chronological blog feed; it is a field-notes layer connected to the interactive work.\n'
    + '        </p>\n'
    + '      </header>\n\n'
    + '      <article class="module-essay notes-index-listing">\n'
    + '        <section class="essay-section notes-index-section">\n'
    + '          <div class="notes-index-tools">\n'
    + '            <div class="note-search" role="search" aria-label="Search notes">\n'
    + '              <label class="visually-hidden" for="notes-search-input">Search notes</label>\n'
    + '              <span class="note-search-icon" aria-hidden="true"></span>\n'
    + '              <input id="notes-search-input" class="note-search-input" type="search" placeholder="Search notes" autocomplete="off" />\n'
    + '            </div>\n'
    + '          </div>\n'
    + '          ' + listHtml + '\n'
    + '        </section>\n'
    + '      </article>\n'
    + '    </div>';

  const html = htmlShell({
    title: 'Notes · To the Bedrock',
    description: 'Notes and stories behind the modules and models in To the Bedrock.',
    prefix,
    nav: navHtml(prefix, 'notes'),
    main: body,
    mainClass: 'main--notes-index',
    extraScripts: [prefix + 'js/notes-search.js']
  });

  writeFile(path.join(OUTPUT_NOTES_DIR, 'index.html'), html);
}

function writeArticlePage(article) {
  const experiences = {
    'product-management-intellectual-history': {
        mainClass: 'main--article-visual',
        styles: ['css/pages/product-management-history.css'],
        scripts: ['assets/vendor/d3.v7.min.js', 'js/product-management-history-data.js', 'js/product-management-history.js'],
        transformBody(htmlBody) {
          const marker = '<p>{{product-management-metro}}</p>';
          const transcript = productManagementHistory.stations.map((station) => '<li>\n'
            + '      <p><strong>' + escapeHtml(station.year + ' · ' + station.label) + '</strong></p>\n'
            + '      <p class="pm-map-transcript-source">' + escapeHtml(station.author) + ' · <em>' + escapeHtml(station.work) + '</em></p>\n'
            + '      <p class="pm-map-transcript-links">' + station.references.map((reference) => '<a href="' + escapeHtml(reference.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(reference.label) + '</a>').join(' · ') + '</p>\n'
            + '      <p><span>Contributed:</span> ' + escapeHtml(station.contributed) + '</p>\n'
            + '      <p><span>Limits &amp; failure modes:</span> ' + escapeHtml(station.limits) + '</p>\n'
            + '    </li>').join('\n');
          const figure = '<figure class="pm-map" data-pm-map>\n'
            + '  <div class="pm-map-toolbar" aria-label="Timeline controls">\n'
            + '    <div class="pm-map-lines" role="group" aria-label="Focus a lineage"></div>\n'
            + '  </div>\n'
            + '  <div class="pm-map-stage">\n'
            + '    <svg class="pm-map-svg" role="img" aria-labelledby="pm-map-title pm-map-desc"></svg>\n'
            + '    <div class="pm-map-tooltip" role="tooltip" hidden></div>\n'
            + '  </div>\n'
            + '  <div class="pm-map-detail" aria-live="polite">\n'
            + '    <div class="pm-map-detail-heading">\n'
            + '      <p class="pm-map-detail-kicker">Select a station</p>\n'
            + '      <p class="pm-map-detail-title">Four traditions become one profession</p>\n'
            + '      <p class="pm-map-detail-source"></p>\n'
            + '    </div>\n'
            + '    <div class="pm-map-detail-reading">\n'
            + '      <p class="pm-map-detail-label">Contributed</p>\n'
            + '      <p class="pm-map-detail-contributed">Choose a station to inspect the durable idea it added to the craft.</p>\n'
            + '    </div>\n'
            + '    <div class="pm-map-detail-reading">\n'
            + '      <p class="pm-map-detail-label">Limits &amp; failure modes</p>\n'
            + '      <p class="pm-map-detail-limits">See what the work omitted, where it aged badly, or how later practice distorted it.</p>\n'
            + '    </div>\n'
            + '  </div>\n'
            + '  <details class="pm-map-transcript">\n'
            + '    <summary>Read the complete station index</summary>\n'
            + '    <ol>\n' + transcript + '\n    </ol>\n'
            + '  </details>\n'
            + '  <figcaption>Selected works and events, 1931–2024. Stations run in approximate historical order; like a transit map, spacing is not to scale.</figcaption>\n'
            + '</figure>';
          if (!htmlBody.includes(marker)) throw new Error('Missing product management metro marker');
          return htmlBody.replace(marker, figure);
        }
      },
    lowvolumehighsoftware: {
      mainClass: 'main--narrow',
      styles: ['css/pages/lvhsc-article.css'],
      scripts: [],
      transformBody: insertLvhscFigures
    },
    'identity-and-difference': {
      mainClass: 'main--narrow',
      styles: ['css/pages/identity-difference.css'],
      scripts: ['js/identity-difference-model.js', 'js/identity-difference.js'],
      transformBody: insertIdentityDifferenceFigure
    }
  };

  writeWritingPage(article, {
    collectionTitle: 'Articles',
    itemLabel: 'Article',
    navActive: 'articles',
    outputDir: OUTPUT_ARTICLES_DIR,
    backLabelAria: 'Back to Articles',
    backLabelFull: '&larr; Back to Articles',
    backLabelShort: '&larr; Articles',
    articleExperience: experiences[article.slug] || null,
    secondaryFooterLink: {
      href: '../../notes/',
      ariaLabel: 'Back to Notes',
      labelFull: 'Back to Notes &rarr;',
      labelShort: 'Notes &rarr;'
    }
  });
}

function writeArticlesIndex(articles) {
  const prefix = '../';
  const listHtml = articles.length
    ? ('<div id="articles-list" class="essay-links essay-links--notes">\n'
      + articles.map((article) => renderWritingIndexCard(article, {
        searchAttrName: 'data-article-search',
        cardClassName: 'article-index-card'
      })).join('\n')
      + '\n        </div>')
    : '<p class="essay-body">No published articles yet.</p>';

  const body = '    <div class="module-page">\n'
    + '      <header class="module-header">\n'
    + '        <h1 class="module-header-title">Articles</h1>\n'
    + '        <p class="module-header-body">\n'
    + '          Long-form writing. Structured arguments, frameworks, and deeper analysis that goes beyond field notes. Shorter writing lives in <a href="../notes/">Notes</a>.\n'
    + '        </p>\n'
    + '      </header>\n\n'
    + '      <article class="module-essay">\n'
    + '        <section class="essay-section">\n'
    + '          <div class="note-search" role="search" aria-label="Search articles">\n'
    + '            <label class="visually-hidden" for="articles-search-input">Search articles</label>\n'
    + '            <span class="note-search-icon" aria-hidden="true"></span>\n'
    + '            <input id="articles-search-input" class="note-search-input" type="search" placeholder="Search articles" autocomplete="off" />\n'
    + '          </div>\n'
    + '          ' + listHtml + '\n'
    + '        </section>\n'
    + '      </article>\n'
    + '    </div>';

  const html = htmlShell({
    title: 'Articles · To the Bedrock',
    description: 'Long-form articles in To the Bedrock.',
    prefix,
    nav: navHtml(prefix, 'articles'),
    main: body,
    extraScripts: [prefix + 'js/articles-search.js']
  });

  writeFile(path.join(OUTPUT_ARTICLES_DIR, 'index.html'), html);
}

function writeTagPage(tag, notes, articles, modules) {
  const prefix = '../../';

  const noteItems = notes.length
    ? '<div class="essay-links">\n'
      + notes.map((note) => '          <a class="essay-link" href="../../notes/' + note.slug + '/">\n'
          + '            <span class="essay-link-label">' + escapeHtml(note.title) + '</span>\n'
          + (note.summary
            ? ('            <span class="essay-link-desc">' + escapeHtml(note.summary) + '</span>\n')
            : '')
          + '          </a>').join('\n')
      + '\n        </div>'
    : '<p class="essay-body">No notes yet for this tag.</p>';

  const moduleItems = modules.length
    ? '<div class="essay-links">\n'
      + modules.map((mod) => {
        const href = mod.url.startsWith('http://') || mod.url.startsWith('https://')
          ? mod.url
          : ('../../' + mod.url.replace(/^\/+/, ''));
        return '          <a class="essay-link" href="' + href + '">\n'
          + '            <span class="essay-link-label">' + escapeHtml(mod.title) + '</span>\n'
          + '            <span class="essay-link-desc">' + escapeHtml(mod.summary || 'Interactive module') + '</span>\n'
          + '          </a>';
      }).join('\n')
      + '\n        </div>'
    : '<p class="essay-body">No catalogue entries mapped to this tag yet.</p>';

  const articleItems = articles.length
    ? '<div class="essay-links">\n'
      + articles.map((article) => '          <a class="essay-link" href="../../articles/' + article.slug + '/">\n'
          + '            <span class="essay-link-label">' + escapeHtml(article.title) + '</span>\n'
          + (article.summary
            ? ('            <span class="essay-link-desc">' + escapeHtml(article.summary) + '</span>\n')
            : '')
          + '          </a>').join('\n')
      + '\n        </div>'
    : '<p class="essay-body">No articles yet for this tag.</p>';

  const body = '    <div class="module-page">\n'
    + '      <header class="module-header">\n'
    + '        <h1 class="module-header-title">Tag: ' + escapeHtml(tag.label) + '</h1>\n'
    + '        <p class="module-header-body">Related notes, articles, and catalogue entries for this theme.</p>\n'
    + '      </header>\n\n'
    + '      <article class="module-essay">\n'
    + '        <section class="essay-section">\n'
    + '          <h2 class="essay-heading">Notes</h2>\n'
    + '          ' + noteItems + '\n'
    + '        </section>\n'
    + '        <section class="essay-section">\n'
    + '          <h2 class="essay-heading">Articles</h2>\n'
    + '          ' + articleItems + '\n'
    + '        </section>\n'
    + '        <section class="essay-section">\n'
    + '          <h2 class="essay-heading">Catalogue</h2>\n'
    + '          ' + moduleItems + '\n'
    + '        </section>\n'
    + '      </article>\n\n'
    + '      <nav class="module-footer-nav module-footer-nav--section" aria-label="Section navigation">\n'
    + '        <a class="footer-nav-link" href="../../tags/" aria-label="Back to Tags">\n'
    + '          <span class="footer-nav-label-full">&larr; Back to Tags</span>\n'
    + '          <span class="footer-nav-label-short">&larr; Tags</span>\n'
    + '        </a>\n'
    + '        <a class="footer-nav-link" href="../../articles/" aria-label="Back to Articles">\n'
    + '          <span class="footer-nav-label-full">Back to Articles &rarr;</span>\n'
    + '          <span class="footer-nav-label-short">Articles &rarr;</span>\n'
    + '        </a>\n'
    + '      </nav>\n'
    + '    </div>';

  const html = htmlShell({
    title: 'Tag: ' + tag.label + ' · To the Bedrock',
    description: 'Tag page for ' + tag.label,
    prefix,
    nav: navHtml(prefix, 'notes'),
    main: body
  });

  const outDir = path.join(OUTPUT_TAGS_DIR, tag.slug);
  ensureDir(outDir);
  writeFile(path.join(outDir, 'index.html'), html);
}

function writeTagsIndex(tagsWithCounts) {
  const prefix = '../';
  const list = tagsWithCounts.length
    ? ('<div class="essay-links">\n'
      + tagsWithCounts.map((tag) => '          <a class="essay-link" href="./' + tag.slug + '/">\n'
        + '            <span class="essay-link-label">#' + escapeHtml(tag.label) + '</span>\n'
        + '            <span class="essay-link-desc">' + escapeHtml(
          formatCount(tag.noteCount, 'note', 'notes')
          + ' · '
          + formatCount(tag.articleCount, 'article', 'articles')
          + ' · '
          + formatCount(tag.moduleCount, 'catalogue entry', 'catalogue entries')
        ) + '</span>\n'
        + '          </a>').join('\n')
      + '\n        </div>')
    : '<p class="essay-body">No tags yet.</p>';

  const body = '    <div class="module-page">\n'
    + '      <header class="module-header">\n'
    + '        <h1 class="module-header-title">Tags</h1>\n'
    + '        <p class="module-header-body">Browse themes across notes, articles, and mapped catalogue entries.</p>\n'
    + '      </header>\n\n'
    + '      <article class="module-essay">\n'
    + '        <section class="essay-section">\n'
    + '          <h2 class="essay-heading">All Tags</h2>\n'
    + '          ' + list + '\n'
    + '        </section>\n'
    + '      </article>\n'
    + '    </div>';

  const html = htmlShell({
    title: 'Tags · To the Bedrock',
    description: 'Tag index across notes, articles, and catalogue entries.',
    prefix,
    nav: navHtml(prefix, 'notes'),
    main: body
  });

  writeFile(path.join(OUTPUT_TAGS_DIR, 'index.html'), html);
}

function cleanGeneratedDirs(baseDir, keepFiles) {
  if (!fs.existsSync(baseDir)) return;
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      removeDirIfExists(abs);
      continue;
    }
    if (entry.isFile() && !keepFiles.has(entry.name)) {
      fs.unlinkSync(abs);
    }
  }
}

function build() {
  ensureDir(PUBLISHED_NOTES_DIR);
  ensureDir(PUBLISHED_ARTICLES_DIR);
  ensureDir(OUTPUT_NOTES_DIR);
  ensureDir(OUTPUT_ARTICLES_DIR);
  ensureDir(OUTPUT_TAGS_DIR);
  ensureDir(DATA_DIR);

  const notes = collectNotes();
  const articles = collectArticles();
  assertNoCrossCollectionSlugCollision(notes, articles);
  const modules = readModulesMeta();
  const modulesById = new Map(modules.map((mod) => [mod.id, mod]));

  for (const note of notes) {
    note.relatedModules = resolveRelatedModules(note.relatedModules, modulesById);
  }
  for (const article of articles) {
    article.relatedModules = resolveRelatedModules(article.relatedModules, modulesById);
  }

  cleanGeneratedDirs(OUTPUT_NOTES_DIR, new Set(['index.html']));
  cleanGeneratedDirs(OUTPUT_ARTICLES_DIR, new Set(['index.html']));
  cleanGeneratedDirs(OUTPUT_TAGS_DIR, new Set(['index.html']));

  for (const note of notes) {
    writeNotePage(note);
  }
  for (const article of articles) {
    writeArticlePage(article);
  }

  writeNotesIndex(notes);
  writeArticlesIndex(articles);

  const tagsMap = new Map();

  for (const note of notes) {
    for (const tag of note.tags) {
      if (!tagsMap.has(tag.slug)) tagsMap.set(tag.slug, { label: tag.label, slug: tag.slug, notes: [], articles: [], modules: [] });
      tagsMap.get(tag.slug).notes.push(note);
    }
  }
  for (const article of articles) {
    for (const tag of article.tags) {
      if (!tagsMap.has(tag.slug)) tagsMap.set(tag.slug, { label: tag.label, slug: tag.slug, notes: [], articles: [], modules: [] });
      tagsMap.get(tag.slug).articles.push(article);
    }
  }

  for (const mod of modules) {
    for (const tag of mod.tags) {
      if (!tagsMap.has(tag.slug)) tagsMap.set(tag.slug, { label: tag.label, slug: tag.slug, notes: [], articles: [], modules: [] });
      tagsMap.get(tag.slug).modules.push(mod);
    }
  }

  const tags = Array.from(tagsMap.values()).sort((a, b) => a.label.localeCompare(b.label));

  for (const tag of tags) {
    writeTagPage(tag, tag.notes, tag.articles, tag.modules);
  }

  writeTagsIndex(tags.map((tag) => ({
    label: tag.label,
    slug: tag.slug,
    noteCount: tag.notes.length,
    articleCount: tag.articles.length,
    moduleCount: tag.modules.length
  })));

  writeFile(path.join(DATA_DIR, 'notes-index.json'), JSON.stringify(notes.map((note) => ({
    title: note.title,
    slug: note.slug,
    summary: note.cardSummary,
    date: note.dateIso,
    tags: note.tags,
    relatedModules: note.relatedModules
  })), null, 2) + '\n');

  writeFile(path.join(DATA_DIR, 'articles-index.json'), JSON.stringify(articles.map((article) => ({
    title: article.title,
    slug: article.slug,
    summary: article.cardSummary,
    date: article.dateIso,
    tags: article.tags,
    relatedModules: article.relatedModules
  })), null, 2) + '\n');

  writeFile(path.join(DATA_DIR, 'tags-index.json'), JSON.stringify(tags.map((tag) => ({
    label: tag.label,
    slug: tag.slug,
    notes: tag.notes.map((note) => note.slug),
    articles: tag.articles.map((article) => article.slug),
    modules: tag.modules.map((mod) => mod.id)
  })), null, 2) + '\n');

  console.log('PASS: built notes, articles, and tags');
  console.log('Generated notes:', notes.length);
  console.log('Generated articles:', articles.length);
  console.log('Generated tags:', tags.length);
}

if (require.main === module) {
  build();
} else {
  module.exports = {
    sanitizeHref,
    renderInline,
    renderMarkdown,
  };
}
