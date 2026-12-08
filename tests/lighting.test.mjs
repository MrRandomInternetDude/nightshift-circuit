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
const scene=fs.readFileSync(new URL('../assets/scene-platform-v6.js',import.meta.url),'utf8')
assert(scene.includes('batch.castShadow = items[0].castShadow'))
assert(scene.includes('batch.receiveShadow = items[0].receiveShadow'))
assert(scene.includes('mesh.castShadow=true'))
assert(scene.indexOf('lighting.track(_.x,_.z)') < scene.lastIndexOf('o.render(s,d)'))

