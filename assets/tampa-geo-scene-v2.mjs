import {GEO_BOUNDS,GEO_LAND_TRIANGLES,GEO_ROADS,ROAD_WIDTH,isLand,nearestGeoRoad} from './tampa-geo-v2.mjs'
const DELTA=[.035,.044,.051,.059,.067]
function tri(dst,a,b,c){
  // Keep all road/land tops front-facing: positive world Y normal.
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)dst.push(...a,...c,...b)
  else dst.push(...a,...b,...c)
}
function strip(dst,a,b,left,right,offset,height=0){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
  if(len<.08)return
  const p=(s,w)=>[s[0]-w*dz/len,s[2]+offset+height,s[1]+w*dx/len]
  const l=p(a,left),r=p(a,right),q=p(b,left),s=p(b,right)
  tri(dst,l,q,r);tri(dst,r,q,s)
}
export function buildGeographicTampa({scene,mesh,box,lit,glow,sign,stops}){
  const [west,north,east,south]=GEO_BOUNDS,solids=[]
  const water=lit('#126078'),land=lit('#34434a'),grass=lit('#3f7057')
  const cement=lit('#a19d8e'),glass=lit('#37687b'),pale=lit('#cccdbe'),brick=lit('#a26354'),roof=lit('#575674')
  const rail=glow('#8bb3ba'),amber=glow('#ffd291'),neon=glow('#58dade'),pad=lit('#364e60')
  const b=(m,x,y,z,w,h,d)=>box(scene,m,x,y,z,w,h,d)
  b(water,(west+east)/2,-.22,(north+south)/2,east-west+145,.2,south-north+145)
  const earth=[]
  for(const t of GEO_LAND_TRIANGLES)tri(earth,[t[0],0,t[1]],[t[2],0,t[3]],[t[4],0,t[5]])
  mesh(earth,land)
  const street=Array.from({length:5},()=>[]),markers=[],rails=[],caps=[]
  let pillarBudget=64
  for (const [kind,name,ps] of GEO_ROADS)for(let j=1;j<ps.length;j++){
    const a=ps[j-1],b0=ps[j],h=ROAD_WIDTH[kind]/2,y=DELTA[kind]
    strip(street[kind],a,b0,-h,h,y)
    const delta=Math.hypot(a[0]-b0[0],a[1]-b0[1])
    // Subtle deck seams and center markings aid judging the slope.
    if(kind>0&&delta>1.7)strip(markers,a,b0,-.045,.045,y+.012)
    if(Math.min(a[2],b0[2])>1.1){
      strip(rails,a,b0,h-.13,h+.07,y,.42)
      strip(rails,a,b0,-h-.07,-h+.13,y,.42)
      strip(caps,a,b0,h-.14,h+.07,y,.09)
      strip(caps,a,b0,-h-.07,-h+.14,y,.09)
      if(kind===4&&pillarBudget>0&&j%5===0){
        const x=(a[0]+b0[0])/2,z=(a[1]+b0[1])/2,y=(a[2]+b0[2])/2
        if(isLand(x,z)&&nearestGeoRoad(x,z,s=>s.kind<2).dist>4){
          b(cement,x,y/2,z,.85,y,.85);pillarBudget--
        }
      }
    }
  }
  const roadColors=['#292e39','#343843','#4c4a54','#555160','#464955'].map(lit)
  street.forEach((geometry,i)=>mesh(geometry,roadColors[i]))
  mesh(markers,amber);mesh(rails,rail);mesh(caps,cement)

  const canPlace=(x,z,hw,hd)=>isLand(x-hw,z-hd)&&isLand(x+hw,z-hd)&&isLand(x-hw,z+hd)&&isLand(x+hw,z+hd)
  const solid=(m,x,z,w,h,d)=>{
    if(!canPlace(x,z,w/2,d/2)||nearestGeoRoad(x,z).dist < Math.hypot(w,d)/2+2.6)return false
    b(m,x,h/2,z,w,h,d)
    solids.push({x,z,halfX:w/2,halfZ:d/2})
    return true
  }
  const palm=(x,z)=>{
    if(!isLand(x,z)||nearestGeoRoad(x,z).dist<3.2)return
    b(brick,x,1.15,z,.24,2.3,.24)
    b(grass,x,2.38,z,1.6,.16,.34); b(grass,x,2.38,z,.34,.16,1.6)
    b(grass,x,2.61,z,.63,.33,.63)
  }
  // Locally recognizable silhouettes, not building-footprint or navigation data.
  if(solid(pale,-88,39,15,6.5,9)) {
    b(glass,-88,1.4,43.6,12,.47,.2);b(glass,-88,3.9,43.6,12,.5,.2)
    b(neon,-88,6.63,43.3,13,.16,.36)
  }
  if(solid(cement,-75,43,5,4.5,8))b(neon,-75,4.6,45,.18,.16,3.7)
  if(solid(brick,-27,228,5,2.9,4))b(pale,-27,3.01,228,5.2,.22,4.15)
  if(solid(pad,33,486,7,3,7))b(roof,33,3.08,486,7.4,.22,7.4)
  const zones=[[-102,-120,0,-184,42,8],[1,-94,108,-261,58,13],[-216,-70,-110,-263,39,6],[-84,139,107,451,65,3.8]]
  let seed=65743
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let count=0
  for(const [x0,z0,x1,z1,n,alt] of zones)for(let i=0;i<n*4&&count<130;i++){
    const x=x0+(x1-x0)*rand(),z=z0+(z1-z0)*rand(),w=3.2+rand()*5.6,d=3.3+rand()*5.2,h=2+rand()*alt
    if(solids.some(s=>Math.abs(x-s.x)<w*.5+s.halfX+2&&Math.abs(z-s.z)<d*.5+s.halfZ+2))continue
    if(stops.some(s=>Math.hypot(s.x-x,s.z-z)<7))continue
    if(!solid([glass,pad,pale,brick][i%4],x,z,w,h,d))continue
    if(h>9)b(neon,x,h*.69,z+d/2+.04,w*.65,.17,.13)
    if(h<8&&i%3===0)palm(x+w/2+2,z)
    count++
  }
  for(const [x,z] of [[-98,42],[-80,56],[-25,220],[-34,232],[31,489],[36,492],[15,499],[-102,-120]])palm(x,z)
  // Draw markers after scenery; physics always uses the official road positions.
  for(const stop of stops){
    const height=stop.height??0
    sign(scene,stop.name.toUpperCase(),stop.color,stop.x,height+3.05,stop.z,8.5)
    b(glow(stop.color),stop.x,height+.045,stop.z,.65,.065,.65)
  }
  return solids
}
