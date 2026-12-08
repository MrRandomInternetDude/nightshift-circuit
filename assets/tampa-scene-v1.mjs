import {TAMPA_BRIDGES,TAMPA_LANDMARKS,BRIDGE_HALF,riverBanks,riverStrip,bridgeAt} from './tampa-layout-v1.mjs'

export function buildTampa({scene, box, lit, glow, ribbon, sign}) {
  const water=lit('#126076'), bank=lit('#bdb29b'), trail=lit('#d4b982')
  const road=lit('#303544'), lane=glow('#afb9be'), steel=lit('#657586')
  const grass=lit('#347053'), brick=lit('#aa6257'), sand=lit('#e0ae84')
  const glass=lit('#356d85'), crown=lit('#a1c9d5'), fuchsia=glow('#f69bc4')
  const trim=glow('#81dbdc'), palm=lit('#37875a'), bark=lit('#826653')
  const b=(mat,x,y,z,w,h,d)=>box(scene,mat,x,y,z,w,h,d)
  ribbon(water,.075,riverStrip(-110,110,(l,r)=>[l,r]))
  ribbon(bank,.095,riverStrip(-110,110,(l)=>[l-0.75,l+0.2]))
  ribbon(bank,.095,riverStrip(-110,110,(_l,r)=>[r-0.2,r+0.75]))
  ribbon(trail,.045,riverStrip(-108,108,(_l,r)=>[r+0.75,r+2.5]))

  for(const {z,name,accent} of TAMPA_BRIDGES) {
    const [l,r]=riverBanks(z),cx=(l+r)/2,span=r-l+3
    const bridgeColor=glow(accent)
    b(road,cx,.067,z,span,.135,BRIDGE_HALF*2)
    b(lane,cx,.15,z,span-.7,.025,.13)
    for(const side of [-1,1]){
      const edge=z+side*(BRIDGE_HALF-.23)
      b(steel,cx,.55,edge,span,.32,.35)
      b(bridgeColor,cx,.74,edge,span,.1,.2)
      for(let x=l-1;x<=r+1;x+=3.8) b(steel,x,.42,edge,.17,.6,.22)
    }
    // Tower pairs make the Cass crossing read as a small steel drawbridge.
    if(z===-32) for(const x of [l+.6,r-.6]) for(const side of [-1,1]){
      b(steel,x,1.65,z+side*5.32,.64,3.3,.46)
      b(bridgeColor,x,3.35,z+side*5.32,.68,.18,.5)
    }
    sign(scene,name.toUpperCase(),accent,cx,2.2,z-6.1,11)
  }

  // Four stretches of seawall visibly close the non-bridge crossings.
  const openings=[-110,...TAMPA_BRIDGES.flatMap(b=>[b.z-BRIDGE_HALF,b.z+BRIDGE_HALF]),110]
  for(let i=0;i+1<openings.length;i+=2) {
    const from=openings[i],to=openings[i+1]
    ribbon(steel,.56,riverStrip(from,to,l=>[l-.35,l-.12]))
    ribbon(steel,.56,riverStrip(from,to,(_l,r)=>[r+.12,r+.35]))
  }

  for(let z=-102;z<=104;z+=4){
    if(bridgeAt(z) || TAMPA_BRIDGES.some(d=>Math.abs(z-d.z)<7)) continue
    const [left,right]=riverBanks(z)
    for(const x of [left-.23,right+.23]) {
      b(steel,x,.3,z,.19,.6,.19)
      b(trim,x,.59,z,.22,.07,.22)
    }
    if(z%12===2||z%12===-2) {
      const xm=right+1.75
      b(steel,xm,1.05,z,.15,2.1,.15)
      b(trim,xm,2.1,z,.52,.12,.26)
    }
  }

  const tree=(x,z)=>{
    b(bark,x,1.35,z,.21,2.7,.24)
    for(const [dx,dz,ry] of [[.49,0,0],[-.49,0,0],[0,.49,Math.PI/2],[0,-.49,Math.PI/2]]){
      const m=b(palm,x+dx,2.78,z+dz,1.22,.14,.36)
      if(m)m.rotation.y=ry
    }
    b(palm,x,2.83,z,.43,.28,.43)
  }
  const obstacles=[]
  const foot=(x,z,w,d)=>obstacles.push({x,z,halfX:w/2,halfZ:d/2})
  for(const {id,x,z} of TAMPA_LANDMARKS){
    const pad=id==='park'||id==='plant'?grass:id==='ybor'?brick:bank
    b(pad,x,.09,z,20,.18,20)
    if(id==='park'){
      b(trail,x,.195,z,16,.035,2.4)
      b(trail,x-.4,.195,z,2.1,.035,18)
      b(water,x-4,.21,z+4,3.1,.035,3.1)
      for(const [dx,dz] of [[-7,-7],[7,-6],[-7,6],[7,6]])tree(x+dx,z+dz)
    }else if(id==='plant'){
      b(brick,x,2.05,z,15,3.8,6.7); foot(x,z,15,6.7)
      b(sand,x,4.0,z,15.5,.26,7.2)
      for(const dx of [-6,-2,2,6]){
        b(brick,x+dx,5.05,z,1.05,2.8,1.05)
        b(crown,x+dx,6.55,z,1.43,.24,1.43)
        b(crown,x+dx,7.02,z,.88,.72,.88)
        b(fuchsia,x+dx,7.53,z,.14,.6,.14)
      }
      tree(x-7,z+6);tree(x+7,z+6)
    }else if(id==='tower'){
      b(glass,x,9.5,z,9.2,18.8,9); foot(x,z,9.2,9)
      b(glass,x,20,z,7.5,3.2,7.4); b(crown,x,22,z,5.9,.72,5.8)
      b(trim,x-.9,23,z,.2,1.7,.2); b(trim,x+.9,23,z,.2,1.7,.2)
      for(let y=2;y<19;y+=1.4) b(crown,x,y,z+4.53,8,.075,.13)
      for(const dx of [-6,6])tree(x+dx,z+6)
    }else if(id==='ybor'){
      for(const dx of [-5.2,0,5.2]){
        b(brick,x+dx,2.35,z,4.8,4.45,7.4); foot(x+dx,z,4.8,7.4)
        b(sand,x+dx,3.42,z+3.72,4.85,.15,.16)
        b(fuchsia,x+dx,1.5,z+3.74,3.2,.25,.16)
      }
      tree(x-7,z+6);tree(x+7,z+6)
    }else{
      b(glass,x,2.8,z,15.6,5.2,13.4); foot(x,z,15.6,13.4)
      b(crown,x,5.55,z,17,.42,14.2)
      b(trim,x,2.3,z+6.75,14,.22,.15)
      for(const dx of [-7,7])tree(x+dx,z+8.4)
    }
  }
  return obstacles
}
