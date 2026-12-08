# Owen Hall: automation portfolio

The public portfolio page for Owen Hall's AI automation and small custom app work.

Live at https://owen02hall-coder.github.io/owen-hall-automation/

## What is here

- `index.html`, `styles.css`, `script.js`: the whole site. Plain HTML, CSS and JavaScript, no build step.
- `img/`: screenshots and pictures, saved as WebP.
- `fonts/`: Bricolage Grotesque and Instrument Sans (both under the SIL Open Font License), served from this repo so the page calls no outside service.
- `og.png`, `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`: the link preview picture and icons.

No cookies, no analytics, no trackers, no server code.

## Editing

Each project is one `<article class="project">` block in `index.html`. Copy a block, change the words and the picture, and keep the caption under the picture honest: say whether it is a real screenshot or a drawing.

To preview on your computer, open `index.html` in a browser, or run `python3 -m http.server` in this folder.

## Publishing

GitHub Pages serves the `main` branch from the root folder. Every push to `main` goes live in a minute or two.
