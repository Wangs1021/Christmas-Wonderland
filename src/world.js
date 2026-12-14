import * as T from 'three'
import {rng} from './config.js'

export const shaderNoise=`
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float fbm(vec2 uv){
  return .54*noise(uv)+.27*noise(uv*2.07)+.13*noise(uv*4.2)+.06*noise(uv*8.5);
}`

// A panoramic stand of evergreens. Each row is drawn on a different cylinder in world space.
function forestMap(seed) {
  const r=rng(seed),cv=document.createElement('canvas')
  cv.width=3072;cv.height=768
  const b=cv.getContext('2d')
  function stroke(x,y,X,Y,width,shade){
    b.lineWidth=width;b.strokeStyle='rgb('+shade+','+shade+','+shade+')'
    b.beginPath();b.moveTo(x,y);b.lineTo(X,Y);b.stroke()
  }
  for(let i=0;i<115;i++){
    const x=r()*3072,foot=765,h=(.25+.68*r()**2)*720*(.76+.24*Math.sin(x*.0041)),shade=16+Math.floor(r()*28)
    stroke(x,foot,x,foot-h,h*.018,shade)
    for(let k=0;k<105;k++){
      const t=(k+r())/105,y=foot-h+h*t*.94,dir=k%2?1:-1,reach=(.057+r()*.14)*(t+.025)**.83*h
      const tip=x+reach*dir,dy=reach*(.36+r()*.5)
      stroke(x,y,tip,y+dy,reach*.18+.5,shade)
      for(let j=0;j<11;j++){
        const f=j/11
        stroke(x+dir*f*reach,y+f*dy,x+dir*(f+.22)*reach,y+f*dy-reach*(r()-.32)*.36,reach*.08+.65,shade+Math.floor(r()*75))
      }
    }
  }
  const tex=new T.CanvasTexture(cv)
  tex.wrapS=T.RepeatWrapping;tex.repeat.x=6;return tex
}
export function makeWorld(scene,mirror){
  const uni={uTime:{value:0},sky:{value:null},ice:{value:null},aura:{value:null},gold:{value:null},uNorth:{value:1},stars:{value:1},forest:{value:1},uDark:{value:0},cyber:{value:0}}
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:uni,depthWrite:false,depthTest:false,
    vertexShader:`varying vec3 ray;void main(){
      ray=transpose(mat3(viewMatrix))*vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
      gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec3 ray;
    uniform float uTime,uNorth,stars,uDark,forest;uniform vec3 sky,ice,aura;
    ${shaderNoise}
    void main(){
      vec3 v=normalize(ray);vec2 uv=vec2(atan(v.x,-v.z),v.y);
      float h=uv.y;float t=uTime*.04;float c=fbm(uv*vec2(3,7)+t*.24);
      float haze=exp(-abs(h+.05)*6.);
      vec3 col=sky*(.46+c*.6)+(.004+.128*haze)*ice*(.22+c*c*1.5)*(1.-uDark);
      float cloud=fbm(uv*vec2(4,15)-t*.27);
      col+=aura*(.004+pow(max(0.,cloud+c-.76),3.)*.38)*(1.-uDark);
      float y=h-.09-.10*sin(uv.x*6.+.6+t*.7)-.11*sin(uv.x*3.-t)-.055*(fbm(uv*vec2(9,1.5)+t)*2.-1.);
      float p=uv.x*16.+sin(h*3.+t)*2.+y*3.+t;
      float rays=.2+.6*noise(vec2(p*5.,t))+.16*noise(vec2(p*28.,t));
      float curtain=exp(-abs(y)*13.)*smoothstep(-.055,.027,y)*rays;
      col+=uNorth*curtain*aura*.36;
      col+=uNorth*.032*ice*exp(-abs(y-.04)*22.)*rays;
      for(int i=1;i<=3;i++){
        vec2 st=uv*float(50*i);vec2 cell=floor(st);float f=hash(cell);
        float d=length(fract(st)-.18-.64*vec2(hash(cell-25.),hash(cell+5.)));
        float spark=smoothstep(.85,1.,f)*(.67+.33*sin(f*2567.+uTime*1.6));
        col+=stars*vec3(.88,.92,1.)*spark*exp(-d*float(78-16*i))*.72;
      }
      gl_FragColor=vec4(col,1.);
    }`
  }))
  sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky)
  const trees=new T.Group();scene.add(trees)
  for(let i=0;i<3;i++){
    const R=[49,32,23][i],h=[13,9,7.8][i]
    const m=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,uniforms:{...uni,map:{value:forestMap(70+i)},idx:{value:i}},
      vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D map;varying vec2 st;uniform vec3 sky,ice;uniform float forest,idx;
        void main(){vec4 s=texture2D(map,st*vec2(6.,1.));vec3 tint=sky*.8+ice*((2.-idx)*.022+.42*s.r*s.r);
        gl_FragColor=vec4(tint,s.a*forest*(.46+.23*idx)*smoothstep(.01,.2,st.y));}`})
    const ring=new T.Mesh(new T.CylinderGeometry(R,R,h,96,1,true),m)
    ring.position.y=h*.5-1.2;ring.rotation.y=i*2.7;ring.renderOrder=-30+i
    trees.add(ring)
  }
  const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShaderMaterial({
    uniforms:{...uni,mirror:{value:mirror.texture},proj:{value:new T.Matrix4()},width:{value:1},reflection:{value:1}},
    vertexShader:`varying vec3 world;varying vec4 ref;uniform mat4 proj;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;ref=proj*vec4(world,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`varying vec3 world;varying vec4 ref;
    uniform sampler2D mirror;uniform vec3 sky,ice,gold;uniform float uTime,width,forest,reflection,uDark,cyber;
    ${shaderNoise}
    void main(){
      vec2 p=world.xz;float r=length(p);float d=length(world-cameraPosition);
      float n=fbm(p*1.3);float dust=hash(floor(p*80.));float l=length(p/vec2(1.,1.07))/width;
      float snow=smoothstep(2.,6.,r+5.*(n-.4));
      float shade=.11+snow*.32+.065*noise(p*32.)+.20*n+.08*dust;
      vec3 col=sky+ice*shade*shade*(.06+.46*forest)*(.18+.82*smoothstep(1.6,4.4,r));
      vec2 uv=ref.xy/ref.w*.5+.5;
      uv+=vec2(noise(p*20.),n)*vec2(.005,.032);
      vec3 reflectionColor=texture2D(mirror,uv).rgb;
      col+=min(reflectionColor,vec3(2.7))*(1.-snow*.86)*reflection*.45;
      float line=abs(l-3.47-.037*sin(atan(p.x,p.y)*7.+uTime*.4));
      float glow=.6*exp(-line*9.)+2.5*exp(-line*98.);
      glow+=exp(-abs(l-3.72)*146.)+1.8*exp(-abs(l-3.15)*82.);
      col+=gold*glow*(.12+.44*n);
      col+=exp(-abs(l-2.4)*1.9)*gold*.084;
      col+=ice*max(0.,dust-.991)*68.*forest;
      vec2 grid=abs(fract(p*.84+.5)-.5)/max(fwidth(p),vec2(.001));
      col+=ice*cyber*exp(-min(grid.x,grid.y)*1.3)*.41;
      col=mix(col,(sky+ice*.081*(1.-uDark)),smoothstep(14.,42.,d));
      gl_FragColor=vec4(col,1.-smoothstep(22.,48.,d));
    }`
  }))
  floor.material.transparent=true;floor.renderOrder=-60
  floor.rotation.x=-Math.PI/2;scene.add(floor)
  return {floor,sky,trees,update(t,p,s,form){
    uni.uTime.value=t;uni.sky.value=p.sky;uni.aura.value=p.aurora;uni.ice.value=p.ice;uni.gold.value=p.light
    uni.uNorth.value+=((s.north?1:0)-uni.uNorth.value)*.085
    uni.stars.value=s.stars?1:0
    uni.forest.value+=((s.setting==='forest'?1:0)-uni.forest.value)*.09
    uni.cyber.value+=((s.theme===3?1:0)-uni.cyber.value)*.075
    uni.uDark.value+=((s.theme===4?1:0)-uni.uDark.value)*.065
    trees.visible=uni.forest.value>.003;floor.material.uniforms.width.value=s.width/100
    floor.material.uniforms.reflection.value=.96*form
  }}
}

// Large, luminous studio windows provide crisp specular reflections in the ornaments.
export function studio(renderer){
  const scene=new T.Scene();scene.background=new T.Color(.14,.18,.21)
  const card=(x,y,z,w,h,col)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}))
    m.position.set(x,y,z);m.lookAt(0,0,0);scene.add(m)
  }
  const C=(r,g,b)=>new T.Color(r,g,b)
  card(-3,4,4,5,2,C(7,6.5,5.4));card(4,2,-3,2,5,C(4,5,7))
  card(1,-4,0,10,6,C(.68,.45,.3));card(3,1,4,.55,4,C(2.8,2.4,1.9))
  card(-4,1,-3,1,4,C(4.2,2.1,.46));card(0,6,0,8,5,C(1.4,1.3,1))
  const pmrem=new T.PMREMGenerator(renderer)
  const tex=pmrem.fromScene(scene,.02,.1,50).texture
  pmrem.dispose();scene.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
  return tex
}
