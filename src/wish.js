import * as T from 'three'
import {gsap} from 'gsap'
import {fonts} from './config.js'

// Sample the actual glyphs, then move each sample along its own arc in world space.
export function grantWish(text,app,s,done){
  const {camera,scene,decor,bursts}=app
  const src=document.createElement('canvas')
  src.width=1240;src.height=520
  const ctx=src.getContext('2d')
  ctx.fillStyle='white'
  const chars=Array.from(text),len=Math.min(12,Math.max(7,Math.ceil(chars.length/3)))
  const lines=[]
  for(let i=0;i<chars.length;i+=len)lines.push(chars.slice(i,i+len).join(''))
  ctx.font='bold 94px '+fonts[s.font]
  ctx.textAlign='center';ctx.textBaseline='middle'
  lines.forEach((line,i)=>ctx.fillText(line,620,260+(i-(lines.length-1)/2)*128,1190))
  const data=ctx.getImageData(0,0,1240,520).data
  const pos=[],attr=[],mid=new T.Vector3(0,0,-6).applyMatrix4(camera.matrixWorld)
  const size=6*Math.tan(T.MathUtils.degToRad(camera.fov*.5))*Math.min(1.72*camera.aspect,2.36)/1240
  for(let y=0;y<520;y+=2)for(let x=0;x<1240;x+=2){
    if(data[(y*1240+x)*4+3]<82)continue
    const pt=new T.Vector3((x-620)*size,(260-y)*size,0).applyQuaternion(camera.quaternion).add(mid)
    pos.push(...pt.toArray());attr.push(Math.random(),Math.random(),Math.random())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('seed',new T.Float32BufferAttribute(attr,3))
  const u={f:{value:0},end:{value:decor.peak},dpr:{value:app.renderer.getPixelRatio()}}
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:`attribute vec3 seed;uniform float f,dpr;uniform vec3 end;varying float shine;
    void main(){
      float t=smoothstep(.265+.28*seed.x,.86+.14*seed.y,f);
      float a=seed.y*6.283+t*6.;
      vec3 offset=vec3(sin(a)*2.3,seed.z*2.5-1.,cos(a)*1.4)*sin(t*3.14159);
      gl_Position=projectionMatrix*viewMatrix*vec4(mix(position,end,t)+offset,1.);
      gl_PointSize=dpr*(1.6+seed.z*1.3+2.*sin(3.14159*t));
      shine=(.5+seed.y)*smoothstep(0.,.09,f);
    }`,
    fragmentShader:`varying float shine;void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(1.,.62,.18,(1.-smoothstep(.0,.5,d))*shine);}`
  })
  const curtain=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,0.,1.);}`,
    fragmentShader:`varying vec2 st;uniform float f;void main(){
      float a=(1.-smoothstep(.18,.98,length(st*vec2(.88,1.58))))*smoothstep(0.,.075,f)*(1.-smoothstep(.3,.77,f));
      gl_FragColor=vec4(.002,.007,.012,a*.97);
    }`
  }))
  curtain.renderOrder=59;curtain.frustumCulled=false;scene.add(curtain)
  const field=new T.Points(g,m);field.renderOrder=60;field.frustumCulled=false;scene.add(field)
  gsap.to(u.f,{value:1,duration:4.3,ease:'none',onUpdate:()=>u.end.value.copy(decor.peak),onComplete(){
    scene.remove(curtain);curtain.geometry.dispose();curtain.material.dispose();scene.remove(field);g.dispose();m.dispose()
    s.wishes.push(text);s.wishes=s.wishes.slice(-20)
    decor.rebuild()
    bursts.emit(decor.peak,0xffc357,2);app.fire();done()
  }})
}
