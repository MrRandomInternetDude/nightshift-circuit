import assert from 'node:assert/strict'
import fs from 'node:fs'
import {CITY_LIMIT,CITY_GROUND,MAP_EDGE,ROAD_LINES,LOT_CENTERS,NEW_STOPS} from '../assets/city-v3.mjs'
import {TAMPA_BRIDGES,TAMPA_LANDMARKS,RIVER_PATH,bridgeAt,reservedLot,riverBanks,tampaRoadPath,waterfrontObstacles} from '../assets/tampa-layout-v1.mjs'
import {buildTampa} from '../assets/tampa-scene-v1.mjs'
import {DAVIS_STOPS,classicIslandSurface} from '../assets/davis-classic-r3.mjs'
import {buildDavisClassic} from '../assets/davis-classic-scene-r3.mjs'
import {classicRoute,makeClassicTour} from '../assets/classic-auto-route-r5.mjs'
import {stepDriving} from '../assets/driving-classic-davis-r2.mjs'
const scene = fs.readFileSync(new URL('../assets/scene-classic-davis-r5.js',import.meta.url),'utf8')
const app = fs.readFileSync(new URL('../assets/index-classic-davis-r5.js',import.meta.url),'utf8')
const html = fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')
const stopCode = app.match(/,y=(\[\{id:`garage`.*?\.\.\.NEW_STOPS\.filter\(stop=>stop\.id===`recovery`\)\]),b=/)?.[1]
assert(stopCode)
const stops = Function('NEW_STOPS','return '+stopCode)(NEW_STOPS)
const cityCode = scene.match(/function wl\(t\)\{[^\n]+(?=function Tl)/)?.[0]
assert(cityCode, 'Use the actual scene layout for obstacle tests')
const city = {children:[]}
const signs = []
const draw = Function('CITY_LIMIT','CITY_GROUND','ROAD_LINES','ROAD_SPACING','LOT_CENTERS','e','Cl','batchCityBoxes','bridgeAt','reservedLot','riverBanks','waterfrontObstacles','buildTampa','tampaRibbon','buildDavisClassic','classicDavisMesh','davisScenerySigns',
  'const yl=x=>x,bl=yl,$=()=>({rotation:{}}),vi=class {rotation={};position={set(){}}},Ki=class{},oi=class{}; const Sl='+
  scene.match(/function Sl\(e\)\{.*?(?=function Cl)/)[0]+';return '+cityCode.replace('function wl(t){','function (t){'))
city.add=()=>{}
const obstacles = draw(CITY_LIMIT,CITY_GROUND,ROAD_LINES,32,LOT_CENTERS,stops,(_t,name)=>signs.push(name),()=>{},bridgeAt,reservedLot,riverBanks,waterfrontObstacles,args=>buildTampa({...args,sign:()=>{}}),()=>{},()=>[],()=>{},()=>{})(city)
assert.equal(stops.length,8)
assert.equal(new Set(stops.map(s=>s.id)).size,8)
assert.equal(signs.length,8)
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
    assert(!blocked(road,i),'Clear north/south roads')
    const [l,r]=riverBanks(road)
    if(bridgeAt(road)||i<l-2||i>r+2) assert(!blocked(i,road),'Clear cross streets outside the bridge cut')
  }
}
const c={x:96,z:4,heading:0,vx:0,vz:-22,slip:0,points:0}
const input={forward:1,back:0,left:0,right:0,brake:false}
let visited=false
for(let i=0;i<245;i++){
  stepDriving(c,input,1/60,obstacles)
  visited ||= Math.hypot(96-c.x,-64-c.z)<5.4
}
assert(visited && c.z < -76,'Drive along the open east road past the old boundary')
c.x=CITY_LIMIT-.01;c.z=0;c.heading=Math.PI/2;c.vx=20;c.vz=0
stepDriving(c,input,1/60,obstacles)
assert.equal(c.x,CITY_LIMIT)
assert(c.vx<0)
assert(app.includes('ROAD_LINES.map') && app.includes('MAP_EDGE*2') && app.includes('scene-classic-davis-r5.js'))
assert(html.includes('index-classic-davis-r5.js') && html.includes('mobile-drive-v2.css'))
assert.equal(TAMPA_BRIDGES.length,3)
assert.equal(TAMPA_LANDMARKS.length,5)
assert(RIVER_PATH.startsWith('M ') && RIVER_PATH.endsWith(' Z'))
for(const {z} of TAMPA_BRIDGES) {
  for(let x=-65;x<=-32;x++) assert(!blocked(x,z),'Bridge deck is drivable')
  assert(tampaRoadPath(z,CITY_LIMIT).endsWith('H '+CITY_LIMIT))
}
for(const z of ROAD_LINES.filter(z=>!bridgeAt(z))){
  const [l,r]=riverBanks(z)
  assert(blocked((l+r)/2,z),'No crossing through the water')
  assert(tampaRoadPath(z,CITY_LIMIT).split(' M ').length===3)
}
const westbound=z=>({x:-31,z,heading:-Math.PI/2,vx:-18,vz:0,slip:0,points:0})
for(const z of [0,64]){
  const car=westbound(z)
  for(let i=0;i<160;i++) stepDriving(car,input,1/60,obstacles)
  if(z===0) assert(car.x<-64,'Drive across Kennedy Boulevard Bridge')
  else assert(car.x>riverBanks(z)[1],'Seawall blocks a drive into the river')
}
console.log(`Verified ${stops.length} signs, ${obstacles.length} obstacles, Tampa landmarks and bridge crossings, outer-stop driving and boundary.`)





const visuals=[]
const islandSolids=buildDavisClassic({
  scene:city,box:(_s,...args)=>visuals.push(args),lit:x=>x,glow:x=>x,mesh:()=>{}
})
assert(DAVIS_STOPS.some(s=>s.id==='peter-knight'))
assert(visuals.some(([,x,,z,w,,d])=>x===65&&z===246&&w===7.3&&d===23),'airport runway')
assert(visuals.some(a=>a[0]==='#eee0be')&&islandSolids.length>=20,'residential detail')
const allSolids=obstacles.concat(islandSolids)
let driftFrames=0;
for(const stop of stops){
  const car={x:0,z:61,heading:0,roadHeight:0,vx:0,vz:0,slip:0};
  const route=classicRoute(car,stop,allSolids)
  assert(route,stop.id)
  const tour=makeClassicTour(car,route)
  let arrived=false
  for(let i=0;i<1340;i++){
    arrived=tour.tick(1/60);
    assert(classicIslandSurface(car.x,car.z),stop.id+' stayed aboard the road or island')
    if(car.slip>1.55)driftFrames++
    if(arrived)break
  }
  assert(arrived&&Math.hypot(stop.x-car.x,stop.z-car.z)<.1,stop.id+' arrived');
  assert.equal(Math.hypot(car.vx,car.vz),0)
}
assert(driftFrames>30)
assert.deepEqual(stops.map(s=>s.id),['garage','agent','security','cloud','systems','training','github','recovery'])
assert(!app.includes('...DAVIS_STOPS')&&scene.includes('davisScenerySigns(t)'))
assert(app.includes('onSelect:tourStop')&&app.includes('scrollIntoView')&&app.includes('Take wheel'))
assert(app.includes('t.current?.cancelTour();x(true)')&&app.includes('bindThumbTrack(viewport'))
assert(scene.includes('if(tour&&Object.values(c).some(Boolean))cancelTour()'))
console.log('Verified auto tours to eight résumé-only stops, the airport remains scenery, and manual takeover is wired.')
const lifecycle=scene.match(/function cancelTour\(\)\{.*?\}\nfunction driveTo\(.*?\n/s)?.[0]
assert(lifecycle,'tour state must be testable')
const control=Function('classicRoute','makeClassicTour',`
 let tour=null,_={vx:38,vz:0},l=[],j=()=>{};
 ${lifecycle}
 return {driveTo,cancelTour,state:()=>({tour,speed:Math.hypot(_.vx,_.vz)})};
`)(()=>[{x:0,z:0,h:0},{x:2,z:2,h:0}],()=>({tick:()=>true}))
let arrival=0,cancelled=0
assert(control.driveTo({},()=>arrival++,()=>cancelled++))
control.cancelTour()
assert.equal(control.state().tour,null)
assert.equal(control.state().speed,24)
assert.equal(cancelled,1)
assert.equal(arrival,0,'manual takeover never opens the stale stop card')
