// The circuit is set in Tampa (28° N). Use the player's civil clock as the
// track clock, not as a claim about the player's actual latitude or longitude.
const TAMPA_LAT = 28 * Math.PI / 180
const DAY_MS = 86400000
const MOON = [-24, 28, -18]
const HALF_VIEW = 31
const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
const mix = (a, b, x) => a + (b - a) * x
function smooth(a, b, value) {
  const t = clamp((value - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

// Seasonal declination approximation: NOAA General Solar Position Calculations.
// This deliberately treats 12:00 local as solar noon: no position data required.
export function localSun(date) {
  // Calculate day-of-year from calendar fields, unaffected by DST day lengths.
  const year = date.getFullYear()
  const start = Date.UTC(year, 0, 1)
  const days = (Date.UTC(year + 1, 0, 1) - start) / DAY_MS
  const day = (Date.UTC(year, date.getMonth(), date.getDate()) - start) / DAY_MS
  const hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600
  const g = 2 * Math.PI * (day + (hour - 12) / 24) / days
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const ha = (hour - 12) * Math.PI / 12
  const x = -Math.cos(decl) * Math.sin(ha) // +X = east
  const y = Math.sin(TAMPA_LAT) * Math.sin(decl) + Math.cos(TAMPA_LAT) * Math.cos(decl) * Math.cos(ha)
  const z = Math.sin(TAMPA_LAT) * Math.cos(decl) * Math.cos(ha) - Math.cos(TAMPA_LAT) * Math.sin(decl) // -Z = north
  return {x, y, z, elevation: Math.asin(clamp(y, -1, 1)) * 180 / Math.PI}
}

export function mountLocalLighting(renderer, scene, key, fill, sunDisc, compact = false, clock = Date.now) {
  renderer.shadowMap.enabled = true
  key.castShadow = true
  const mapSize = Math.min(renderer.capabilities.maxTextureSize, compact ? 768 : 1024)
  const shadow = key.shadow
  shadow.mapSize.set(mapSize, mapSize)
  shadow.intensity = 0.9
  shadow.bias = -0.00013
  shadow.normalBias = 0.035
  shadow.radius = 2
  Object.assign(shadow.camera, {
    left: -HALF_VIEW, right: HALF_VIEW, bottom: -HALF_VIEW, top: HALF_VIEW, near: 0.5, far: 124
  })
  shadow.camera.updateProjectionMatrix()
  scene.add(key, key.target, sunDisc)
  const texel = 2 * HALF_VIEW / mapSize
  const colorScratch = scene.background.clone()
  const palette = [
    [scene.background, '#171a32', '#b6727d', '#9bc9eb'],
    [scene.fog.color, '#171a32', '#b7808c', '#a8cbdf'],
    [fill.color, '#b1d4ff', '#ffc2ab', '#d6eaff'],
    [fill.groundColor, '#57406b', '#9a6175', '#83778b'],
    [key.color, '#ecbfff', '#ffb16b', '#fff1d6'],
    [sunDisc.material.color, '#ffbc76', '#ffd099', '#fff4d3']
  ].map(([color, ...hex]) => [color, ...hex.map(value => colorScratch.clone().set(value))])
  let observedAt, solar, offset, ax, az, rx, rz, tilt
  function refresh(now) {
    observedAt = now
    solar = localSun(new Date(now))
    const glow = smooth(-13, 0, solar.elevation)
    const day = smooth(-1, 20, solar.elevation)
    const direct = smooth(-6, 4, solar.elevation)
    for (const [color, night, dusk, noon] of palette) color.copy(night).lerp(dusk, glow).lerp(noon, day)
    scene.fog.density = mix(.014, .0075, day)
    fill.intensity = mix(1.63, 2.02, day)
    key.intensity = mix(mix(2.25, 1.28, glow), 2.82, day)
    shadow.intensity = mix(.90, .67, glow) + .20 * day
    sunDisc.visible = solar.elevation > 0
    sunDisc.material.opacity = smooth(0, 2, solar.elevation)
    // Lift very low-angle light slightly so long shadows remain usable in
    // the compact moving shadow map; preserve the sunrise/sunset azimuth.
    const horizontal = Math.hypot(solar.x, solar.z) || 1
    const lightAngle = Math.max(Math.PI / 15, solar.elevation * Math.PI / 180)
    const span = 43 * Math.cos(lightAngle)
    offset = [mix(MOON[0], span * solar.x / horizontal, direct),
      mix(MOON[1], 43 * Math.sin(lightAngle), direct),
      mix(MOON[2], span * solar.z / horizontal, direct)]
    const ground = Math.hypot(offset[0], offset[2]) || 1
    ax = offset[0] / ground
    az = offset[2] / ground
    rx = -az
    rz = ax
    tilt = offset[1] / Math.hypot(...offset)
  }
  function track(x, z, camera) {
    const now = clock()
    if (observedAt === undefined || now < observedAt || now - observedAt >= 15000) refresh(now)
    const across = Math.round((x * rx + z * rz) / texel) * texel
    const along = Math.round((x * ax + z * az) * tilt / texel) * texel / tilt
    const cx = across * rx + along * ax
    const cz = across * rz + along * az
    key.target.position.set(cx, 0, cz)
    key.position.set(cx + offset[0], offset[1], cz + offset[2])
    if (sunDisc.visible && camera) {
      sunDisc.position.set(camera.x + solar.x * 115, camera.y + solar.y * 115, camera.z + solar.z * 115)
    }
  }
  track(0, 0)
  return {track, dispose: () => shadow.dispose()}
}
