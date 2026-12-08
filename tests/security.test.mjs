import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8')
const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1]
assert(policy)
const directives=Object.fromEntries(policy.split(/;\s*/).map(x=>{const [key,...values]=x.split(/ +/);return [key,values.join(' ')]}))
for(const key of ['default-src','connect-src','object-src','base-uri','form-action']) assert.equal(directives[key],"'none'")
assert.equal(directives['script-src'],"'self'")
assert(!/<(?:form|iframe|object|embed)\b/i.test(html))
assert(!/<script\b[^>]*>\s*[^<\s]/i.test(html))
assert(html.includes('<meta name="referrer" content="no-referrer">'))
const assets=[...html.matchAll(/<script[^>]+src="([^"]+)"[^>]*>|<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g)]
assert.equal(assets.length,4)
for(const [tag,script,css] of assets){
  const name=script||css
  assert(/^\.\/assets\/[a-zA-Z0-9_.-]+$/.test(name))
  const body=fs.readFileSync(new URL('../'+name,import.meta.url))
  const hash=createHash('sha384').update(body).digest('base64')
  assert(tag.includes('crossorigin="anonymous"') && tag.includes('integrity="sha384-'+hash+'"'))
}

assert(html.includes('index-classic-davis-r3.js') && html.includes('portfolio-classic-davis-r3.css'))
assert(html.includes('circuit-loading'))
const freshEntry=fs.readFileSync(new URL('../assets/index-classic-davis-r3.js',import.meta.url),'utf8')
const freshScene=fs.readFileSync(new URL('../assets/scene-classic-davis-r3.js',import.meta.url),'utf8')
assert(freshEntry.includes('./scene-classic-davis-r3.js')&&freshScene.includes('./index-classic-davis-r3.js'))
assert(freshEntry.includes('./driving-classic-davis-r2.mjs'))
assert(!freshEntry.includes('./scene-platform-v6.js')&&!freshScene.includes('./index-platform-v6.js'))
