'use client'
import {useEffect,useRef} from 'react'

export type Stage='login'|'film'|'office'
const tau=Math.PI*2
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
export function Atmosphere({stage}:{stage:Stage}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=ref.current!, ctx=canvas.getContext('2d')!
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches
  if(still)return
  let w=0,h=0,frame=0
  const size=()=>{
   const r=Math.min(devicePixelRatio,1.5)
   w=canvas.clientWidth;h=canvas.clientHeight
   canvas.width=w*r;canvas.height=h*r;ctx.setTransform(r,0,0,r,0,0)
  }
  size()
  window.addEventListener('resize',size)
  const seeds=Array.from({length:440},()=>Array.from({length:7},()=>Math.random()))
  // Perspective projection of a cupped petal rotating about its stem and transverse axis.
  function petal(x:number,y:number,s:number,theta:number,phi:number,white:boolean){
    const a=Math.cos(theta),b=Math.sin(theta),c=Math.cos(phi),d=Math.sin(phi)
    const path=new Path2D()
    function pt(u:number,v:number){
      const z=.34*u*u+.13*v*v+.11*u*v
      const rx=u*c-z*d,depth=u*d+z*c,k=s/(1+depth*.22)
      return [x+k*(rx*a-v*b),y+k*(v*a+rx*b)] as const
    }
    path.moveTo(...pt(0,1))
    path.bezierCurveTo(...pt(-.45,.8),...pt(-1.42,-.74),...pt(-.54,-.92))
    path.bezierCurveTo(...pt(-.16,-1.13),...pt(-.2,-.68),...pt(.17,-.91))
    path.bezierCurveTo(...pt(.98,-1.28),...pt(1.19,.31),...pt(0,1))
    const g=ctx.createLinearGradient(...pt(-.5,-.78),...pt(.7,.84))
    g.addColorStop(0,white?'#fffef2':'#ff4939')
    g.addColorStop(.45,white?'#eee7d6':'#b90c19')
    g.addColorStop(1,white?'#8997a4':'#3e0008')
    ctx.fillStyle=g;ctx.fill(path)
  }
  const t0=performance.now()
  function draw(now:number){
   const t=(now-t0)/1000
   ctx.clearRect(0,0,w,h)
   if(stage!=='film'){
     ctx.beginPath()
     for(const [u,v,z,q] of seeds){
       const y=((v+t*(.7+z*.8))%1)*1.2*h-.1*h
       const x=(u*w*1.25-.17*y+w*1.25)%(w*1.25),l=5+q*q*34
       ctx.moveTo(x,y);ctx.lineTo(x-l*.17,y+l)
     }
     ctx.lineWidth=.7;ctx.strokeStyle='rgba(193,221,250,.22)';ctx.stroke()
     if(stage==='login'){
      for(let i=0;i<13;i++){
       const [a,b,c,d,f]=seeds[i]
       const k=(b+t*(.026+d*.02))%1
       const x=((a*.59+.12*k+.036*Math.sin(k*7+c*8))%0.65)*w
       ctx.globalAlpha=.75*clamp(5*k)*clamp((1-k)*6)
       petal(x,h*(.93-k*.85),3+f*f*10,t*.65+c*7,t*1.2+d*6,false)
      }
     }
   }else{
     if(t<5.7){
      // Moving pockets of firelight, concentrated on the burning horizon.
      ctx.globalCompositeOperation='screen'
      for(let i=0;i<20;i++){
        const [x,y,z,f]=seeds[i]
        const phase=(t*(.65+z)+f)%1
        const r=Math.max(1,w*(.035+.1*y))
        const cx=w*(x+.016*Math.sin(t*6+f*40)),cy=h*(.61-.21*phase-.12*z)
        const light=ctx.createRadialGradient(cx,cy,0,cx,cy,r)
        light.addColorStop(0,'#ffad27');light.addColorStop(.46,'#ef47086b');light.addColorStop(1,'#d2180000')
        ctx.globalAlpha=Math.sin(phase*Math.PI)*clamp(5.06-t)*.54
        ctx.fillStyle=light;ctx.fillRect(cx-r,cy-r,r*2,r*2)
      }
      ctx.globalCompositeOperation='source-over'
      for(const [a,b,c,d,f] of seeds){
       const k=(b+t*(.12+.55*d))%1
       ctx.globalAlpha=clamp((5.7-t)*2)*Math.sin(k*Math.PI)
       ctx.fillStyle=c>.5?'#ff9a32':'#fffbc1'
       ctx.beginPath();ctx.ellipse(w*(a+.08*k+.02*Math.sin(t*3+a*122)),h*(1-k),.6+f*1.3,1+f*d*4,.48*Math.cos(t*3+a*122),0,tau);ctx.fill()
      }
     }
     for(let i=0;i<135;i++){
       const [a,b,c,d,f,g,j]=seeds[i]
       if(t>=5.05&&t<11){
        const k=Math.max(0,t-5.05-c*.38),p=1-Math.exp(-k*1.5)
        ctx.globalAlpha=clamp(k*12)*clamp(10.9-t)
        petal(w*(.5+(a-.5)*p*1.35+k*.04+.08*Math.sin(k*2+c*9)*p),h*(.55+(b-.55)*p-.16*k*d+.06*Math.cos(k*3+a*7)*p),p*(5+f**4*56)/(1+k*.17),g*8+k*2,k*(2+3*j)+g*6,false)
       }
       if(t>=10.6){
        const k=t-10.6, burst=Math.max(0,t-15.5)**2
        const r=.2+c*.55+burst*.22,angle=a*tau+k*(.25+f*.3)
        ctx.globalAlpha=clamp(k-b*2)*clamp(17.65-t)
        petal(w*(.5+Math.cos(angle)*r+.06*Math.sin(k*3+g*5)),h*(.49+Math.sin(angle)*r*1.1),3+d**5*26+burst*8,angle+k*1.4,k*(1.6+j)+b*8,true)
       }
     }
   }
   ctx.globalAlpha=1
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',size)}
 },[stage])
 return <canvas ref={ref} aria-hidden="true" className={'weather '+stage}/>
}
