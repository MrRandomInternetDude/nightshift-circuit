import {advanceClassicIsland,classicIslandSurface} from './davis-classic-r3.mjs'

// A low, drivable crest in the existing downtown straight. Slow traffic rolls
// over it. Either direction can take off; geometry and physics share the profile.
export const CREST=Object.freeze({x:0,z:49,halfRun:4.8,flatHalfWidth:3.7,halfWidth:5.3,rise:.92})
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function crestHeight(x,z) {
 const {x:cx,z:cz,halfRun,flatHalfWidth,halfWidth,rise}=CREST
 return rise*clamp(1-Math.abs(z-cz)/halfRun,0,1)*
  clamp((halfWidth-Math.abs(x-cx))/(halfWidth-flatHalfWidth),0,1)
}
export function pavementHeight(x,z) {
 return (classicIslandSurface(x,z)?.height??0)+crestHeight(x,z)
}
function coast(car,input,dt,solids,bounds) {
 // In flight the tires supply neither drive nor lateral grip. Keep planar
 // velocity and yaw momentum, but still respect the existing city boundaries.
 const clear=(x,z)=>!solids.some(o=>Math.abs(o.x-x)<o.halfX+.85&&Math.abs(o.z-z)<o.halfZ+.85)
 const x=clamp(car.x+car.vx*dt,bounds[0],bounds[2])
 const z=clamp(car.z+car.vz*dt,bounds[1],bounds[3])
 if(clear(x,car.z))car.x=x;else car.vx*=-.24
 if(clear(car.x,z))car.z=z;else car.vz*=-.24
 car.heading+=(car.yawRate??0)*dt
 car.yawRate=(car.yawRate??0)*Math.exp(-dt*3.2)
 car.slip=0
}
export function advanceRoadFlight(car,previousX,previousZ,dt) {
 dt=clamp(dt,0,.04)
 const surface=pavementHeight(car.x,car.z)
 const state=car.flight??=( {y:pavementHeight(previousX,previousZ),vy:0,air:false,compression:0,pitch:0} )
 const dz=car.z-previousZ,dx=car.x-previousX
 state.compression*=Math.exp(-dt*9)
 if(state.air) {
  const gravity=19
  state.y+=state.vy*dt-.5*gravity*dt*dt
  state.vy-=gravity*dt
  if(state.y<=surface&&state.vy<0) {
   state.y=surface
   state.compression=clamp(-state.vy*.025,0,.17)
   state.vy=0;state.air=false
  }
 } else {
  const crestZ=CREST.z
  const crosses=(previousZ<crestZ&&car.z>=crestZ)||(previousZ>crestZ&&car.z<=crestZ)
  const at= crosses?(crestZ-previousZ)/dz:0
  const crossingX=previousX+dx*at
  const approach=Math.abs(dz)/(dt||1)
  if(crosses&&approach>=14&&Math.abs(crossingX-CREST.x)<=CREST.flatHalfWidth&&Math.abs(dx)<Math.abs(dz)*.48) {
   const time=dt*(1-at),speed=clamp(approach*CREST.rise/CREST.halfRun,2.65,6.6)
   state.air=true
   state.vy=speed-19*time
   state.y=CREST.rise+speed*time-.5*19*time*time
  } else state.y=surface
 }
 const direction=Math.sign(-(car.vz||0)*Math.cos(car.heading)+car.vx*Math.sin(car.heading))||1
 const slope=(pavementHeight(car.x+Math.sin(car.heading)*.8,car.z-Math.cos(car.heading)*.8)
  -pavementHeight(car.x-Math.sin(car.heading)*.8,car.z+Math.cos(car.heading)*.8))/1.6
 const target=state.air?clamp(.037*state.vy*direction,-.19,.19):clamp(slope,-.23,.23)-state.compression*.44
 state.pitch+=(target-state.pitch)*(1-Math.exp(-dt*(state.air?8:13)))
 car.roadHeight=surface
 return state
}
export function advanceManualFlight(stepDriving,car,input,dt,solids) {
 dt=clamp(dt,0,.04)
 const x=car.x,z=car.z
 advanceClassicIsland(car.flight?.air?coast:stepDriving,car,input,dt,solids)
 return advanceRoadFlight(car,x,z,dt)
}
