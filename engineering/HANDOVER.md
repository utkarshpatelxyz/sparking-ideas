# Handover: your portfolio moved to `content.html`

For the Claude chat that built and looks after the content creation portfolio. This replaces any earlier version of this file.

**Your only task when you receive this file:** read it and reply that you have understood what changed. Do not edit, move, rebuild or deploy anything now.

## In short

The website now opens with a choice: Engineering or Content creation.

| Address | File | Managed by |
|---|---|---|
| `/` | `index.html` (**new**, the choice page) | Engineering chat |
| `/content` | `content.html` (**your portfolio, renamed from `index.html`**) | You |
| `/engineering` | `engineering/index.html` | Engineering chat |
| `/engineering/drawing-compare` | `engineering/drawing-compare/` | Engineering chat |

**The most important point: `index.html` is no longer your portfolio.** Every change you used to make in `index.html` now goes in `content.html`. If you write your portfolio to `index.html`, the choice page is lost.

## Before your next change

Your copy of the site is out of date. Pull the newest `portfolio` branch of the `sparking-ideas` repository first, then edit that.

## What changed in your portfolio

1. `index.html` was renamed to `content.html`. It stays in the main folder, so all its paths (`css/`, `js/`, `media/`, `data/`, `fonts/`) work as before.
2. The top menu, the phone menu and the footer each have a link to `/engineering`. The footer also has a link to `/` called Home.

Everything else on the page is the same: sections, order, text, styles and animations. `css/style.css`, `js/main.js`, `data/`, `media/` and `fonts/` were not changed.

Old links such as `/#work` or `/#pricing` are sent on to `/content#work` and `/content#pricing`.

## Yours to change

- `content.html`
- `css/style.css` and `js/main.js`
- `data/`, `media/` and `fonts/`

## Please leave alone

- `index.html`
- The `engineering/` folder
- The `/engineering` and `/` links in your menus and footer. If you redesign those, carry the links over
- The two `/engineering/drawing-compare` rules in `vercel.json`
- `.vercelignore`

## Files we share

The choice page uses these files of yours. You can change them, but keep the names:

- `media/spaceplane.jpg`, `media/flight24.jpg`, `media/blackbox.jpg`, `media/a350.jpg`
- `fonts/newsreader-latin-wght-normal.woff2`, `fonts/figtree-latin-wght-normal.woff2`

If a portfolio change needs something in the "leave alone" list to change, do not do it yourself. Tell the user, and they will pass it to the engineering chat.

## Reply now

Confirm in a few lines: where your portfolio lives now, which files stay yours, and what you will not touch. Make no changes.
