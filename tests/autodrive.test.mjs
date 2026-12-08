import assert from 'node:assert/strict'
import fs from 'node:fs'
import {DISCOVERY_STOPS,PORTFOLIO_POSITIONS,START,driveSurface} from '../assets/tampa-geo-v2.mjs'
import {routeToStop,createAutoRace} from '../assets/tampa-autodrive-v1.mjs'
const stops=[...PORTFOLIO_POSITIONS.values(),...DISCOVERY_STOPS]
const starts=[START,...DISCOVERY_STOPS.map(s=>({x:s.x,z:s.z,roadHeight:s.height,heading:0}))]
let measuredDrifts=0
for(const from of starts)for(const stop of stops){
  const path=routeToStop(from,stop)
  assert(path,stop.id+' must connect to the route network')
  const car={...from}
  const race=createAutoRace(car,path)
  let finished=false
  for(let f=0;f<1501;f++){
    const step=race.advance(1/60)
    assert(driveSurface(car.x,car.z,car.roadHeight),stop.id+' must stay on a drivable surface')
    if(step.slip>1.55)measuredDrifts++
    if(step.done){finished=true;break}
  }
  assert(finished&&Math.hypot(car.x-stop.x,car.z-stop.z)<.09,stop.id+' must stop at the destination')
  assert.equal(car.vx,0)
  assert.equal(car.vz,0)
}
assert(measuredDrifts>200,'curves register a visible drift')
const app=fs.readFileSync(new URL('../assets/index-platform-v6.js',import.meta.url),'utf8')
const scene=fs.readFileSync(new URL('../assets/scene-platform-v6.js',import.meta.url),'utf8')
assert(app.includes('onSelect:go')&&app.includes('=>go(e.id,t.currentTarget)'), 'map and list both start a race')
assert(app.includes('scrollIntoView')&&app.includes('prefers-reduced-motion')&&app.includes('Read now'))
assert(scene.includes('if(tour&&Object.values(c).some(Boolean))cancelRace()'))
assert(scene.indexOf('if(step.done)') < scene.indexOf('ended.onArrival?.()'))
console.log('Verified 72 automatic races across downtown and Davis Islands, safe surfaces, drift signals and stopping.')
