import {DAVIS_LAND,DAVIS_TRIANGLES,DAVIS_ROADS} from './davis-islands-data.mjs'
export {DAVIS_TRIANGLES,DAVIS_ROADS}
export const SOUTH_END=270
export const BRIDGE_APPROACH=[[-32,102,0],[-32,110,.15],[-32,114,.8],[-31,118,1.2],[-30,124,1.2],[-29,128,.6],[-27,133,0],[-27,138,0],[-28,145,0],[-30,152,0]]
export const DAVIS_STOPS=[
 {id:'tampa-general',x:-20,z:132,name:'Tampa General Hospital',label:'DAVIS ISLANDS',color:'#7ae6fb',title:'Tampa General Hospital',meta:'Tampa General Circle',summary:'Cross to the north tip of Davis Islands and discover the waterfront campus. This is a game landmark, not a medical or parking guide.',tags:['Davis Islands','Waterfront']},
 {id:'davis-village',x:12,z:170,name:'Davis Islands Village',label:'ISLAND STREETS',color:'#fac780',title:'Davis Islands Village',meta:'East Davis Boulevard',summary:'Follow the palms and low-rise blocks south from Tampa General. The classic driving lanes leave room to swing the rear around.',tags:['Island roads','Free drift']},
 {id:'seaplane-lookout',x:31,z:241,name:'Seaplane Basin Lookout',label:'HARBOR LOOP',color:'#9eeab8',title:'Seaplane Basin Lookout',meta:'South Davis Islands',summary:'Take the long curve toward the basin and loop north for a different look at Tampa’s skyline.',tags:['Seaplane Basin','Waterfront']},
 {id:'peter-knight',x:51,z:232,name:'Peter O. Knight Airport',label:'ISLAND AIRFIELD',color:'#f7bd72',title:'Peter O. Knight Airport',meta:'South Davis Islands',summary:'A small airfield at the south end of Davis Islands. This arcade model shows a runway, apron and hangars; it is not aviation or navigation information.',tags:['Davis Islands','Airfield']},

]
const smooth=(x)=>x*x*(3-2*x)
function land(x,z){
 let on=false
 for(let i=0,j=DAVIS_LAND.length-1;i<DAVIS_LAND.length;j=i++){
   const a=DAVIS_LAND[i],b=DAVIS_LAND[j]
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])on=!on
 }
 return on
}
export function bridgeAtClassic(x,z){
 for(let i=1;i<BRIDGE_APPROACH.length;i++){
   const a=BRIDGE_APPROACH[i-1],b=BRIDGE_APPROACH[i]
   if(z<a[1]||z>b[1])continue
   const t=(z-a[1])/(b[1]-a[1]),cx=a[0]+(b[0]-a[0])*t
   if(Math.abs(x-cx)>5.1)return null
   return {height:a[2]+(b[2]-a[2])*smooth(t)}
 }
 return null
}
export function classicIslandSurface(x,z){
 if(z<=107)return {height:0}
 if(Math.abs(x)>108||z>SOUTH_END)return null
 return bridgeAtClassic(x,z)??(land(x,z)&&land(x-.55,z)&&land(x+.55,z)&&land(x,z-.55)&&land(x,z+.55)?{height:0}:null)
}
export const isDavisLand=land
export function advanceClassicIsland(physics,car,input,dt,solids){
 const ox=car.x,oz=car.z
 physics(car,input,dt,solids,[-108,-108,108,SOUTH_END])
 const p=classicIslandSurface(car.x,car.z)
 if(!p){car.x=ox;car.z=oz;car.vx*=-.24;car.vz*=-.24;return}
 car.roadHeight=p.height
}
export const ISLAND_LAND_PATH='M '+DAVIS_LAND.map(p=>p.join(' ')).join(' L ')+' Z'
export const ISLAND_ROAD_PATH=DAVIS_ROADS.map(([,p])=>'M '+p.map(q=>q.join(' ')).join(' L ')).join(' ')
export const ISLAND_BRIDGE_PATH='M '+BRIDGE_APPROACH.map(([x,z])=>x+' '+z).join(' L ')
