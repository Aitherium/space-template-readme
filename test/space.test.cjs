'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const spaceJsPath = process.env.SPACE_JS || path.join(__dirname, '..', 'src', 'space.js');
const api = require(spaceJsPath);

test('parseFrontmatter extracts yaml keys and preserves markdown body', () => {
  const input = '---\ntitle: "The Aither World"\naccentColor: "#00e5ff"\n---\n# Heading\nBody';
  const { meta, body } = api.parseFrontmatter(input);
  assert.equal(meta.title, 'The Aither World');
  assert.equal(meta.accentColor, '#00e5ff');
  assert.equal(body.trim(), '# Heading\nBody');
});

test('safeUrl blocks javascript: and allows https / relative paths', () => {
  assert.equal(api.safeUrl('javascript:alert(1)'), '#');
  assert.equal(api.safeUrl('data:text/html,<script>'), '#');
  assert.equal(api.safeUrl('https://aitherium.com'), 'https://aitherium.com');
  assert.equal(api.safeUrl('./space.json'), './space.json');
});

test('sanitizeAccent rejects non-hex CSS injection', () => {
  assert.equal(api.sanitizeAccent('#5ad1ff'), '#5ad1ff');
  assert.equal(api.sanitizeAccent('red; background: url(evil)'), '#5ad1ff');
});
