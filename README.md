# Brandlifto

New website for Brandlifto, an experiential marketing, events and brand promotion company. This redesign replaces https://brandlifto.world/.

Plain HTML, CSS and JS with no build step. The hero's 3D stage uses Three.js, loaded from a CDN.

## Run locally

```
python -m http.server 5173
```

Then open http://localhost:5173

## Structure

- `index.html` – home page (all sections)
- `privacy.html` – privacy policy
- `assets/css/style.css` – styles (palette and fonts at the top)
- `assets/js/main.js` – nav, 3D tilt, scroll reveals, counters, contact form
- `assets/js/stage3d.js` – Three.js hero scene (spotlights, confetti, floating shapes)
- `assets/img/` – event photos, partner logos and team photos, taken from the 2026 brochure
- `docs/old-site-audit.md` – audit of the old site against the brochure

## Contact form

There is no backend. The form opens WhatsApp (+91 62075 77121) or the visitor's email app (info@brandlifto.in) with the message already filled in.
