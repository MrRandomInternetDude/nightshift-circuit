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
 return simplified
}
export function makeClassicTour(car,path){
 const markers=[0];for(let j=1;j<path.length;j++)markers.push(markers[j-1]+distance(path[j-1],path[j]))
 const total=markers.at(-1),duration=Math.min(21,Math.max(.8,1.65+total/34))
 const at=d=>{
  let j=1;while(j<markers.length-1&&markers[j]<d)j++
  const a=path[j-1],b=path[j],t=(d-markers[j-1])/(markers[j]-markers[j-1]||1)
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+(b.h-a.h)*t}
 }
 let elapsed=0,heading=car.heading
 const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
 const angular=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 return {duration,tick(dt){
  elapsed=Math.min(duration,elapsed+Math.max(0,dt))
  const t=elapsed/duration,fraction=t-Math.sin(t*Math.PI*2)*.116
  const d=clamp(fraction*total,0,total),p=at(d),back=at(Math.max(0,d-3)),front=at(Math.min(total,d+4))
  const direct=angle(back,front),diff=angular(heading,direct)
  const turn=angular(angle(back,p),angle(p,front))
  heading+=diff*(1-Math.exp(-dt*10))
  if(dt>0){car.vx=(p.x-car.x)/dt;car.vz=(p.z-car.z)/dt}
  car.x=p.x;car.z=p.z;car.roadHeight=p.h;car.heading=heading
  car.slip=t>.08&&t<.98?Math.min(5.5,Math.abs(turn)*3+Math.abs(diff)*1.4):0
  if(t===1){car.vx=0;car.vz=0}
  return t===1
 }}
}
