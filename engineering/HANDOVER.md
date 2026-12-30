# Handover: the site now has an Engineering section

For the Claude chat that built and looks after the portfolio.

**Your only task when you receive this file:** read it and reply that you have understood what changed. Do not edit, move, rebuild or deploy anything now.

## In short

- The site has two parts: the **portfolio** (yours) and an **Engineering section** (managed in a separate Claude chat).
- Nothing in the portfolio was moved, renamed or restyled. All your files are where you left them.
- Your change requests still go to the same files as before: `index.html`, `css/style.css`, `js/main.js`, `data/`, `media/`, `fonts/`.

## Before your next change

Your own copy of the site is now out of date. Pull the newest `portfolio` branch of the `sparking-ideas` repository first and edit that. If you upload an older `index.html` or `vercel.json`, the Engineering section disappears from the site.

## What was added

| Where | What |
|---|---|
| `engineering/` (new folder) | Everything for the Engineering section |
| `engineering/home.css` | Styles of the section on the home page. Every class starts with `eng-` |
| `engineering/drawing-compare/` | The tool "Drawing Compare", a separate page at `/engineering/drawing-compare` with its own styles, scripts, fonts and libraries |
| `engineering/HANDOVER.md` | This file. It is not published on the website |
| `.vercelignore` (new file) | Keeps this file off the website |

## What was changed in your files

Only two existing files were touched.

**`index.html`**, five additions and nothing removed:

1. In `<head>`, after `css/style.css`: `<link rel="stylesheet" href="engineering/home.css">`
2. In the top menu (`.nav-links`), between Pricing and About: a link to `#engineering`
3. In the phone menu (`.sheet`), between Pricing and About: the same link
4. In the footer links, after Pricing: the same link
5. Between the FAQ and the About section: the section itself, `<section class="eng-sec" id="engineering">`, between these two markers:

```html
<!-- ENGINEERING:START ... -->
<!-- ENGINEERING:END -->
```

**`vercel.json`**, two header rules added at the end of `headers`, both for `/engineering/drawing-compare`. Your existing rules are unchanged.

`css/style.css`, `js/main.js`, `data/`, `media/` and `fonts/` were not changed.

## The order of the home page now

Hero, reel, icons, statement, story, Services, Work, proof, Pricing, FAQ, **Engineering**, About, Contact, footer.

## Yours to change

Everything in the portfolio: all sections other than Engineering, the menu, the footer, `css/style.css`, `js/main.js`, `data/`, `media/`, `fonts/`.

## Please leave alone

- The `engineering/` folder
- Everything between `ENGINEERING:START` and `ENGINEERING:END` in `index.html`
- The `engineering/home.css` line in `<head>`
- The three `#engineering` links. If you redesign the menu or footer, carry them over
- The two `/engineering/drawing-compare` rules in `vercel.json`
- `.vercelignore`

Two things to avoid in your own files, because they would reach into the section:

- Do not use class names that start with `eng-`
- Do not add styles or scripts that act on every `section`, `article`, `h2` or `svg` on the page

If a portfolio change needs something in this list to change, do not do it yourself. Tell the user, and they will pass it to the engineering chat.

## Reply now

Confirm in a few lines: what was added, which files stay yours, and what you will not touch. Make no changes.
