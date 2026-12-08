// One active finger; pointer capture is an optimization, not a prerequisite.
export function thumbControls(dx, dy) {
  if(!Number.isFinite(dx)||!Number.isFinite(dy)) return {forward:0,back:0,left:0,right:0,brake:false}
  const amount=Math.max(0,Math.min(1,(Math.abs(dx)-8)/34))
  return {forward:Number(dy<30),back:Math.max(0,Math.min(1,(dy-30)/26)),
    left:dx<0?amount:0,right:dx>0?amount:0,brake:Math.abs(dx)>=48&&dy<30}
}
export function bindThumbTrack(view, win, doc, hooks) {
  let active=null
  const removers=[]
  const on=(target,type,cb,options)=>{target.addEventListener(type,cb,options);removers.push(()=>target.removeEventListener(type,cb,options))}
  const stop=()=>{
    if(!active)return
    const ending=active;active=null
    if(ending.kind==='pointer')try{
      if(view.hasPointerCapture?.(ending.id))view.releasePointerCapture(ending.id)
    }catch{}
    hooks.stop()
  }
  function start(kind,id,x,y,event){
    if(active||!Number.isFinite(x)||!Number.isFinite(y)||hooks.allowed()===false)return
    active={kind,id,x,y}
    if(event.cancelable)event.preventDefault()
    if(kind==='pointer')try{view.setPointerCapture?.(id)}catch{}
    hooks.start(x,y)
    hooks.move(0,0)
  }
  function update(x,y,event){
    if(event.cancelable)event.preventDefault()
    hooks.move(x-active.x,y-active.y)
  }
  const listen={passive:false}
  const capture={passive:false,capture:true}
  on(view,'pointerdown',e=>{
    if(e.pointerType!=='touch'&&e.pointerType!=='pen'){if(e.button===0)hooks.focus?.();return}
    start('pointer',e.pointerId,e.clientX,e.clientY,e)
  },listen)
  on(win,'pointermove',e=>{if(active?.kind==='pointer'&&active.id===e.pointerId)update(e.clientX,e.clientY,e)},capture)
  const pointerEnd=e=>{if(active?.kind==='pointer'&&active.id===e.pointerId)stop()}
  on(win,'pointerup',pointerEnd,true)
  on(win,'pointercancel',pointerEnd,true)
  on(view,'lostpointercapture',pointerEnd)
  const touch=(list,id)=>Array.from(list??[]).find(t=>id===undefined||t.identifier===id)
  on(view,'touchstart',e=>{
    if(active?.kind==='pointer'){if(e.cancelable)e.preventDefault();return}
    const t=touch(e.changedTouches)
    if(t)start('touch',t.identifier,t.clientX,t.clientY,e)
  },listen)
  on(win,'touchmove',e=>{
    if(active?.kind!=='touch')return
    const t=touch(e.changedTouches,active.id)
    if(t)update(t.clientX,t.clientY,e)
  },capture)
  const touchEnd=e=>{if(active?.kind==='touch'&&touch(e.changedTouches,active.id))stop()}
  on(win,'touchend',touchEnd,true)
  on(win,'touchcancel',touchEnd,true)
  on(win,'blur',stop)
  on(win,'pagehide',stop)
  on(doc,'visibilitychange',()=>{if(doc.hidden)stop()})
  return {stop,destroy(){stop();for(const remove of removers)remove()}}
}
