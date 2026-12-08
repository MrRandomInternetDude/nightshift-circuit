import assert from 'node:assert/strict'
import fs from 'node:fs'
import {mountNightShadows} from '../assets/lighting-v5.mjs'
const vec=()=>({set(...values){this.values=values}})
for(const [mobile,limit,expected] of [[false,4096,1024],[true,4096,768],[true,512,512]]) {
  let disposed=false
  const renderer={shadowMap:{enabled:false},capabilities:{maxTextureSize:limit}}
  const scene={children:[],add(...parts){this.children.push(...parts)}}
  const light={position:vec(),target:{position:vec()},shadow:{
    camera:{updateProjectionMatrix(){this.updated=true}},mapSize:vec(),dispose(){disposed=true}
  }}
  const rig=mountNightShadows(renderer,scene,light,mobile)
  assert(renderer.shadowMap.enabled && light.castShadow)
  assert.deepEqual(scene.children,[light,light.target])
  assert.deepEqual(light.shadow.mapSize.values,[expected,expected])
  assert(light.shadow.camera.updated && light.shadow.camera.near>0)
  for(const [x,z] of [[0,0],[22,85],[-96,-96],[108,108]]) {
    rig.track(x,z)
    const key=light.position.values, target=light.target.position.values
    assert(Math.hypot(x-target[0],z-target[2])<.2)
    key.forEach((value,i)=>assert(Math.abs(value-target[i]-[-24,28,-18][i])<1e-10))
  }
  rig.dispose()
  assert(disposed)
}
const scene=fs.readFileSync(new URL('../assets/scene-classic-davis-r4.js',import.meta.url),'utf8')
assert(scene.includes('batch.castShadow = items[0].castShadow'))
assert(scene.includes('batch.receiveShadow = items[0].receiveShadow'))
assert(scene.includes('mesh.castShadow=true'))
assert(scene.indexOf('lighting.track(_.x,_.z,d.position)') < scene.lastIndexOf('o.render(s,d)'))


const {localSun, mountLocalLighting} = await import('../assets/lighting-local-v1.mjs')
const date = (month, day, hour, minute = 0) => new Date(2026, month - 1, day, hour, minute)
const morning = localSun(date(3, 20, 8)), midday = localSun(date(3, 20, 12))
const evening = localSun(date(3, 20, 16)), night = localSun(date(3, 20, 0))
assert(morning.x > 0.8 && evening.x < -0.8)
assert(midday.elevation > 55 && midday.elevation > morning.elevation && midday.elevation > evening.elevation)
assert(night.elevation < -20)
assert(localSun(date(6, 21, 12)).elevation > localSun(date(12, 21, 12)).elevation + 40)
assert(Math.abs(Math.hypot(morning.x, morning.y, morning.z) - 1) < 1e-12)
const color=()=>({clone:color,set(hex){this.hex=hex;return this},copy(c){this.hex=c.hex;return this},lerp(c,t){if(t===1)this.hex=c.hex;return this}})
let time=+date(3, 20, 0)
const model={background:color(),fog:{color:color()},add(){}}
const renderer={shadowMap:{},capabilities:{maxTextureSize:4096}}
const fill={color:color(),groundColor:color()}
const key={position:vec(),target:{position:vec()},color:color(),shadow:{camera:{updateProjectionMatrix(){}},mapSize:vec(),dispose(){}}}
const disc={position:vec(),material:{color:color()}}
const rig=mountLocalLighting(renderer,model,key,fill,disc,true,()=>time)
assert.deepEqual(key.shadow.mapSize.values,[768,768])
assert.deepEqual(key.position.values,[-24,28,-18])
assert.equal(disc.visible,false)
assert.equal(model.background.hex,'#171a32')
time=+date(3,20,8)
rig.track(22,85,{x:1,y:2,z:3})
assert(disc.visible && disc.position.values[0] > 1)
assert(key.position.values[0] > key.target.position.values[0])
assert(Math.hypot(key.target.position.values[0]-22,key.target.position.values[2]-85)<.2)
assert.equal(model.background.hex,'#9bc9eb')
time=+date(3,20,16)
rig.track(22,85,{x:1,y:2,z:3})
assert(disc.position.values[0] < 1)
assert(key.position.values[0] < key.target.position.values[0])
time=+date(3,20,0) // clock moves backwards: refresh without reloading the game
rig.track(0,0,{x:1,y:2,z:3})
assert.equal(disc.visible,false)
assert.equal(model.background.hex,'#171a32')
