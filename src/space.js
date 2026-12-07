(function (root) {
  'use strict';

  const HEX_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
  const SAFE_URL_RE = /^(?:https?:\/\/|\/|\.\/|\.\.\/|#)/i;

  function sanitizeAccent(value, fallback) {
    const s = typeof value === 'string' ? value.trim() : '';
    return HEX_RE.test(s) ? s : (fallback || '#5ad1ff');
  }

  function safeUrl(value) {
    const s = typeof value === 'string' ? value.trim() : '';
    return SAFE_URL_RE.test(s) ? s : '#';
  }

  function parseFrontmatter(text) {
    const src = String(text || '');
    const m = src.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
    if (!m) return { meta: {}, body: src };
    const meta = {};
    for (const line of m[1].split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key) meta[key] = val;
    }
    return { meta, body: src.slice(m[0].length) };
  }

  function appendInline(parent, text, doc) {
    const tokenRe = /(`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g;
    let last = 0;
    let match;
    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > last) {
        parent.appendChild(doc.createTextNode(text.slice(last, match.index)));
      }
      const tok = match[0];
      if (tok.startsWith('`')) {
        const code = doc.createElement('code');
        code.textContent = tok.slice(1, -1);
        parent.appendChild(code);
      } else if (tok.startsWith('**')) {
        const strong = doc.createElement('strong');
        strong.textContent = tok.slice(2, -2);
        parent.appendChild(strong);
      } else if (tok.startsWith('[')) {
        const lm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        if (lm) {
          const a = doc.createElement('a');
          const href = safeUrl(lm[2]);
          a.setAttribute('href', href);
          if (/^https?:\/\//i.test(href)) {
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener noreferrer');
          }
          a.textContent = lm[1];
          parent.appendChild(a);
        }
      }
      last = tokenRe.lastIndex;
    }
    if (last < text.length) {
      parent.appendChild(doc.createTextNode(text.slice(last)));
    }
  }

  function renderMarkdownToDom(container, markdown, doc) {
    container.textContent = '';
    const lines = String(markdown || '').split(/\r?\n/);
    let i = 0;
    while (i < lines.length) {
      const stripped = lines[i].trim();
      if (!stripped) { i += 1; continue; }
      if (stripped.startsWith('```')) {
        const buf = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          buf.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) i += 1;
        const pre = doc.createElement('pre');
        const code = doc.createElement('code');
        code.textContent = buf.join('\n');
        pre.appendChild(code);
        container.appendChild(pre);
        continue;
      }
      const hm = stripped.match(/^(#{1,6})\s+(.*)$/);
      if (hm) {
        const h = doc.createElement('h' + hm[1].length);
        appendInline(h, hm[2], doc);
        container.appendChild(h);
        i += 1;
        continue;
      }
      if (/^[-*+]\s+/.test(stripped)) {
        const ul = doc.createElement('ul');
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
          const li = doc.createElement('li');
          appendInline(li, lines[i].trim().replace(/^[-*+]\s+/, ''), doc);
          ul.appendChild(li);
          i += 1;
        }
        container.appendChild(ul);
        continue;
      }
      const p = doc.createElement('p');
      appendInline(p, stripped, doc);
      container.appendChild(p);
      i += 1;
    }
  }

  async function boot() {
    if (typeof document === 'undefined' || typeof fetch === 'undefined') return;
    let cfg = {};
    try {
      const res = await fetch('./aither.config.json', { cache: 'no-cache' });
      if (res.ok) cfg = await res.json();
    } catch (_) {}

    let md = '';
    try {
      const res = await fetch('./README.md', { cache: 'no-cache' });
      if (res.ok) md = await res.text();
    } catch (_) {}

    const parsed = parseFrontmatter(md);
    const merged = Object.assign({}, parsed.meta, cfg);
    const accent = sanitizeAccent(merged.accentColor || merged.colorFrom);
    document.documentElement.style.setProperty('--accent', accent);
    const name = merged.name || merged.title || 'Aither Space';
    const tagline = merged.tagline || merged.short_description || '';
    const handle = merged.handle || 'space';

    const nameEl = document.querySelector('[data-space="name"]');
    if (nameEl) nameEl.textContent = name;
    document.title = name;
    const tagEl = document.querySelector('[data-space="tagline"]');
    if (tagEl) tagEl.textContent = tagline;
    const handleEl = document.querySelector('[data-space="handle"]');
    if (handleEl) handleEl.textContent = handle;

    const main = document.getElementById('content');
    if (main) {
      renderMarkdownToDom(main, parsed.body || ('# ' + name + '\n\n' + tagline), document);
    }
    window.AITHER_SPACE = merged;
  }

  const api = { sanitizeAccent, safeUrl, parseFrontmatter, renderMarkdownToDom };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.AitherReadmeSpace = api;
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
