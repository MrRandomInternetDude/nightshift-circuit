import assert from 'node:assert/strict'
import fs from 'node:fs'
import {CITY_LIMIT,CITY_GROUND,MAP_EDGE,ROAD_LINES,LOT_CENTERS,NEW_STOPS} from '../assets/city-v3.mjs'
import {stepDriving} from '../assets/driving-v4.mjs'
const scene = fs.readFileSync(new URL('../assets/scene-platform-v6.js',import.meta.url),'utf8')
const app = fs.readFileSync(new URL('../assets/index-platform-v6.js',import.meta.url),'utf8')
const html = fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')
const stopCode = app.match(/,y=(\[\{id:`garage`.*?\.\.\.NEW_STOPS\]),b=/)?.[1]
assert(stopCode)
const stops = Function('NEW_STOPS','return '+stopCode)(NEW_STOPS)
const cityCode = scene.match(/function wl\(t\)\{[^\n]+(?=function Tl)/)?.[0]
assert(cityCode, 'Use the actual scene layout for obstacle tests')
const city = {children:[]}
const signs = []
const draw = Function('CITY_LIMIT','CITY_GROUND','ROAD_LINES','ROAD_SPACING','LOT_CENTERS','e','Cl','batchCityBoxes',
  'const yl=x=>x,bl=yl,$=()=>{},vi=class {rotation={};position={set(){}}},Ki=class{},oi=class{}; const Sl='+
  scene.match(/function Sl\(e\)\{.*?(?=function Cl)/)[0]+';return '+cityCode.replace('function wl(t){','function (t){'))
city.add=()=>{}
const obstacles = draw(CITY_LIMIT,CITY_GROUND,ROAD_LINES,32,LOT_CENTERS,stops,(_t,name)=>signs.push(name),()=>{})(city)
assert.equal(stops.length,15)
assert.equal(new Set(stops.map(s=>s.id)).size,15)
assert.equal(signs.length,15)
assert.equal(ROAD_LINES.length,7)
assert.equal(LOT_CENTERS.length,6)
assert(CITY_LIMIT**2/76**2 > 2)
const blocked=(x,z)=>obstacles.some(o=>Math.abs(o.x-x)<o.halfX+.85&&Math.abs(o.z-z)<o.halfZ+.85)
for(const s of stops) {
  assert(Math.max(Math.abs(s.x),Math.abs(s.z)) < MAP_EDGE-7)
  assert(ROAD_LINES.includes(s.x)||ROAD_LINES.includes(s.z),s.id)
  assert(!blocked(s.x,s.z),s.id)
  assert(stops.every(t=>t===s||Math.hypot(t.x-s.x,t.z-s.z)>13),s.id)
}
for(const road of ROAD_LINES) {
  for(let i=-CITY_LIMIT+1;i<CITY_LIMIT;i++){
    assert(!blocked(road,i) && !blocked(i,road),'Both axes have connected, clear roads')
  }
}
const c={x:96,z:4,heading:0,vx:0,vz:-22,slip:0,points:0}
const input={forward:1,back:0,left:0,right:0,brake:false}
let visited=false
for(let i=0;i<245;i++){
  stepDriving(c,input,1/60,obstacles)
  visited ||= Math.hypot(96-c.x,-64-c.z)<5.4
}
assert(visited && c.z < -76,'Drive to Chester via the new east road past the old boundary')
c.x=CITY_LIMIT-.01;c.z=0;c.heading=Math.PI/2;c.vx=20;c.vz=0
stepDriving(c,input,1/60,obstacles)
assert.equal(c.x,CITY_LIMIT)
assert(c.vx<0)
assert(app.includes('ROAD_LINES.map') && app.includes('MAP_EDGE*2') && app.includes('scene-platform-v6.js'))
assert(html.includes('index-platform-v6.js') && html.includes('mobile-drive-v2.css'))
console.log(`Verified ${stops.length} signs, ${obstacles.length} obstacles, 7×7 clear roads, outer-stop driving and boundary.`)



