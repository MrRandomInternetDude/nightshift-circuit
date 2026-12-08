import {BRIDGE_APPROACH,DAVIS_ROADS,DAVIS_TRIANGLES,isDavisLand} from './davis-classic-r3.mjs'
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
 // Residential scale: painted single-story houses and low-rise balconies.
 const plaster=[lit('#eee0be'),lit('#b6c3bb'),lit('#d3a191'),lit('#dbcab3')]
 const roof=[lit('#85584e'),lit('#484658'),lit('#856d5d')]
 const nearRoad=(x,z)=>{
   let best=Infinity;
   for(const [,ps] of DAVIS_ROADS)for(let j=1;j<ps.length;j++){
     const a=ps[j-1],b=ps[j],dx=b[0]-a[0],dz=b[1]-a[1];
     const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
     best=Math.min(best,Math.hypot(x-a[0]-u*dx,z-a[1]-u*dz));
   }
   return best;
 }
 const available=(x,z,w,d)=>isDavisLand(x,z)&&nearRoad(x,z)>Math.hypot(w,d)/2+3.65
   &&!solids.some(o=>Math.abs(o.x-x)<o.halfX+w/2+2&&Math.abs(o.z-z)<o.halfZ+d/2+2);
 let seed=69173;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let made=0;
 for(let i=0;i<130&&made<27;i++){
   const x=-22+60*rnd(),z=147+75*rnd(),w=3.0+rnd()*1.8,d=2.5+rnd()*1.6,h=1.12+rnd()*.6;
   if(!available(x,z,w,d)||Math.hypot(x-12,z-170)<6.3)continue;
   const n=solids.length;building(x,z,w,d,h,plaster[i%plaster.length]);
   if(solids.length===n)continue;
   b(roof[i%roof.length],x,h+.14,z,w+.32,.22,d+.4);
   b(roof[i%roof.length],x,h+.29,z,w*.58,.16,d+.22);
   b(light,x,h*.36,z+d/2+.24,w*.63,.16,.55);
   b(road,x,h*.38,z+d/2+.045,.62,h*.7,.12);made++;
 }
 for(const [x,z] of [[4,163],[20,183],[17,197],[-16,189],[27,205],[22,217]]){
   if(!available(x,z,6.6,4.2))continue;
   const n=solids.length;building(x,z,6.6,4.2,4.3,plaster[1]);if(solids.length===n)continue;
   for(const y of [1.18,2.23,3.28]){
     b(light,x,y,z+2.43,6.4,.13,.8);
     b(glass,x,y+.35,z+2.16,5.5,.32,.16);
   }
 }
 // Peter O. Knight-inspired field: narrow painted runway, apron, and hangars.
 const runway=lit('#2c3444'), stripe=glow('#ecdfb9')
 b(runway,65,.039,246,7.3,.066,23)
 b(road,53,.032,239,11.5,.056,6.8)
 for(let z=236.5;z<257;z+=3.0)b(stripe,65,.083,z,.14,.023,1.4)
 for(const z of [235.8,256.1])for(const x of [62.3,63.2,64.1,65.9,66.8,67.7])b(stripe,x,.08,z,.19,.02,1.0)
 for(const [x,z] of [[50,245],[55,246]])building(x,z,4.0,4.0,2.15,light)
 b(light,56,.37,237,2.45,.26,.34);b(light,56,.37,237,.37,.26,2.1)
 b(amber,56,.55,236.1,.46,.15,.35)
 const palm=(x,z)=>{
   if(!isDavisLand(x,z))return
   b(brick,x,1.15,z,.22,2.3,.24);b(pad,x,2.34,z,1.6,.19,.37);b(pad,x,2.35,z,.4,.19,1.6)
 }
 for(const [x,z] of [[-22,122],[-20,136],[-12,136],[17,166],[28,167],[33,185],[-8,189],[-17,195],[27,219],[28,240],[37,248],[37,252]])palm(x,z)
 return solids
}
