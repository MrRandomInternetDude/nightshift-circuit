import assert from 'node:assert/strict'
import test from 'node:test'
import {bindThumbTrack,thumbControls} from '../assets/thumb-input-r5.mjs'
import {stepDriving} from '../assets/driving-classic-davis-r2.mjs'
import {makeClassicTour} from '../assets/classic-auto-route-r5.mjs'
const ev=(target,type,props)=>{const event=new Event(type,{cancelable:true});Object.assign(event,props);target.dispatchEvent(event);return event}
const finger=(identifier,clientX,clientY)=>({identifier,clientX,clientY})
function setup(){
 const view=new EventTarget(),win=new EventTarget(),doc=new EventTarget()
 let keys=thumbControls(NaN,NaN),began=0,stops=0,driveTaken=false
 const binding=bindThumbTrack(view,win,doc,{allowed:()=>true,start(){began++;driveTaken=true},
  move(dx,dy){keys=thumbControls(dx,dy)},stop(){stops++;keys=thumbControls(NaN,NaN)}})
 return {view,win,doc,binding,get:()=>({keys,began,stops,driveTaken})}
}
test('touch pointer still drives and takes over when setPointerCapture throws',()=>{
 const {view,win,doc,binding,get}=setup()
 view.setPointerCapture=()=>{throw new Error('unsupported pointer capture')}
 assert(ev(view,'pointerdown',{pointerType:'touch',pointerId:3,button:-1,clientX:60,clientY:55}).defaultPrevented)
 assert(get().driveTaken&&get().keys.forward===1)
 const car={x:0,z:0,heading:0,vx:0,vz:0,slip:0,points:0}
 for(let i=0;i<58;i++)stepDriving(car,get().keys,1/60)
 assert(ev(win,'pointermove',{pointerId:3,clientX:135,clientY:56}).defaultPrevented)
 let slipped=false;for(let i=0;i<60;i++){stepDriving(car,get().keys,1/60);slipped||=car.slip>1.55}
 assert(slipped&&car.points>0)
 ev(win,'pointercancel',{pointerId:3})
 assert.equal(get().keys.forward,0)
 assert.equal(get().stops,1)
 ev(view,'pointerdown',{pointerType:'pen',pointerId:7,clientX:50,clientY:50})
 doc.hidden=true;ev(doc,'visibilitychange',{})
 assert.equal(get().stops,2)
 binding.destroy()
})
test('Safari-style touch-only input, reverse, extra fingers and deduplicated starts',()=>{
 const {view,win,binding,get}=setup()
 ev(view,'touchstart',{changedTouches:[finger(4,100,100)]})
 ev(view,'pointerdown',{pointerType:'touch',pointerId:8,clientX:100,clientY:100})
 assert.equal(get().began,1)
 ev(win,'touchmove',{changedTouches:[finger(9,180,100)]})
 assert.equal(get().keys.right,0)
 ev(win,'touchmove',{changedTouches:[finger(4,106,165)]})
 assert.equal(get().keys.back,1)
 ev(win,'touchend',{changedTouches:[finger(9,180,100)]})
 assert.equal(get().keys.back,1)
 ev(win,'touchend',{changedTouches:[finger(4,106,165)]})
 assert.equal(get().keys.back,0)
 ev(view,'pointerdown',{pointerType:'touch',pointerId:3,clientX:60,clientY:55})
 ev(view,'touchstart',{changedTouches:[finger(10,60,55)]})
 assert.equal(get().began,2)
 binding.stop();assert.equal(get().keys.forward,0);binding.destroy()
 ev(view,'touchstart',{changedTouches:[finger(10,60,55)]})
 assert.equal(get().began,2)
})
test('automatic drift yaws and visibly countersteers through a corner, then stops cleanly',()=>{
 const car={x:0,z:0,h:0,heading:0,roadHeight:0,vx:0,vz:0}
 const run=makeClassicTour(car,[{x:0,z:0,h:0},{x:0,z:-36,h:0},{x:2,z:-40,h:0},{x:7,z:-42,h:0},{x:40,z:-42,h:0}])
 let counterFrames=0,drift=0,done=false,maxYaw=0
 for(let i=0;i<1200;i++){
  done=run.tick(1/60);
  if(Math.abs(car.tourYaw)>.13&&car.tourCountersteer*car.tourYaw<0)counterFrames++
  drift=Math.max(drift,car.slip);maxYaw=Math.max(maxYaw,Math.abs(car.tourYaw))
  if(done)break
 }
 assert(done&&counterFrames>10&&drift>1.55&&maxYaw>.25&&maxYaw<=.49)
 assert(Math.hypot(car.x-40,car.z+42)<.02)
 assert.equal(car.slip,0);assert.equal(car.tourCountersteer,0);assert.equal(Math.hypot(car.vx,car.vz),0)
})
