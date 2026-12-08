import {ROAD_LINES} from './city-v3.mjs'
import {DAVIS_ROADS,BRIDGE_APPROACH,classicIslandSurface,SOUTH_END} from './davis-classic-r3.mjs'

// Search on exactly the classic scene's usable surfaces, not a second road map.
const STEP=3.2
const id=(i,j)=>i+','+j
const routeCaches=new WeakMap()
const islandEdges=[...DAVIS_ROADS.map(([,p])=>p),BRIDGE_APPROACH].flatMap(p=>p.slice(1).map((q,j)=>[p[j],q]))
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
function distToEdge(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
}
function roadDistance(x,z){
 if(z<107)return Math.min(...ROAD_LINES.map(q=>Math.min(Math.abs(x-q),Math.abs(z-q))))
 return Math.min(...islandEdges.map(([a,b])=>distToEdge(x,z,a,b)))
}
function navigation(solids){
 if(routeCaches.has(solids))return routeCaches.get(solids)
 const cells=new Map(),cell=10
 for(const o of solids){
  for(let x=Math.floor((o.x-o.halfX-1)/cell);x<=Math.floor((o.x+o.halfX+1)/cell);x++)
   for(let z=Math.floor((o.z-o.halfZ-1)/cell);z<=Math.floor((o.z+o.halfZ+1)/cell);z++){
    const k=id(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(o)
   }
 }
 const safe=(x,z)=>{
  if(Math.abs(x)>106.8||z< -106.8||z>SOUTH_END-1.2)return null
  const top=classicIslandSurface(x,z)
  if(!top)return null
  for(const o of cells.get(id(Math.floor(x/cell),Math.floor(z/cell)))??[]){
   if(Math.abs(x-o.x)<o.halfX+.86&&Math.abs(z-o.z)<o.halfZ+.86)return null
  }
  return {x,z,h:top.height}
 }
 const link=(a,b)=>{
  const segments=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.68))
  for(let k=1;k<segments;k++){
   const t=k/segments
   if(!safe(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false
  }
  return true
 }
 const nodes=new Map()
 const node=(i,j)=>{
  const k=id(i,j)
  if(nodes.has(k))return nodes.get(k)
  const p=safe(i*STEP,j*STEP),n=p&&{...p,i,j,k,road:Math.min(8,roadDistance(p.x,p.z))}
  nodes.set(k,n);return n
 }
 const nearby=p=>{
  const x=Math.round(p.x/STEP),z=Math.round(p.z/STEP),out=[]
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
   const n=node(x+i,z+j)
   if(n&&link(p,n))out.push(n)
  }
  return out.sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,9)
 }
 const api={safe,link,node,nearby};routeCaches.set(solids,api);return api
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
class Heap{
 a=[]
 push(v){
  const a=this.a;let i=a.length;a.push(v);
  while(i){const p=(i-1)>>1;if(a[p][0]<=v[0])break;a[i]=a[p];i=p}
  a[i]=v
 }
 pop(){
  const a=this.a,head=a[0],last=a.pop()
  if(!a.length)return head
  let i=0
  while(i*2+1<a.length){let p=i*2+1;if(p+1<a.length&&a[p+1][0]<a[p][0])p++;if(a[p][0]>=last[0])break;a[i]=a[p];i=p}
  a[i]=last;return head
 }
}
export function classicRoute(car,stop,solids){
 if(![car.x,car.z,stop.x,stop.z].every(Number.isFinite))return null
 const {safe,link,node,nearby}=navigation(solids)
 const from=safe(car.x,car.z),to=safe(stop.x,stop.z)
 if(!from||!to)return null
 if(distance(from,to)<1.1)return [from,to]
 const starts=nearby(from),ends=nearby(to)
 if(!starts.length||!ends.length)return null
 const finish=new Map(ends.map(n=>[n.k,distance(n,to)]))
 const costs=new Map(),parents=new Map(),heap=new Heap()
 let best=Infinity,end
 for(const n of starts){const c=distance(from,n);costs.set(n.k,c);heap.push([c+distance(n,to),c,n])}
 const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]
 let examined=0
 while(heap.a.length&&examined++<12_000){
  const [score,current,n]=heap.pop()
  if(score>=best)break
  if(current!==costs.get(n.k))continue
  const endCost=finish.get(n.k)
  if(endCost!==undefined&&current+endCost<best){best=current+endCost;end=n}
  for(const [di,dj] of offsets){
   const next=node(n.i+di,n.j+dj)
   if(!next||!link(n,next))continue
   const cost=current+distance(n,next)*(1+.07*(n.road+next.road))
   if(cost>=(costs.get(next.k)??Infinity))continue
   costs.set(next.k,cost);parents.set(next.k,n);heap.push([cost+distance(next,to),cost,next])
  }
 }
 if(!end)return null
 const raw=[to]
 for(let n=end;n;n=parents.get(n.k))raw.push(n)
 raw.push(from);raw.reverse()
 // Drop collinear grid steps, but preserve corners, islands and bridge levels.
 const simplified=raw.filter((p,j)=>{
  if(!j||j===raw.length-1)return true
  const a=raw[j-1],b=raw[j+1],cross=(p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x)
  return Math.abs(cross)>.08||Math.abs(p.h-a.h)>.12||Math.abs(b.h-p.h)>.12||!link(a,b)
 })
 // Round corners only if every new point and connector clears the real boundaries.
 const eased=[simplified[0]]
 for(let j=1;j<simplified.length-1;j++){
  const a=simplified[j-1],p=simplified[j],b=simplified[j+1]
  const first=distance(a,p),after=distance(p,b),cut=Math.min(2.6,.29*first,.29*after)
  if(cut<.56){eased.push(p);continue}
  const m={x:p.x+(a.x-p.x)*cut/first,z:p.z+(a.z-p.z)*cut/first}
  const n={x:p.x+(b.x-p.x)*cut/after,z:p.z+(b.z-p.z)*cut/after}
  const arc=[]
  for(let i=0;i<=6;i++){
   const t=i/6,u=1-t
   const sample=safe(u*u*m.x+2*u*t*p.x+t*t*n.x,u*u*m.z+2*u*t*p.z+t*t*n.z)
   if(sample)arc.push(sample)
  }
  if(arc.length===7&&link(eased.at(-1),arc[0])&&arc.every((x,i)=>!i||link(arc[i-1],x)))eased.push(...arc)
  else eased.push(p)
 }
 eased.push(simplified.at(-1))
 return eased
}
export function makeClassicTour(car,path){
 const marks=[0];for(let j=1;j<path.length;j++)marks.push(marks[j-1]+distance(path[j-1],path[j]))
 const total=marks.at(-1),duration=Math.max(.8,total/16+3)
 const at=d=>{
  let j=1;while(j<marks.length-1&&marks[j]<d)j++
  const a=path[j-1],b=path[j],t=(d-marks[j-1])/(marks[j]-marks[j-1]||1)
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+(b.h-a.h)*t}
 }
 let d=0,speed=0,travelHeading=car.heading||0,yaw=0,counter=0,age=0,slideSide=0
 const smooth=(lo,hi,v)=>{const t=clamp((v-lo)/(hi-lo),0,1);return t*t*(3-2*t)}
 const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
 const angular=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 function shape(pos){
  const pivot=at(pos),back=at(Math.max(0,pos-4.2)),next=at(Math.min(total,pos+7))
  if(distance(back,pivot)<.12||distance(pivot,next)<.12)return 0
  return angular(bearing(back,pivot),bearing(pivot,next))
 }
 return {duration,tick(dt){
  age+=dt
  const left=total-d,upcoming=shape(Math.min(total,d+3.4))
  const cap=39-15*Math.min(1,Math.abs(upcoming)/1.15)
  const desired=Math.min(cap,Math.sqrt(Math.max(0,left)*43)+2.5)
  speed+=clamp(desired-speed,-23*dt,22*dt)
  const advance=Math.min(left,speed*dt),newD=d+advance,p=at(newD)
  const behind=at(Math.max(0,newD-1.2)),ahead=at(Math.min(total,newD+2.05))
  if(distance(behind,ahead)>.1){
   const change=angular(travelHeading,bearing(behind,ahead))
   travelHeading+=change*(1-Math.exp(-dt*15))
  }
  const bend=shape(newD)
  // Visual body yaw remains independent of the unchanged, safe travel path.
  const turn=Math.abs(upcoming)>.20?upcoming:bend
  if(!slideSide)slideSide=Math.abs(turn)>.1?Math.sign(turn):1
  else if(Math.abs(turn)>.20)slideSide=Math.sign(turn)
  const remaining=total-newD
  const launch=smooth(.25,7,speed),settle=smooth(.4,10,remaining)
  const sustained=(.061+.011*Math.sin(age*1.55))*slideSide
  const slipTarget=launch*settle*clamp(sustained+.70*bend+.32*upcoming,-.52,.52)
  yaw+=(slipTarget-yaw)*(1-Math.exp(-dt*(settle>.6?6.5:9)))
  counter+=(clamp(-1.22*yaw,-.46,.46)-counter)*(1-Math.exp(-dt*12))
  // Spin up on launch, then taper the smoke before pulling in.
  car.tourBurnout=settle*Math.max(.76*(1-smooth(.55,1.45,age)),smooth(.06,.27,Math.abs(yaw))*.85)
  if(dt>0){car.vx=(p.x-car.x)/dt;car.vz=(p.z-car.z)/dt}
  car.x=p.x;car.z=p.z;car.roadHeight=p.h;car.heading=travelHeading
  car.tourYaw=yaw;car.tourCountersteer=counter
  car.slip=Math.abs(yaw)*speed*.68;d=newD
  const done=left<=advance+1e-6
  if(done){car.vx=car.vz=0;car.tourYaw=car.tourCountersteer=car.tourBurnout=car.slip=0}
  return done
 }}
}
