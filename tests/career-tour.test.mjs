import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CAREER_STOPS} from '../assets/career-stops-r6.mjs'
import {classicRoute,makeClassicTour} from '../assets/classic-auto-route-r6.mjs'
import {makeClassicTour as original} from '../assets/classic-auto-route-r5.mjs'
import {buildDavisClassic} from '../assets/davis-classic-scene-r3.mjs'

const noop=()=>{}
const solids=buildDavisClassic({scene:{},box:noop,lit:noop,glow:noop,mesh:noop})
const src=readFileSync(new URL('../assets/index-classic-davis-r6.js',import.meta.url),'utf8')
const old=[...src.match(/y=\[\{id:[\s\S]+?\.\.\.NEW_STOPS/)[0].matchAll(/\{id:`([a-z]+)`,name:`[^`]+`,label:`[^`]+`,color:`[^`]+`,x:(-?\d+),z:(-?\d+)/g)].map(([,id,x,z])=>({id,x:+x,z:+z}))
old.push({id:'recovery',x:-32,z:82})
const all=[...old,...CAREER_STOPS]
assert.equal(all.length,18)
assert.equal(new Set(all.map(s=>s.id)).size,18)
assert.equal(new Set(all.map(s=>[s.x,s.z].join())).size,18)
assert(src.includes('...CAREER_STOPS'))
assert(!all.some(s=>['tampa-general','peter-knight','chester','minted'].includes(s.id)))
for(const stop of all) assert(classicRoute({x:0,z:61},stop,solids),stop.id)

for (const points of [
 [[0,0,0],[0,-80,0]],
 [[0,0,0],[0,-40,0],[2,-44,0],[8,-48,0],[45,-48,0],[50,-50,0],[55,-56,0],[55,-101,2]],
]) for (const dt of [1/120,1/60,1/30,1/25]) {
 const path=points.map(([x,z,h])=>({x,z,h}))
 const a={...path[0],heading:0,vx:0,vz:0}
 const b={...a},oldTour=original(a,path),newTour=makeClassicTour(b,path)
 let powered=0,sideways=0,smoking=0,age=0,lastYaw=0,maxLaunch=0,done=false;const signs=new Set()
 for (let i=0;i<2000;i++) {
  const ended=oldTour.tick(dt);done=newTour.tick(dt);age+=dt
  assert.equal(done,ended)
  for(const k of ['x','z','vx','vz','roadHeight','heading']) assert.equal(b[k],a[k],k)
  if(age<.55)maxLaunch=Math.max(maxLaunch,b.tourBurnout)
  assert(Math.abs(b.tourYaw-lastYaw)<.15)
  lastYaw=b.tourYaw
  if(Math.hypot(b.vx,b.vz)>9){powered++;if(Math.abs(b.tourYaw)>.13){sideways++;signs.add(Math.sign(b.tourYaw))}if(b.tourBurnout>.15)smoking++}
  if(done)break
 }
 assert(done)
 assert(maxLaunch>.55)
 assert(sideways/powered>=.76)
 assert(smoking/powered>=.8)
 if(points.length>2)assert.equal(signs.size,2)
 for(const k of ['tourYaw','tourCountersteer','tourBurnout','slip','vx','vz'])assert.equal(b[k],0,k)
}
