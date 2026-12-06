# Nitish Portfolio

Interactive personal portfolio: plain HTML, CSS and JavaScript. No build step, no install.

## Run it in VS Code
1. Open this folder in VS Code (`code "E:\PORTFOLIO\NITISH PORTFOLIO"`).
2. Install the recommended **Live Server** extension when VS Code asks.
3. Right-click `index.html` → **Open with Live Server**. It reloads on every save.

(Or just double-click `index.html`.)

## Where things are
| File | What to edit |
|---|---|
| `js/data.js` | **All content**: projects, agency, channels, skills, timeline, links |
| `css/style.css` | Colours (top `:root` block), layout, animations |
| `js/main.js` | Interactions: terminal, filters, tilt cards, chat demo, Ctrl+K palette, hero network |
| `assets/images/` | Project images (add `image: "assets/images/x.jpg"` to a project) |
| `_old-react-portfolio/` | Local copy of the v1 React version (not committed; v1 is in git history) |

## Add a project
Copy one block inside `projects: [ ... ]` in `js/data.js`, change the fields, save. `category` is one of `ai`, `automation`, `fullstack`, `research`.

## Interactive bits
- Preloader, custom cursor, film grain, scroll progress bar, hide-on-scroll nav with text-scramble links.
- Hero: a 3D constellation orb drawn on canvas. Every project is an orbiting node: drag to spin, click a node to open it.
- About: a statement that lights up word by word as you scroll, plus a playable terminal (`help`, `projects`, `open sentinel`, `lab`, `sudo hire`).
- Selected work: sticky panels that stack and dim as you scroll; generative line art where there's no photo.
- Full index: every project and repo, with search, filters and a hover image that follows the cursor.
- Agency: animated WhatsApp hiring-bot chat, services, process and pricing.
- `Ctrl + K`: command palette to jump anywhere. Respects reduced-motion settings.

## Design tokens
Colours, fonts, spacing and easing are CSS variables at the top of `css/style.css` (palette "Signal": graphite `#08080a`, bone `#edebe6`, acid `#c8ff2e`, ember `#ff5a1f`).

## Deploy
Static site, no build. GitHub Pages: repo Settings → Pages → Deploy from branch `main`, folder `/ (root)`. Or import the repo into Vercel/Netlify with no build command.

## Security
See [SECURITY.md](SECURITY.md). Before pushing, you can run `bash scripts/guard.sh` (GitHub runs it on every push too).
