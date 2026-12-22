import SlippyMapGlobe from 'three-slippy-map-globe'
import { MAP_TILES } from '../../services/mapTiles.js'

// real map tiles (streets, city names) laid on top of the atlas globe.
// the atlas picture stays below them, so there is never an empty spot while they load

// how high above the globe the tiles are, in globe radiuses. pins and threads sit just above them
export const TILE_HEIGHT = 0.00005

const vec3 = (color) => 'vec3(' + color.map((c) => c.toFixed(2)).join(', ') + ')'

// give the tiles our atlas colors: blue parts (water) become our sea color,
// everything else gets a paper tone. dark text and roads stay dark
const ATLAS_COLORS = `
  #include <map_fragment>
  float water = smoothstep(0.0, 0.04, diffuseColor.b - diffuseColor.r);
  diffuseColor.rgb *= mix(${vec3(MAP_TILES.land)}, ${vec3(MAP_TILES.water)}, water);
`

export function createTiles(globeRadius) {
  const tiles = new SlippyMapGlobe(globeRadius * (1 + TILE_HEIGHT), {
    tileUrl: (x, y, level) => MAP_TILES.url.replace('{z}', level).replace('{x}', x).replace('{y}', y),
    maxLevel: 17,
  })
  tiles.curvatureResolution = 0.5 // rounder pieces, otherwise they sink into the globe
  // small pictures get blurry, so take the next zoom level a bit earlier
  if (!MAP_TILES.sharp) tiles.thresholds = tiles.thresholds.map((t) => t * 1.6)
  tiles.addEventListener('childadded', (e) => {
    e.child.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', ATLAS_COLORS)
    }
  })
  return tiles
}
