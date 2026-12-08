import assert from 'node:assert/strict'
import {stepDriving} from '../assets/driving-classic-davis-r7.mjs'
import {stepDriving as stock} from '../assets/driving-classic-davis-r2.mjs'
import {thumbControls} from '../assets/thumb-input-r5.mjs'
import {CREST,crestHeight,advanceManualFlight,advanceRoadFlight} from '../assets/portfolio-air-r7.mjs'
import {classicRoute,makeClassicTour} from '../assets/classic-auto-route-r7.mjs'
import {makeClassicTour as previousTour} from '../assets/classic-auto-route-r6.mjs'

const at=(z=61,x=0)=>({x,z,heading:0,vx:0,vz:0,slip:0,points:0})
const no=thumbControls(NaN,NaN),power=thumbControls(0,0)
assert.equal(crestHeight(0,CREST.z),CREST.rise)
assert.equal(crestHeight(5.4,CREST.z),0)
for(const dt of [1/30,1/60,1/120]){
 // Full-thumb acceleration from the game's actual spawn.
 const jumping=at();let peak=0,air=0,landed=false,saw=false
 for(let i=0;i<Math.ceil(2.2/dt);i++){
  const car=jumping,was=car.flight?.air,vx=car.vx,vz=car.vz,points=car.points
  const f=advanceManualFlight(stepDriving,car,was?thumbControls(68,0):power,dt,[])
  if(was&&f.air){assert.equal(car.vx,vx);assert.equal(car.vz,vz);assert.equal(car.slip,0);assert.equal(car.points,points)}
  if(f.air){saw=true;air+=dt;peak=Math.max(peak,f.y)}
  else if(saw){landed=true;assert(f.compression>0);break}
 }
 assert(saw&&landed)
 assert(peak>CREST.rise+.24)
 assert(air>.28&&air<.95)
 const slow=at(52);slow.vz=-3
 for(let i=0;i<Math.ceil(2.3/dt);i++){
  const f=advanceManualFlight((c,_i,d)=>{c.z+=c.vz*d},slow,no,dt,[])
  assert(!f.air)
 }
 const outside=at(60,6);outside.vz=-22
 for(let i=0;i<Math.ceil(1.1/dt);i++)assert(!advanceManualFlight((c,_i,d)=>{c.z+=c.vz*d},outside,no,dt,[]).air)
 const c=at(),ref=at(),path=classicRoute(c,{x:0,z:32},[]),a=makeClassicTour(c,path),b=previousTour(ref,path)
 let tourAir=false,done=false
 for(let i=0;i<Math.ceil(8/dt);i++){
  const x=c.x,z=c.z
  done=a.tick(dt);assert.equal(done,b.tick(dt))
  for(const k of ['x','z','vx','vz','heading'])assert.equal(c[k],ref[k],k)
  tourAir=advanceRoadFlight(c,x,z,dt).air||tourAir
  if(done)break
 }
 assert(done&&tourAir&&!c.flight.air)
 const straight=[{x:0,z:0,h:0},{x:0,z:-90,h:0}],c2=at(0),straightTour=makeClassicTour(c2,straight)
 for(let i=0;i<Math.ceil(2.25/dt);i++){
  const done=straightTour.tick(dt)
  if(!done&&i*dt>.75&&c2.z>-72)assert(Math.abs(c2.tourYaw)<.085)
 }
 const corner=[{x:0,z:0,h:0},{x:0,z:-38,h:0},{x:2,z:-43,h:0},{x:8,z:-48,h:0},{x:38,z:-48,h:0}],c3=at(0),bend=makeClassicTour(c3,corner);let angle=0
 for(let i=0;i<Math.ceil(8/dt);i++){if(bend.tick(dt))break;angle=Math.max(angle,Math.abs(c3.tourYaw))}
 assert(angle>.31)
 const fast=at(0),old=at(0);fast.vz=old.vz=-25
 const steer=thumbControls(40,0)
 for(let i=0;i<Math.round(.4/dt);i++){stepDriving(fast,steer,dt,[]);stock(old,steer,dt,[])}
 assert(Math.abs(fast.heading)<Math.abs(old.heading)*.89)
 const drifting=at(0)
 for(let i=0;i<Math.round(2.25/dt);i++)stepDriving(drifting,i*dt<1?power:thumbControls(70,0),dt,[])
 assert(drifting.points>100)
}
