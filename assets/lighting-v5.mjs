// A single fixed-direction night key casts all world shadows. Its small
// shadow camera follows the car; the direction and brightness do not.
const OFFSET = [-24, 28, -18]
const HALF_VIEW = 31
const RIGHT = [0.6, -0.8] // horizontal vector perpendicular to the key
const ALONG = [0.8, 0.6]
const UP_PROJECTED = 28 / Math.hypot(...OFFSET)
export function mountNightShadows(renderer, scene, light, compact = false) {
  renderer.shadowMap.enabled = true
  light.castShadow = true
  const mapSize = Math.min(renderer.capabilities.maxTextureSize, compact ? 768 : 1024)
  const shadow = light.shadow
  shadow.mapSize.set(mapSize, mapSize)
  shadow.intensity = 0.9
  shadow.bias = -0.00013
  shadow.normalBias = 0.035
  shadow.radius = 2
  Object.assign(shadow.camera, {
    left: -HALF_VIEW, right: HALF_VIEW, bottom: -HALF_VIEW, top: HALF_VIEW, near: 0.5, far: 110
  })
  shadow.camera.updateProjectionMatrix()
  scene.add(light, light.target)
  const texel = 2 * HALF_VIEW / mapSize
  function track(x, z) {
    const across = Math.round((x * RIGHT[0] + z * RIGHT[1]) / texel) * texel
    const along = Math.round((x * ALONG[0] + z * ALONG[1]) * UP_PROJECTED / texel) * texel / UP_PROJECTED
    const cx = across * RIGHT[0] + along * ALONG[0]
    const cz = across * RIGHT[1] + along * ALONG[1]
    light.target.position.set(cx, 0, cz)
    light.position.set(cx + OFFSET[0], OFFSET[1], cz + OFFSET[2])
  }
  track(0, 0)
  return {track, dispose: () => shadow.dispose()}
}
