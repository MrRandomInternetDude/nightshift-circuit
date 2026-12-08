// A compressed, north-up take on the downtown Tampa riverfront. World X is
// east, world Z is south. Shared by the scene, collisions and SVG minimap.
const RIVER = [
  [-112, -51, 7.0], [-88, -52, 7.4], [-64, -51, 7.0], [-44, -47, 7.5],
  [-24, -44, 8.1], [0, -45, 8.3], [24, -49, 7.5], [48, -52, 7.3],
  [70, -50, 8.2], [89, -46, 8.1], [112, -44, 8.0],
]
export const TAMPA_BRIDGES = Object.freeze([
  {z: -32, name: 'Cass Street Bridge', accent: '#69e4db'},
  {z: 0, name: 'Kennedy Boulevard Bridge', accent: '#f2b77a'},
  {z: 32, name: 'Brorein Street Bridge', accent: '#b999ff'},
])
export const BRIDGE_HALF = 5.6
export const TAMPA_LANDMARKS = Object.freeze([
  {id:'plant', x:-80, z:16, label:'Plant Hall'},
  {id:'park', x:-16, z:16, label:'Curtis Hixon Park'},
  {id:'tower', x:16, z:-16, label:'Downtown Tampa'},
  {id:'ybor', x:80, z:-48, label:'Ybor City'},
  {id:'arena', x:48, z:48, label:'Water Street'},
])
export function riverBanks(z) {
  const i = RIVER.findIndex(p => z <= p[0])
  const a = RIVER[Math.max(0, i - 1)] ?? RIVER.at(-1)
  const b = i < 0 ? RIVER.at(-1) : RIVER[i]
  const blend = a === b ? 0 : (z - a[0]) / (b[0] - a[0])
  const x = a[1] + (b[1] - a[1]) * blend
  const half = a[2] + (b[2] - a[2]) * blend
  return [x - half, x + half]
}
export const bridgeAt = z => TAMPA_BRIDGES.find(b => Math.abs(z-b.z) <= BRIDGE_HALF)
export function reservedLot(x,z) {
  return x === -48 || TAMPA_LANDMARKS.some(d => d.x===x && d.z===z)
}
const riverEdges = RIVER.map(([z])=>{const pair=riverBanks(z);return {z,left:pair[0],right:pair[1]}})
const pathLine = (side, offset = 0) => riverEdges.map(p=>[p[side]+offset,p.z].join(' ')).join(' L ')
export const RIVER_PATH = 'M '+pathLine('left')+' L '+[...riverEdges].reverse().map(p=>p.right+' '+p.z).join(' L ')+' Z'
export const RIVERWALK_PATH = 'M '+pathLine('right', 1.6)
export function riverStrip(from, to, border) {
  const cuts=[from,...RIVER.map(p=>p[0]).filter(z=>z>from&&z<to),to]
  return cuts.map(z => {
    const [left,right]=riverBanks(z)
    return [z,...border(left,right)]
  })
}
export function waterfrontObstacles() {
  const blocked=[]
  // Continuous slabs between the three bridge approaches. Segments overlap
  // slightly so the car cannot slip through a collision seam.
  for (let z=-108; z<108; ) {
    const open=bridgeAt(z+0.002)
    if(open){z=open.z+BRIDGE_HALF;continue}
    const next=TAMPA_BRIDGES.find(b=>b.z-BRIDGE_HALF>z+0.002)
    const end=Math.min(z+2,108,next?next.z-BRIDGE_HALF:108)
    const [l0,r0]=riverBanks(z),[l1,r1]=riverBanks(end)
    const l=Math.min(l0,l1),r=Math.max(r0,r1)
    blocked.push({x:(l+r)/2,z:(z+end)/2,halfX:(r-l)/2,halfZ:(end-z)/2})
    z=end
  }
  return blocked
}
export function tampaRoadPath(road,limit) {
  const [l,r]=riverBanks(road)
  return 'M '+road+' '+(-limit)+' V '+limit+(bridgeAt(road)
    ? ' M '+(-limit)+' '+road+' H '+limit
    : ' M '+(-limit)+' '+road+' H '+l+' M '+r+' '+road+' H '+limit)
}
