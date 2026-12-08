import assert from 'node:assert/strict'
import fs from 'node:fs'
import {stepDriving as firstTune} from '../assets/driving-v1.mjs'
import {stepDriving as tuned} from '../assets/driving-v2.mjs'
const legacy = fs.readFileSync(new URL('../assets/index-BBEy0Sio.js',import.meta.url),'utf8').match(/function re\(e,t,n,r=\[\]\)\{[^\n]+?(?=function x\(e,t,n=5\.4\))/)[0]
const old = Function('return ('+legacy+')')()
const car=(over={})=>({x:0,z:0,heading:0,vx:0,vz:-16,slip:0,points:0,...over})
const input=(over={})=>({left:0,right:0,forward:1,back:0,brake:false,...over})
function run(step,c,controls,seconds,hz=60) {
  for(let i=0;i<Math.round(seconds*hz);i++) step(c,controls,1/hz)
  return c
}
const brake = input({left:.77,brake:true})
const baseline = run(old,car(),brake,0.65)
const drift = run(tuned,car(),brake,0.65)
assert(drift.slip > 1.55 && drift.points > 0)
assert(drift.slip < baseline.slip && Math.abs(drift.heading)<Math.abs(baseline.heading))
const before = drift.slip
const caught = run(tuned,{...drift},input({forward:.5,right:.28}),.25)
const side = c=>Math.abs(c.vx*Math.cos(c.heading)+c.vz*Math.sin(c.heading))
assert(side(caught) < before * .65 && Math.hypot(caught.vx,caught.vz)>5)
const highSpeed = run(tuned,car({vz:-29}),input({left:.5}),.3)
const legacyHigh = run(old,car({vz:-29}),input({left:.5}),.3)
assert(Math.abs(highSpeed.heading) < Math.abs(legacyHigh.heading))
for (const step of [old,tuned]) {
  const straight = run(step,car({vz:0}),input(),2)
  assert.equal(straight.x,0)
  assert(straight.vz < -20 && straight.points===0)
}
const reverse = run(tuned, car({vz:0}), input({forward:0,back:1}),1)
assert(reverse.z>0 && reverse.vz<=10)
const boundary=car({z:-75.99,vz:-20})
tuned(boundary,input(),1/60)
assert.equal(boundary.z,-76); assert(boundary.vz>0)
const bump=car()
tuned(bump,input(),1/60,[{x:0,z:-2,halfX:1,halfZ:1}])
assert.equal(bump.z,0); assert(bump.vz>0)
const rate30=run(tuned,car(),brake,0.65,30)
const rate120=run(tuned,car(),brake,0.65,120)
assert(Math.hypot(rate30.x-rate120.x,rate30.z-rate120.z)<.7)
console.log(JSON.stringify({legacySlip:baseline.slip,newSlip:before,afterCatch:side(caught),driftPoints:drift.points,legacyYaw:legacyHigh.heading,newYaw:highSpeed.heading}))

const previousPowerSlide = run(firstTune,car(),brake,0.65)
const speed = c=>Math.hypot(c.vx,c.vz)
assert(speed(drift) > speed(previousPowerSlide) + 1)
assert(speed(drift) < 16, 'Drift still costs speed')
const coastingSlide = run(tuned, car(), input({forward:0, left:.77, brake:true}), 0.65)
assert(speed(coastingSlide) < speed(drift) - 3, 'Lifting off still slows the car')
console.log(JSON.stringify({driftV1:speed(previousPowerSlide),driftV2:speed(drift),coasting:speed(coastingSlide)}))
