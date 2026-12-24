# yogeshry.github.io

Personal academic website of Yogesh Rai, PhD student in visual analytics at the University of Alabama in Huntsville.

Live site: https://yogeshry.github.io

## How it is built

The site is plain HTML, one stylesheet, and one script. There is no build step and no dependency to install. The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

- No web fonts, no analytics, and no requests to other hosts. Text uses the system font of the device.
- The script is optional. Without it every page still shows all of its content, and the figure on the home page shows its starting state.
- The layout is checked at 23 widths from 320 px to 1920 px. It has styles for print, for reduced motion, and for Windows contrast themes (forced colors).

## Preview

Open `index.html` in a browser. The script rewrites the links when a page is opened from disk, so all seven content pages can be reached this way.

The four redirect files (`about.html`, `about/index.html`, `resume.html`, and `sitemap/index.html`) point at addresses that start with `/`. They work on GitHub Pages, but not when opened from disk.

A plain static server such as `python -m http.server` shows the home page, but it does not add `.html` to addresses like `/publication/2026-sigma`, so the paper and talk pages return 404 there. GitHub Pages does add it. `404.html` uses addresses that start with `/`, so it is styled only when the site is served from the root of a host.

## Files

```
index.html                                  Home: research, publications, talks, news, industry roles
publications/index.html                     /publications/
publication/2026-sigma.html                 /publication/2026-sigma
publication/2025-walking-through-time.html  /publication/2025-walking-through-time
talks/index.html                            /talks/
talks/2026-11-12-sigma-ieee-vis.html        /talks/2026-11-12-sigma-ieee-vis
cv/index.html                               /cv/ (prints on two pages, A4 or Letter)
404.html                                    Shown for any address that does not exist

about/index.html, about.html                Redirect to /
resume.html                                 Redirects to /cv/
sitemap/index.html                          Redirects to /

assets/css/site.css                         All styles
assets/js/site.js                           All behavior
assets/img/favicon.svg                      Source of the icon
assets/img/og.png                           Image for link previews, 1200 x 630
favicon.ico, apple-touch-icon.png           Rendered from favicon.svg
sitemap.xml, robots.txt                     For search engines
.nojekyll                                   Turns off the Jekyll build on GitHub Pages
```

The addresses of the earlier Jekyll version are kept, so existing links and search results still work.

## Editing

Each page is a complete HTML file. The header and the footer are repeated in all eight pages (seven content pages and `404.html`), so a change to either one has to be made in every page.

Pages in a folder are one level deep and reach the shared files with `../`. `404.html` uses addresses that start with `/`, because it is served for addresses at any depth.

Two attributes are read by the script:

- `data-scroll="<name>"` marks a block that can scroll sideways on a narrow screen, such as a code listing or a table. While the block overflows, the script makes it reachable with the keyboard and gives it that name. Add the attribute to every new code listing or wide table.
- `<span data-year>` holds the year in the footer. The script replaces it with the current year once that is later, so the footer needs no yearly edit.

### Add a publication

1. Copy `publication/2026-sigma.html` to `publication/<year>-<short-name>.html`. Update the `<title>`, the description, the canonical address, the `og:` tags, the JSON-LD block, and the body.
2. Add an entry to `publications/index.html`, to the "Publications." list in `index.html`, and to the Publications section of `cv/index.html`.
3. Add the address to `sitemap.xml`.
4. To list it in the footer, add a link to the "Research" column in every page.

### Add a talk

1. Copy `talks/2026-11-12-sigma-ieee-vis.html` to `talks/<date>-<short-name>.html`. Update the `<title>`, the description, the canonical address, the `og:` tags, and the body. Talk pages have no JSON-LD block.
2. Add an entry to `talks/index.html`, to the "Talks" list in `index.html`, and to the Talks section of `cv/index.html`.
3. Add the address to `sitemap.xml`.

### Add a news item

In the "News" list in `index.html`, add a `<div>` that holds a `<dt>` with the year and a `<dd>` with the text.

### Change the availability notice

The notice about internships appears in two places in `index.html`: the ribbon under the header and the block above the footer.

## The figure on the home page

The figure evaluates one rule of `sample.uc1.json`, the specification for the Gapminder use case in the [SIGMA repository](https://github.com/yogeshry/SIGMA_NEW).

- The predicate and the mapping shown on the page are copied from that file. The predicate's `description` field is left out.
- The same rule is stored as `SPEC` in `assets/js/site.js`. If the rule changes, update `SPEC` and the code blocks under the figure in `index.html` together.
- The tablet (1920 x 1200 px at 206 ppi) and the phone (1080 x 2340 px at 395 ppi) are drawn to scale. Their sizes and ids come from the test mode of the runtime.
- The evaluation follows the C# runtime: the distance between two edges, the angle between two axes with a 2 degree tolerance, an event when the predicate becomes true, and a parameter mapped from 0-12 cm to 0-1 in steps of 0.1 while it stays true.

The figure is a JavaScript re-implementation for illustration. The actual runtime runs in Unity on HoloLens 2 and tracks real devices.

The phone can be moved in three ways: drag it, click or tap a spot on the stage, or focus the figure with the Tab key and use the arrow keys (0.5 cm per press; Page Up and Page Down move 2 cm). On a touch screen, a vertical swipe or a pinch that starts on the phone still scrolls or zooms the page.

## Printing

- The CV fits on two pages on A4 and on Letter.
- A page printed from a local copy has its internal links rewritten to `https://yogeshry.github.io/...` for the print. The script takes the address from the page's canonical link and restores the links afterwards.
- Before a print, the script fits the figure to the paper. `PRINT_BOX` in `assets/js/site.js` and the `aspect-ratio` of `.sigma__svg` in the print styles describe the same shape (690 x 300), so change them together.

## Icons and the preview image

`assets/img/favicon.svg` is the source. `favicon.ico` holds 16, 32, and 48 px renderings of it, and `apple-touch-icon.png` is a 180 px rendering without the rounded corners. `assets/img/og.png` is a 1200 x 630 card with the name and the first sentence of the home page. All three were rendered with headless Chrome. Render them again if the icon, the name, or that sentence changes.

## Before publishing a change

- Open every content page from disk and follow its links.
- Check the home page at a phone width (about 390 px) and at a desktop width.
- In the figure, drag the phone, click a spot on the stage, move the phone with the arrow keys, and try the "Rotate the phone" button.
- Print the CV to PDF and confirm it still fits on two pages.
