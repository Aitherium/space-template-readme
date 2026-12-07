# space-template-readme

A zero-config GitHub Pages Space and AitherSpaces Organization / Profile Card rendered directly from your repository's `README.md`.

## What this is, plainly

The page is static. It has no backend, sets no cookies, stores nothing and has no login. When you open it, it reads `./aither.config.json` and `./README.md` from your own GitHub Pages site, strips optional YAML frontmatter, and renders the Markdown safely using DOM nodes (`textContent`, never `innerHTML`) so raw HTML in a README can never execute scripts.

## Using it

Create a repository from this template (or run `awspace init --template readme`), edit `README.md`, and push to `main`:

```markdown
---
title: My Organization
tagline: Local-first tools for agents.
accentColor: "#5ad1ff"
handle: myorg
---

# My Organization

Every project installs on its own and runs offline.
```

## Building

```bash
./build.sh
```

Builds `dist/site.tar.gz` and runs `node --test test/*.cjs` against the built `space.js`.
