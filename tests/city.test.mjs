import assert from 'node:assert/strict'
import fs from 'node:fs'
import {NEW_STOPS} from '../assets/city-v3.mjs'
import {stepDriving} from '../assets/driving-v4.mjs'
import {GEO_ROADS,GEO_LAND,START,GEO_BOUNDS,DISCOVERY_STOPS,LAND_PATH,ROAD_PATHS,isLand,driveSurface,advanceGeoDriving,movePortfolioStops} from '../assets/tampa-geo-v2.mjs'
import {buildGeographicTampa} from '../assets/tampa-geo-scene-v2.mjs'
const scene=fs.readFileSync(new URL('../assets/scene-platform-v6.js',import.meta.url),'utf8')
const app=fs.readFileSync(new URL('../assets/index-platform-v6.js',import.meta.url),'utf8')
const stopCode=app.match(/,y=movePortfolioStops\((\[\{id:`garage`.*?\.\.\.NEW_STOPS\])\),b=/)?.[1]
assert(stopCode,'Portfolio should retain original stop contents')
const stops=movePortfolioStops(Function('NEW_STOPS','return '+stopCode)(NEW_STOPS))
assert.equal(stops.length,18)
assert.equal(new Set(stops.map(s=>s.id)).size,18)
assert(GEO_ROADS.length>1000)
assert(GEO_LAND.length>=3&&LAND_PATH.startsWith('M ')&&ROAD_PATHS.every(s=>s.startsWith('M ')))
assert(GEO_ROADS.some(([k,n])=>k===4&&n==='Selmon Expy E'))
assert(GEO_ROADS.some(([k,n])=>k===2&&n==='Davis Is-TG Hospital Ramp'))
for(const s of [START,...stops])assert(driveSurface(s.x,s.z,s.height??s.roadHeight??0),s.name??'spawn')
assert(DISCOVERY_STOPS[0].z<DISCOVERY_STOPS[1].z&&DISCOVERY_STOPS[1].z<DISCOVERY_STOPS[2].z)
assert(isLand(-88,39),'Hospital is on the island')
assert(!isLand(-175,326)&&!driveSurface(-175,326),'Open water remains undrivable')
const verifyTrack=([kind,name,pts],minRise=0)=>{
  let prev=pts[0][2],low=prev,high=prev
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.35))
    for(let j=1;j<=n;j++){
      const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n
      const surface=driveSurface(x,z,prev)
      assert(surface,name+' must remain continuous')
      assert(Math.abs(surface.height-prev)<1.95)
      prev=surface.height;low=Math.min(low,prev);high=Math.max(high,prev)
    }
  }
  assert(high-low>=minRise,name+' must change elevation')
}
for(const name of ['Plant-Davis Island Ramp','Davis Is Bridge-Off Ramp','Davis Is-Davis Blvd Ramp','Brorein-Selmon E Ramp']){
  const road=GEO_ROADS.find(r=>r[1]===name);assert(road,name)
  verifyTrack(road,name==='Davis Is Bridge-Off Ramp'?0:1)
}
let stacked=false
for(const [kind,,points] of GEO_ROADS){if(kind!==4)continue
  for(const [x,z] of points){
    if(driveSurface(x,z,7.45)?.height>7&&driveSurface(x,z,0)?.height<1){stacked=true;break}
  }
  if(stacked)break
}
assert(stacked,'Selmon overpass and the lower roadway must retain separate levels')
assert.equal(driveSurface(GEO_BOUNDS[0],GEO_BOUNDS[1]),null)
const canDrive={...START,vx:0,vz:0,slip:0,points:0}
const input={forward:1,back:0,left:0,right:0,brake:false}
for(let i=0;i<24;i++) advanceGeoDriving(stepDriving,canDrive,input,1/60,[])
assert(Math.hypot(canDrive.x-START.x,canDrive.z-START.z)>.5)
const rendered=[],signs=[],geometry=[]
const solids=buildGeographicTampa({scene:{},mesh:(positions,m)=>geometry.push({positions,m}),box:(_s,m,x,y,z,w,h,d)=>rendered.push({m,x,y,z,w,h,d}),lit:x=>x,glow:x=>x,sign:(_s,n)=>signs.push(n),stops})
assert.equal(signs.length,18)
assert(signs.includes('TAMPA GENERAL HOSPITAL'))
assert(rendered.some(x=>x.x===-88&&x.z===39&&x.h===6.5),'Campus silhouette is present')
assert(geometry.every(x=>x.positions.length%9===0&&x.positions.every(Number.isFinite)))
assert(solids.length>55)
assert(scene.includes('advanceGeoDriving(r,_,c,i,l)')&&app.includes('ROAD_PATHS.map'))
console.log('Verified city geometry, 18 markers, Davis Islands approach, separate Selmon levels, water bounds and playable spawn.')
