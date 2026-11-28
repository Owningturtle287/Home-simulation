# Home Simulator

An interactive, furnished reconstruction of the current upstairs floor plan and attached garage. The model uses the floor plan’s wall and opening coordinates. The French-door opening is the scale reference, and room dimensions are approximate. Materials and furniture are rendered from procedural geometry and textures.

## Walkthrough

- **Desktop:** drag to look, move with **WASD** or the arrow keys, or click a clear patch of floor.
- **Phone:** drag the view to look and use the on-screen stick to walk. The room strip and floor plan jump directly to each space.
- **Overview:** orbit and zoom the roof-off model. Select a room to enter it.
- **Lighting:** choose a time or drag the slider. Natural light and interior fixtures can be adjusted independently.

The staircase to the basement is visible from the upstairs hall. The utility stairs connect to the garage.

## Run locally

```sh
npm ci
npm run dev
```

Use `npm run build` for the static production build and `npm run preview` to check it. Geometry checks run with `npm test`.

## Publish and install

The **Publish walkthrough** workflow builds and publishes to GitHub Pages. In this repository’s **Settings → Pages**, set the publishing source to **GitHub Actions**. The workflow run’s `github-pages` deployment link opens the walkthrough.

On iPhone, open the published link in Safari, use **Share → Add to Home Screen**, and enable **Open as Web App**. In Chrome on Android, use **Install app** or **Add to Home screen**. The production build includes a manifest and caches its assets for offline use after it loads once.
