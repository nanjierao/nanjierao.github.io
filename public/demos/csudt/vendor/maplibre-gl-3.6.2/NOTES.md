# MapLibre GL JS 3.6.2

- What: the map library of the CS-UDT planner dashboard (`../../csudt_dashboard.html`).
- Source: the npm package `maplibre-gl@3.6.2` (`npm pack maplibre-gl@3.6.2`), files
  `dist/maplibre-gl.js` and `dist/maplibre-gl.css`, and the package's `LICENSE.txt`.
- License: BSD-3-Clause (`LICENSE.txt`, which also carries the BSD-3-Clause notice of the
  mapbox-gl-js v1.13 code it contains).
- Copied on Dec 11, 2026. Changed: nothing. The files are byte for byte the package's.
  sha256 of `maplibre-gl.js`: c46084df69bbaa995b301a515274a86ec53905c78459b80dccbc27a0c0b8d13b;
  of `maplibre-gl.css`: 731181d400d65a8b09d842f55b70bc4dc11010b15b8549e2c65a69d233fbdd2e.
- Why here: the dashboard used to load these two files from unpkg.com. Served from this site, the
  page needs no outside host for its code; only the map tiles still come from
  tile.openstreetmap.org.
- The last line of `maplibre-gl.js` names a source map (`maplibre-gl.js.map`) that is not copied;
  browsers ask for it only when their developer tools are open.
