import * as T from 'three'
import {rng} from './config.js'
const V=T.Vector3
const sprite=`
varying vec3 radiance;varying float style;
void main(){
  vec2 pt=gl_PointCoord*2.-1.;float d=length(pt);if(d>=1.)discard;
  vec2 p=abs(pt);
  float star=exp(-d*d*9.)*.43+exp(-d*7.)+smoothstep(.24,.02,d)*.7;
  if(style>.5 && style<1.5){
    star=exp(-d*5.)*.57+smoothstep(.19,.04,d);
    star+=max(0.,1.-80.*p.x*p.y)*max(0.,1.-d)*.54;
  }else if(style>=1.5 && style<2.5){
    star=smoothstep(1.,.12,d)*.8+.22*exp(-300.*(d-.7)*(d-.7));
  }else if(style>=2.5 && style<3.5){
    vec2 h=vec2(pt.x,pt.y+.1-.55*p.x);
    star=smoothstep(.6,.47,length(h))+.17*exp(-d*d*3.);
  }else if(style>4.5){
    float a=atan(pt.y,pt.x);
    float b=mod(a+.523598,1.047197)-.523598;
    vec2 ray=vec2(cos(b),abs(sin(b)))*d;
    float arm=1.-smoothstep(.016,.062,ray.y);
    float twig=(1.-smoothstep(.012,.045,abs(ray.y-(ray.x-.44))))*(1.-smoothstep(.16,.26,ray.y));
    star=.44*exp(-d*3.)+max(arm,twig);
  }else if(style>3.5){
    float a=atan(pt.x,pt.y);
    star=exp(-d*3.5)*.64+exp(-d*10.)*1.8;
    star+=pow(abs(cos(a*4.)),94.)*pow(1.-d,2.)*.95;
    star+=pow(abs(cos(a*8.)),80.)*pow(1.-d,4.)*.58;
  }
  gl_FragColor=vec4(radiance*star*(1.-smoothstep(.63,.998,d)),1.);
}`

