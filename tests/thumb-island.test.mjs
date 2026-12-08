import assert from 'node:assert/strict'
import fs from 'node:fs'
import {stepDriving} from '../assets/driving-classic-davis-r2.mjs'
import {DAVIS_STOPS,classicIslandSurface,advanceClassicIsland} from '../assets/davis-classic.mjs'
const code=fs.readFileSync(new URL('../assets/index-classic-davis-r3.js',import.meta.url),'utf8')
const src=code.match(/function S\(e,t\)\{.*?(?=var ae=)/)?.[0]
assert(src,'shared game thumb gesture must remain wired')
const thumb=Function('ie',src+';return S;')({forward:0,back:0,left:0,right:0,brake:false})
assert.deepEqual(thumb(0,0),{forward:1,back:0,left:0,right:0,brake:false})
assert.equal(thumb(68,0).brake,true)
assert.equal(thumb(-68,0).left,1)
const c1={x:0,z:60,heading:0,vx:0,vz:0,slip:0,points:0}
const c2={...c1};let drift=false
for(let i=0;i<98;i++){
  const controls=thumb(i<65?0:72,0)
  stepDriving(c1,controls,1/60,[])
  advanceClassicIsland(stepDriving,c2,controls,1/60,[])
  assert.equal(c1.x,c2.x)
  assert.equal(c1.z,c2.z)
  assert.equal(c1.slip,c2.slip)
  drift||=c2.slip>1.55
}
assert(drift&&c2.points>0,'thumb still initiates and scores a downtown drift')
const car={x:-32,z:98,heading:Math.PI,vx:0,vz:17,slip:0,points:0}
let onBridge=false
for(let i=0;i<105;i++){
 advanceClassicIsland(stepDriving,car,thumb(0,0),1/60,[])
 onBridge||=car.roadHeight>.85
}
assert(onBridge&&car.z>134,'can drive into Davis Islands and up/down the bridge')
assert.equal(classicIslandSurface(-94,182),null)
assert(DAVIS_STOPS.every(s=>classicIslandSurface(s.x,s.z)))
assert(code.includes('onPointerMove:le')&&code.includes('onLostPointerCapture:ce'))
console.log('Verified thumb mapping, exact classic downtown handling, three island stops, and bridge crossing.')
