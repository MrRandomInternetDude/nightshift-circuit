import {BRIDGE_APPROACH,DAVIS_ROADS,DAVIS_TRIANGLES,isDavisLand} from './davis-classic.mjs'
function tri(out,a,b,c){
 const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])
 out.push(...a,...(up>0?b:c),...(up>0?c:b))
}
function strips(out,ps,width,y){
 for(let i=1;i<ps.length;i++){
   const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   if(len<.05)continue
   const p=(v,s)=>[v[0]-s*width*dz/len,(v[2]??0)+y,v[1]+s*width*dx/len]
   const al=p(a,1),ar=p(a,-1),bl=p(b,1),br=p(b,-1)
   tri(out,al,bl,ar);tri(out,ar,bl,br)
 }
}
export function buildDavisClassic({scene,box,lit,glow,mesh}){
 const b=(...a)=>box(scene,...a), land=lit('#344452'), ocean=lit('#11546c'), road=lit('#242d42'), pad=lit('#3d7059'), brick=lit('#a76550'), glass=lit('#346b88'), light=lit('#c5c3b0'), amber=glow('#ffc084'), cyan=glow('#5fe5df'), solids=[]
 b(ocean,0,-.17,189,224,.13,164)
 const surface=[]
 for(const t of DAVIS_TRIANGLES)tri(surface,[t[0],0,t[1]],[t[2],0,t[3]],[t[4],0,t[5]])
 mesh(surface,land)
 const roads=[],bridge=[],mid=[],edge=[]
 for(const [,pts] of DAVIS_ROADS)strips(roads,pts,4.65,.034)
 strips(bridge,BRIDGE_APPROACH,5.5,.059);strips(mid,BRIDGE_APPROACH,.07,.072)
 for(const s of [-1,1])strips(edge,BRIDGE_APPROACH.map(([x,z,y])=>[x+s*5.25,z,y]),.091,.35)
 mesh(roads,road);mesh(bridge,road);mesh(mid,amber);mesh(edge,cyan)
 for(const [x,z,y] of BRIDGE_APPROACH.slice(2,-1))for(const s of [-1,1]){
   b(light,x+5.25*s,y+.24,z,.19,.45,.25)
   b(cyan,x+5.25*s,y+.5,z,.23,.1,.26)
 }
 const building=(x,z,w,d,h,m)=>{
   if(![[-1,-1],[-1,1],[1,-1],[1,1]].every(([a,c])=>isDavisLand(x+w*a/2,z+d*c/2)))return
   b(m,x,h/2,z,w,h,d);solids.push({x,z,halfX:w/2,halfZ:d/2})
   b(glass,x,h*.58,z+d/2+.025,w*.72,.34,.14)
   b(cyan,x,h+.045,z+d/2,w,.08,.09)
 }
 building(-15,125,11,5,5.6,light)
 building(-12,118,7,4,3.8,light)
 for(const [x,z] of [[21,170],[30,175],[11,182],[21,187],[-6,163],[-9,171],[37,212],[47,216],[44,240],[41,248],[-16,195],[-18,205],[14,228]])building(x,z,4.1,3.8,2.3+(Math.abs(x)%5)*.31,brick)
 const palm=(x,z)=>{
   if(!isDavisLand(x,z))return
   b(brick,x,1.15,z,.22,2.3,.24);b(pad,x,2.34,z,1.6,.19,.37);b(pad,x,2.35,z,.4,.19,1.6)
 }
 for(const [x,z] of [[-22,122],[-20,136],[-12,136],[17,166],[28,167],[33,185],[-8,189],[-17,195],[27,219],[28,240],[37,248],[37,252]])palm(x,z)
 return solids
}