function points(parent,n,uniforms,vs,seed){
  const g=new T.BufferGeometry(),r=rng(seed)
  g.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:n*3},r),3))
  g.setAttribute('extra',new T.Float32BufferAttribute(Array.from({length:n*2},r),2))
  const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms,vertexShader:vs,fragmentShader:sprite})
  const pts=new T.Points(g,mat);pts.frustumCulled=false;pts.renderOrder=5;parent.add(pts)
  return pts
}
const common=`
  attribute vec2 extra;
  uniform float tm,phase,wind,twinkle,orbit,lightStrength,lit,mode,rings,formed,energy,res,brightness,psize,snowSize,romance,cosmic;
  uniform vec3 lamp,tint,ice;uniform vec2 pointer,flow;uniform float mouseForce;
  varying vec3 radiance;varying float style;
  const float TAU=6.283185;
  float radius(float f){return 2.96*pow(max(0.,1.-f),.88);}
  void drawParticle(vec3 p,vec3 color,float size,float shape,float interactive){
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec4 clip=projectionMatrix*mv;
    vec2 delta=clip.xy/clip.w-pointer;
    float range=length(delta);
    clip.xy+=delta*mouseForce*interactive*exp(-range*range*20.)*clip.w*(.16+.42*sin(tm*3.8+extra.y*5.));
    clip.xy+=flow*mouseForce*interactive*exp(-range*range*9.)*clip.w;
    gl_Position=clip;
    gl_PointSize=clamp(size*res/max(.1,-mv.z),1.,480.);
    radiance=color;style=shape;
  }
  vec3 explode(vec3 p){
    float a=position.x*TAU+phase*.13;
    vec3 other=vec3(sin(a)*(4.+extra.y*10.),-5.+19.*position.y+sin(phase*.81+a),cos(a)*(5.+extra.x*6.));
    float h=smoothstep(.0,.94,formed*1.28-extra.x*.31);
    return mix(other,p,h)+sin(h*3.14159)*vec3(2.*sin(a*2.),1.8*cos(a),2.*cos(a*2.));
  }
`
export function makeParticles(scene,tree,low){
  const u=Object.fromEntries('tm phase wind twinkle orbit lightStrength lit mode rings formed energy res brightness psize snowSize romance cosmic lamp tint ice pointer flow mouseForce'.split(' ').map(k=>[k,{value:0}]))
  u.rings.value=3
  const field=points(tree,48000,u,common+`
    void main(){
      float a=position.x*TAU+phase*(.13+.04*extra.y),f=position.y;
      float r=radius(f)*(.68+position.z*.41)+.13;
      float halo=step(.27,extra.x);
      r+=halo*pow(extra.y,3.)*8.;
      float h=f*7.28+.72+sin(a*4.+phase*.74+position.z*13.)*.19;
      h+=halo*(extra.y*(f-.45)*6.+.35*sin(phase*.5+a*6.));
      vec3 p=vec3(r*sin(a),h,r*cos(a));
      float flash=pow(.5+.5*sin(phase*(1.+position.z)+position.z*64.),4.);
      float intensity=(.105+flash)*(1.-.835*halo)*(.68+cosmic*1.4)+1.25*(1.-formed);
      float sz=(1.72+extra.y*3.6+flash*1.47)*(1.+.6*energy);
      float heart=romance*step(.98,position.z);sz+=heart*8.;
      float on=smoothstep(-.04,.07,lit-f);
      drawParticle(explode(p),tint*intensity*brightness*(.03+.97*on)*(1.+energy)*1.25,sz*psize,heart*3.,1.);
    }`,134)
  // Paired filaments trace the moving core of the spiral.
  const silk=points(tree,7100,u,common+`
    void main(){
      float band=mod(float(gl_VertexID),2.)*2.-1.;
      float f=fract(float(gl_VertexID)/7100.+phase*.009);
      float a=f*rings*TAU+.8+orbit+sin(f*14.+orbit)*.19;
      float r=radius(f)+.27+.24*sin(f*3.14159)+band*.063;
      float y=.76+f*7.24+band*(.076+.046*sin(a*2.+phase*.4))-cos(a+.32)*.21;
      float glow=(.34+.16*sin(f*120.-phase*2.))*(1.-smoothstep(.72,1.,f))*smoothstep(-.02,.03,lit-f);
      vec3 p=vec3(sin(a)*r,y,cos(a)*r);
      drawParticle(p,tint*brightness*glow*formed*clamp((formed-.72)*4.,0.,1.)*(1.+energy),3.45*psize,0.,.1);
    }`,126)
  const garland=points(tree,14900,u,common+`
    void main(){
      float f=fract(position.y+phase*.009);
      float edge=sin(f*3.14159);
      float a=f*rings*TAU+.8+orbit+sin(f*14.+orbit)*.19;
      float scatter=position.z*position.z;
      float band=floor(extra.x*3.)-1.;
      float r=radius(f)+.27+.24*edge+band*.063+scatter*(position.x-.5)*.72;
      r*=smoothstep(-.035,.045,1.-f);
      float y=.76+f*7.24+band*(.076+.046*sin(a*2.+phase*.4))+(extra.y-.5)*(.034+.475*scatter)-cos(a+.32)*.21;
      float flash=pow(.5+.5*cos(f*90.-phase*2.+extra.x*11.),2.);
      float glow=(.26+flash)*.77*(1.-.73*smoothstep(.80,1.,f))*mix(1.,.4,scatter)*(.89+energy)*smoothstep(-.02,.03,lit-f);
      vec3 p=vec3(sin(a)*r,y,cos(a)*r);
      float spark=step(.987,extra.y);
      vec3 col=mix(tint,vec3(1.,.83,.48),spark*.39);
      drawParticle(explode(p),col*brightness*glow*(1.+spark*3.),(3.6+position.x*2.7+spark*15.)*psize,spark,.32);
    }`,386)
  points(tree,730,u,common+`
    void main(){
      float f=position.y;
      float a=position.x*TAU;
      float r=radius(f)*(.76+extra.y*.26)+.02;
      vec3 p=vec3(sin(a)*r,.74+7.15*f,cos(a)*r);
      float anim=mode<.5?sin(f*16.-twinkle*2.+sin(a)+position.z*3.):(mode<1.5?sin(twinkle*3.3+position.z*470.):(mode<2.5?sin(a*3.-twinkle*3.5+f*29.):.7));
      float flash=pow(.5+.5*anim,2.);
      float shine=(.42+flash*1.28)*(.78+energy)*lightStrength*smoothstep(-.04,.04,lit-f);
      float size=8.+extra.x*17.+flash*9.;
      float star=step(.845,position.z);
      vec3 color=mix(lamp,vec3(1.,.85,.59),.24*star);
      drawParticle(explode(p),color*shine*(2.+extra.y*2.),(size+star*16.)*.694,star,0.);
    }`,712)
  const snow=points(scene,6200,u,common+`
    void main(){
      float a=position.y*45.;
      float y=mod(position.y*21.-wind*(.41+extra.x*.68),21.)-3.;
      float x=position.x*34.-17.+sin(.32*wind+y*.14)*1.21+.34*sin(a+wind*.8);
      float z=position.z*32.-18.+.54*sin(a*.51+wind*.23);
      float shine=(.045+.73*pow(extra.y,3.))*(.79+.21*sin(a+wind)) * smoothstep(-.1,1.,y);
      drawParticle(vec3(x,y,z),mix(ice,vec3(1.),.83)*shine,(1.42+extra.x*5.1)*snowSize,2.,.28);
    }`,832)
  points(tree,1800,u,common+`
    void main(){
      float a=position.x*TAU;float r=2.72+position.y*1.44;
      float y=.032+.16*pow(position.z,5.)*(1.+sin(a*3.+phase*1.7));
      float b=.42+.55*sin(a*10.+extra.x*220.+phase*1.4);
      drawParticle(vec3(r*sin(a),y,r*cos(a)),tint*max(0.,b)*brightness*(.05+.95*formed),psize*(3.+13.*pow(extra.y,6.)),1.,.4);
    }`,843)
  points(tree,21,u,common+`
    void main(){
      float a=float(gl_VertexID)/21.*TAU+.07;
      float r=3.53+position.y*.4;
      vec3 p=vec3(r*sin(a),.14+position.z*.23+.08*sin(tm+position.y*30.),r*cos(a));
      drawParticle(p,mix(ice,vec3(1.),.45)*(.61+.59*abs(sin(tm*.83+a*4.)))*formed,22.+position.z*20.,5.,0.);
    }`,934)
  // Out-of-focus golden motes in the foreground, and sparse pin-sharp star glints behind.
  points(scene,245,u,common+`
    void main(){
      float a=position.x*42.;
      float s=step(.44,extra.x);
      vec3 p=vec3((position.x-.5)*32.+sin(phase*.22+a),mod(position.y*16.+phase*.062,16.)-3.,mix(11.+position.z*6.,-4.+position.z*9.,s));
      float blink=pow(.5+.5*sin(a*3.+phase*(.38+extra.y*.6)),3.);
      float powr=mix(.34,1.6,s)*blink;
      drawParticle(p,mix(tint,vec3(1.,.82,.54),.2)*powr*brightness,mix(4.+extra.y*9.,23.+position.z*27.,s)*psize,mix(2.,1.,s),.45);
    }`,924)
  // A starburst lens flare with a sharp core and two soft halos.
  points(tree,3,u,common+`
    void main(){
      float f=float(gl_VertexID);float s=.88+.08*sin(tm*2.);
      float power=lightStrength*smoothstep(.9,1.08,lit)*smoothstep(.75,1.,formed);
      drawParticle(vec3(0.,8.43,-.13),mix(lamp,vec3(1.,.7,.34),.17)*power*(f<.5?1.16:(f<1.5?.23:.085)),(f<.5?201.:(f<1.5?148.:320.))*s,f<.5?4.:0.,0.);
    }`,822)
  const meteor=points(scene,105,u,common+`
    void main(){
      float f=float(gl_VertexID)/105.;float q=mod(tm,6.7)-f*.28;
      float z=floor(tm/6.7);
      vec3 p=vec3(sin(z*241.)*11.+q*11.-5.,11.+cos(z*161.)*2.-q*4.,-15.);
      drawParticle(p,ice*(1.-f)*2.7*smoothstep(0.,.16,q)*(1.-smoothstep(.74,1.32,q)),12.-8.*f,0.,0.);
    }`,378)
  return function update(dt,t,s,p,fx,res,quality){
    const rhythm=fx.energy
    const n=quality?1:(low?.42:.65)
    field.geometry.setDrawRange(0,Math.floor(32000*n*s.amount/100))
    garland.geometry.setDrawRange(0,Math.floor((4800+1550*s.rings)*n))
    garland.visible=s.rings>0;silk.visible=garland.visible&&fx.formed>.72;meteor.visible=s.stars
    snow.geometry.setDrawRange(0,Math.floor(31*n*s.snow))
    u.phase.value+=dt*s.speed/100;u.twinkle.value+=dt*s.frequency/100
    u.wind.value+=dt*s.snowSpeed/100
    u.orbit.value+=s.ringSpeed*.005*s.direction*dt*(1.+rhythm*1.8)
    const vals={tm:t,lightStrength:s.power/100,lit:fx.lit,mode:['wave','spark','chase','still'].indexOf(s.mode),
      rings:u.rings.value+(s.rings-u.rings.value)*(1.-Math.exp(-dt*7)),formed:fx.formed,energy:rhythm,res:res*16/850,brightness:s.brightness/100,psize:s.size/100,
      snowSize:s.snowSize/100,romance:s.theme===2?1:0,cosmic:fx.cosmic,lamp:p.light,tint:p.particle,ice:p.ice,pointer:fx.cursor,flow:fx.flow,mouseForce:fx.force}
    for(const k in vals)u[k].value=vals[k]
  }
}

