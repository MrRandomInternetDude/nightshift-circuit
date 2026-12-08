import {GEO_ROADS, driveSurface} from './tampa-geo-v2.mjs'
const snap=1.35, hash=(x,z)=>Math.floor(x/snap)+':'+Math.floor(z/snap)
const ground = (p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const hd=(dx,dz)=>Math.atan2(dx,-dz)
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
const point=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+(b.h-a.h)*t})
let graph
function init(){
  const nodes=[], all=[], cells=new Map()
  function node(x,z,h){
    const k=hash(x,z),p={x,z,h,id:nodes.length,edges:[]}
    nodes.push(p)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(p)
    return p
  }
  const join=(a,b,c)=>{a.edges.push([b.id,c]);b.edges.push([a.id,c])}
  for(const [kind,,ps] of GEO_ROADS){
    let a
    for(const [x,z,h] of ps){
      const b=node(x,z,h)
      if(a){
        const len=ground(a,b)
        if(len>.03){join(a,b,len*(kind===4?.88:1));all.push({a,b,len,kind})}
        else join(a,b,.03)
      }
      a=b
    }
  }
  for(const a of nodes)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    for(const b of cells.get(hash(a.x+x*snap,a.z+z*snap))??[]){
      if(b.id<=a.id||Math.abs(a.h-b.h)>.68)continue
      const dist=ground(a,b)
      if(dist<=snap&&driveSurface((a.x+b.x)/2,(a.z+b.z)/2,(a.h+b.h)/2))join(a,b,Math.max(.04,dist)+.12)
    }
  }
  return graph={nodes,all}
}
function endpoint(p,edges,solids){
  const opts=[]
  for(const s of edges){
    const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z
    const t=Math.max(0,Math.min(1,((p.x-s.a.x)*dx+(p.z-s.a.z)*dz)/(s.len*s.len)))
    const at=point(s.a,s.b,t),dist=ground(at,p)
    if(Math.abs(p.h-at.h)>1.45||dist>34)continue
    opts.push({s,t,at,dist,rank:dist+2*Math.abs(p.h-at.h)})
  }
  opts.sort((a,b)=>a.rank-b.rank)
  return opts.slice(0,24).filter(o=>{
    if(o.dist<.35)return true
    for(let u=1;u<Math.ceil(o.dist);u++){
      const v=point(p,o.at,u/Math.ceil(o.dist))
      if(!driveSurface(v.x,v.z,v.h)||solids.some(o=>Math.abs(o.x-v.x)<o.halfX+.85&&Math.abs(o.z-v.z)<o.halfZ+.85))return false
    }
    return true
  }).slice(0,8)
}
class Heap {
  a=[]
  push(p){
    const a=this.a;let i=a.length;a.push(p)
    while(i>0){const j=(i-1)>>1;if(a[j][0]<=p[0])break;a[i]=a[j];i=j}
    a[i]=p
  }
  pop(){
    const a=this.a,first=a[0],last=a.pop()
    if(!a.length)return first
    let i=0
    while(2*i+1<a.length){
      let j=2*i+1
      if(j+1<a.length&&a[j+1][0]<a[j][0])j++
      if(a[j][0]>=last[0])break
      a[i]=a[j];i=j
    }
    a[i]=last
    return first
  }
}
export function routeToStop(car,stop,solids=[]){
  const from={x:car.x,z:car.z,h:car.roadHeight??0},to={x:stop.x,z:stop.z,h:stop.height??0}
  if(![from.x,from.z,from.h,to.x,to.z,to.h].every(Number.isFinite))return null
  if(ground(from,to)<.8&&Math.abs(from.h-to.h)<.5)return [from,to]
  const {nodes,all}=graph??init(),start=endpoint(from,all,solids),finish=endpoint(to,all,solids)
  if(!start.length||!finish.length)return null
  const done=new Map(),cost=new Float64Array(nodes.length).fill(Infinity)
  const prev=new Int32Array(nodes.length).fill(-1),entries=new Map(),queue=new Heap()
  const heuristic=n=>ground(n,to)*.87
  for(const q of finish)for(const n of [q.s.a,q.s.b]){
    const c=q.dist*2+ground(n,q.at)
    if(!done.has(n.id)||c<done.get(n.id).c)done.set(n.id,{q,c})
  }
  for(const p of start)for(const n of [p.s.a,p.s.b]){
    const c=p.dist*2+ground(n,p.at)
    if(c>=cost[n.id])continue
    cost[n.id]=c; entries.set(n.id,p.at)
    queue.push([c+heuristic(n),c,n.id])
  }
  let best=Infinity,end
  while(queue.a.length){
    const [score,c,id]=queue.pop()
    if(score>=best)break
    if(c!==cost[id])continue
    const t=done.get(id)
    if(t&&c+t.c<best){best=c+t.c;end=id}
    for(const [next,d] of nodes[id].edges){
      if(c+d>=cost[next])continue
      cost[next]=c+d;prev[next]=id;queue.push([c+d+heuristic(nodes[next]),c+d,next])
    }
  }
  if(end===undefined)return null
  const path=[to,done.get(end).q.at];let id=end
  for(;prev[id]!==-1;id=prev[id])path.push(nodes[id])
  path.push(nodes[id],entries.get(id),from)
  const out=[]
  for(const p of path.reverse())if(p&&(!out.length||ground(out.at(-1),p)>.06||Math.abs(out.at(-1).h-p.h)>.07))out.push({x:p.x,z:p.z,h:p.h})
  if(out.length===1||ground(out.at(-1),to)>.01)out.push(to)
  return out
}
export function createAutoRace(car,path){
  const ds=[0]
  for(let i=1;i<path.length;i++)ds.push(ds[i-1]+ground(path[i-1],path[i]))
  const total=ds.at(-1), duration=Math.max(1.2,Math.min(24,total/37+2))
  function at(d){
    let i=1
    while(i<ds.length-1&&ds[i]<d)i++
    const den=ds[i]-ds[i-1]
    return point(path[i-1],path[i],den?(d-ds[i-1])/den:0)
  }
  let elapsed=0,dist=0,yaw=car.heading||0
  return {total,duration,advance(dt){
    elapsed=Math.min(duration,elapsed+Math.max(0,dt))
    const progress=elapsed/duration
    // Ease toward a fast cruise, then brake into the destination.
    const fraction=progress-Math.sin(progress*2*Math.PI)*.115
    const nextDistance=Math.min(total,Math.max(0,total*fraction))
    const v=at(nextDistance),before=at(Math.max(0,nextDistance-3.3)),ahead=at(Math.min(total,nextDistance+5))
    const angle=hd(ahead.x-before.x,ahead.z-before.z), speed=dt>0?(nextDistance-dist)/dt:0
    const lateral=turn(yaw,angle)
    const curve=turn(hd(v.x-before.x,v.z-before.z),hd(ahead.x-v.x,ahead.z-v.z))
    const slip=progress>.06&&progress<.98 ? Math.min(6,(Math.abs(curve)+Math.abs(lateral))*3.2) : 0
    yaw+=lateral*(1-Math.exp(-dt*(slip>1.5?8:16)))
    if(dt>0){car.vx=(v.x-car.x)/dt;car.vz=(v.z-car.z)/dt}
    car.grade=Math.atan2(v.h-(car.roadHeight??0),Math.max(.01,nextDistance-dist))
    car.x=v.x;car.z=v.z;car.roadHeight=v.h;car.heading=yaw
    car.slip=slip;dist=nextDistance
    if(progress===1){car.vx=0;car.vz=0;car.slip=0;car.grade=0}
    return {done:progress===1,slip,speed}
  }}
}
