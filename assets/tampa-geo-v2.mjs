import {GEO_BOUNDS,GEO_LAND,GEO_LAND_TRIANGLES,GEO_ROADS} from './tampa-geodata-v2.mjs'
export {GEO_BOUNDS,GEO_LAND,GEO_LAND_TRIANGLES,GEO_ROADS}
export const ROAD_WIDTH=[3.4,5.0,4.5,4.6,7.0]
const CELL=16, cells=new Map(), segments=[]
const key=(x,z)=>x+','+z
for(const [kind,name,points] of GEO_ROADS) for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz
  if(len2<.01)continue
  const s={a,b,dx,dz,len2,kind,name,half:ROAD_WIDTH[kind]/2}
  segments.push(s)
  const pad=s.half+1.8
  for(let x=Math.floor((Math.min(a[0],b[0])-pad)/CELL);x<=Math.floor((Math.max(a[0],b[0])+pad)/CELL);x++){
    for(let z=Math.floor((Math.min(a[1],b[1])-pad)/CELL);z<=Math.floor((Math.max(a[1],b[1])+pad)/CELL);z++){
      const k=key(x,z)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(s)
    }
  }
}
function ringContains(x,z,ring){
  let yes=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes
  }
  return yes
}
const areas=GEO_LAND.map(r=>({r,b:[Math.min(...r[0].map(p=>p[0])),Math.min(...r[0].map(p=>p[1])),Math.max(...r[0].map(p=>p[0])),Math.max(...r[0].map(p=>p[1]))]}))
export const isLand=(x,z)=>areas.some(({r,b})=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&ringContains(x,z,r[0])&&!r.slice(1).some(h=>ringContains(x,z,h)))
function projection(s,x,z){
  const t=Math.max(0,Math.min(1,((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)/s.len2))
  const px=s.a[0]+t*s.dx,pz=s.a[1]+t*s.dz
  return {dist:Math.hypot(px-x,pz-z),x:px,z:pz,height:s.a[2]+t*(s.b[2]-s.a[2]),kind:s.kind,name:s.name,heading:Math.atan2(s.dz>0?-s.dx:s.dx,s.dz>0?s.dz:-s.dz)}
}
export function nearestGeoRoad(x,z,accept=()=>true){
  let best=null
  for(const s of segments){
    if(!accept(s))continue
    const p=projection(s,x,z)
    if(!best||p.dist<best.dist)best=p
  }
  return best
}
export function driveSurface(x,z,lastHeight=0){
  const [l,n,r,s]=GEO_BOUNDS
  if(x<l+.8||x>r-.8||z<n+.8||z>s-.8)return null
  let best=null,score=Infinity
  for(const seg of cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]){
    const p=projection(seg,x,z)
    if(p.dist>seg.half+.6||Math.abs(p.height-lastHeight)>1.95)continue
    const rank=p.dist+Math.abs(lastHeight-p.height)*1.1
    if(rank<score){score=rank;best=p}
  }
  if(best&&(best.height>.15||lastHeight<1.25)) return best
  // An elevated car cannot jump to the roadway below at a crossing.
  if(lastHeight>1.25) return null
  if(isLand(x,z)&&isLand(x+.47,z)&&isLand(x-.47,z)&&isLand(x,z+.47)&&isLand(x,z-.47))return {height:0,kind:0,name:''}
  return null
}
export function advanceGeoDriving(physics,car,input,dt,solids){
  const x=car.x,z=car.z,prev=car.roadHeight??0
  if(!driveSurface(x,z,prev))return
  physics(car,input,dt,solids,GEO_BOUNDS)
  const next=driveSurface(car.x,car.z,prev)
  if(!next){car.x=x;car.z=z;car.vx*=-.22;car.vz*=-.22;return}
  const run=Math.hypot(car.x-x,car.z-z)
  if(run>.001){
    car.grade=Math.atan2(next.height-prev,run)
    const speed=Math.hypot(car.vx,car.vz)
    if(speed>.3){
      const factor=Math.max(.84,Math.min(1.03,1-2.4*Math.sin(car.grade)*dt))
      car.vx*=factor;car.vz*=factor
    }
  }else car.grade=0
  car.roadHeight=next.height
}
// Stops are placed on known roads; original portfolio milestones keep their text.
const PORTFOLIO_SITES=[
 ['garage',-42,-125],['agent',31,-153],['security',10,-259],
 ['cloud',-139,-169],['systems',-157,-80],['training',18,-63],
 ['github',-33,-218],['mern',80,-255],['lamp',-222,-75],
 ['identity',117,-211],['grafana',-27,-343],['hcm',-193,-228],
 ['recovery',-151,-15],['chester',84,-151],['minted',117,-82],
]
const isStreet=s=>s.kind<2
const pin=(def,x,z,road)=>{
  const p=nearestGeoRoad(x,z,road??isStreet)
  return {...def,x:p.x,z:p.z,height:p.height}
}
export const PORTFOLIO_POSITIONS=new Map(PORTFOLIO_SITES.map(([id,x,z])=>[id,pin({id},x,z)]))
export const DISCOVERY_STOPS=Object.freeze([
 pin({id:'tampa-general',name:'Tampa General Hospital',label:'DAVIS ISLANDS',color:'#7ae6fb',title:'Tampa General Hospital',meta:'Tampa General Circle',summary:'Follow the Davis Islands approach to the north end of the island and discover the main Tampa General campus. The campus silhouette is a game model, not a building or parking guide.',tags:['Waterfront','Tampa General Circle']},-94,56,s=>s.name==='Tampa General Cir'),
 pin({id:'davis-village',name:'Davis Islands Village',label:'ISLAND STREETS',color:'#fac780',title:'Davis Islands Village',meta:'East Davis Boulevard',summary:'Leave the bridge traffic behind and follow the island’s curving neighborhood streets. Look for the palms, low-rise storefronts, and waterfront views.',tags:['Davis Islands','East Davis Boulevard']},-33,217,s=>s.name==='E Davis Blvd'),
 pin({id:'seaplane-lookout',name:'Seaplane Basin Lookout',label:'HARBOR LOOP',color:'#9eeab8',title:'Seaplane Basin Lookout',meta:'Southern Davis Islands',summary:'Follow the island roads south toward the basin and the open water. Take the long curves back toward the city for a different skyline view.',tags:['Waterfront','Davis Islands']},16,481,s=>s.name==='S Davis Blvd'),
])
export function movePortfolioStops(stops){
  return [...stops.map(s=>({...s,...PORTFOLIO_POSITIONS.get(s.id)})),...DISCOVERY_STOPS]
}
export const START=(()=>{const p=nearestGeoRoad(-34,-115,isStreet);return {x:p.x,z:p.z,roadHeight:p.height,heading:p.heading}})()
const coord=p=>p[0]+' '+p[1]
export const LAND_PATH=GEO_LAND.map(group=>group.map(r=>'M '+r.map(coord).join(' L ')+' Z').join(' ')).join(' ')
export const ROAD_PATHS=Array.from({length:5},(_,kind)=>GEO_ROADS.filter(r=>r[0]===kind).map(r=>'M '+r[2].map(coord).join(' L ')).join(' '))