// Reuse a fixed number of GPU buffers so repeated bursts cannot grow GPU memory.
export function makeBursts(scene){
  const pool=Array.from({length:10},(_,i)=>{
    const uniforms={life:{value:2},origin:{value:new V()},tint:{value:new T.Color()},kind:{value:0},res:{value:1}}
    const obj=points(scene,1900,uniforms,`
      attribute vec2 extra;uniform vec3 origin,tint;uniform float life,kind,res;
      varying vec3 radiance;varying float style;
      void main(){
        float f=life;float a=position.x*6.283185;float b=2.*position.y-1.;
        float h=sqrt(1.-b*b);
        float tail=mod(float(gl_VertexID),10.);
        float id=floor(float(gl_VertexID)/10.);
        if(kind<.5){a=id*2.39996;b=id/95.-1.;h=sqrt(max(0.,1.-b*b));f=max(.0,life-tail*.009);}
        vec3 dir=vec3(sin(a)*h,b,cos(a)*h);
        if(kind==1.)dir=vec3(pow(abs(sin(a)),3.)*sign(sin(a)),(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a))/16.,(extra.x-.5)*.25);
        if(kind==2.)dir=vec3(sin(a),.1*sin(a*3.),cos(a));
        float speed=kind==3.?.85:(kind==2.?7.:(kind==1.?2.9:3.6));
        vec3 p=origin+dir*(1.-exp(-3.*f))*speed*(.945+.055*extra.x);
        if(kind<.5||kind==3.)p.y-=f*f*2.;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=max(1.,res*(kind==1.?14.:11.)*(1.-f*.62)/max(.1,-mv.z));
        radiance=tint*max(0.,1.-life)*(.3+1.2*extra.y)*(kind==2.?.48:2.);
        style=kind==1.?3.:0.;
      }`,i*33+3)
    obj.visible=false;return {obj,uniforms}
  })
  let idx=0
  return {emit(pos,color,kind=0){
    const {obj,uniforms:u}=pool[idx++%pool.length]
    u.life.value=0;u.origin.value.copy(pos);u.kind.value=kind;u.tint.value.set(color)
    obj.geometry.setDrawRange(0,[1900,650,900,160][kind]);obj.visible=true
  },tick(dt,h){
    pool.forEach(({obj,uniforms:u})=>{
      u.res.value=h*16/850;u.life.value+=dt/[1.85,2.45,1.06,.74][u.kind.value]
      obj.visible=u.life.value<1
    })
  }}
}
