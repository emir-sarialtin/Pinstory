// where the map pictures come from. used by the globe, the place picker and the friends' maps.
// CARTO needs a (free) key since autumn 2026: https://carto.com/basemaps/apikey/
// without a key we use the standard OpenStreetMap tiles, which need no sign up
const CARTO_KEY = import.meta.env.VITE_CARTO_KEY

const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

// water / land: what the globe multiplies the colors with, so they look like our atlas (see globeTiles.js)
export const MAP_TILES = CARTO_KEY
  ? {
      url: 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png?key=' + CARTO_KEY,
      attribution: OSM + ' &copy; <a href="https://carto.com/attributions">CARTO</a>',
      sharp: true, // 512 px pictures
      water: [0.5, 0.79, 0.71],
      land: [0.92, 0.84, 0.63],
    }
  : {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: OSM,
      sharp: false,
      water: [0.83, 0.85, 0.69],
      land: [1, 0.9, 0.68],
    }
