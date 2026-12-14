import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

export function makePost(renderer,scene,camera,mirror,world){
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  const base=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1)})
  const chain=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{type,depthBuffer:false}))
  const quad=(fragmentShader,uniforms)=>new FullScreenQuad(new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:'varying vec2 st;\n'+fragmentShader
  }))
  const scale={value:new T.Vector2()},src={value:null},first={value:1}
  const blur=quad(`uniform vec2 scale;uniform sampler2D src;uniform float first;
    vec3 readTex(vec2 uv){
      vec3 v=texture2D(src,uv).rgb;
      return v*mix(1.,smoothstep(.32,1.34,max(v.x,max(v.y,v.z))),first);
    }
    void main(){
      vec2 d=scale*.74;
      vec3 c=readTex(st+d)+readTex(st-d)+readTex(st+vec2(d.x,-d.y))+readTex(st+vec2(-d.x,d.y));
      gl_FragColor=vec4(c*.25,1.);
    }`,{scale,src,first})
  const opts={base:{value:base.texture},depth:{value:base.depthTexture},px:{value:new T.Vector2()},focus:{value:16},quality:{value:1},...Object.fromEntries(chain.map((rt,i)=>['b'+i,{value:rt.texture}]))}
  const composite=quad(`
  uniform sampler2D base,depth,b0,b1,b2,b3,b4;
  uniform float focus,quality;uniform vec2 px;
  float dist(vec2 uv){return .1*140./(140.-texture2D(depth,uv).r*(140.-.1));}
  vec3 film(vec3 col){return clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);}
  void main(){
    vec3 col=texture2D(base,st).rgb;
    if(quality>.5){
      float z=dist(st);
      float blur=clamp((abs(z-focus)-3.7)*.17,0.,1.);
      float occ=0.;
      vec3 avg=vec3(0.);
      for(int i=0;i<6;i++){
        float a=2.4*float(i);vec2 dir=vec2(cos(a),sin(a));
        float gap=z-dist(st+px*dir*(2.5+float(i)));
        occ+=smoothstep(.035,.32,gap)*(1.-smoothstep(.45,1.4,gap));
        avg+=texture2D(base,st+px*dir*blur*1.4).rgb;
      }
      col=mix(col,avg/6.,.69*blur)*(1.-.07*occ);
    }
    vec3 bloom=texture2D(b0,st).rgb*.16+texture2D(b1,st).rgb*.18+texture2D(b2,st).rgb*.26+texture2D(b3,st).rgb*.37+texture2D(b4,st).rgb*.52;
    col=film((col+bloom*.45)*1.04);
    col*=1.-1.04*dot(st-.5,st-.5);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.008;
  }`,opts)
  const cam=camera.clone()
  let frame=0
  function resize(w,h,q){
    opts.quality.value=q
    base.setSize(w,h)
    opts.px.value.set(1/w,1/h)
    chain.forEach((rt,i)=>rt.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))))
    mirror.setSize(Math.round(w*(q?.43:.26)),Math.round(h*(q?.43:.26)))
    frame=0
  }
  function draw(center){
    if(frame++%(opts.quality.value?2:6)===0){
      cam.copy(camera);cam.position.y*=-1
      cam.lookAt(0,-center,0);cam.updateMatrixWorld()
      world.floor.material.uniforms.proj.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
      world.floor.visible=false;world.sky.visible=false;const forest=world.trees.visible;world.trees.visible=false
      renderer.setRenderTarget(mirror);renderer.render(scene,cam)
      world.floor.visible=world.sky.visible=true;world.trees.visible=forest
    }
    renderer.setRenderTarget(base);renderer.render(scene,camera)
    let input=base
    for(const rt of chain){
      first.value=input===base?1:0;src.value=input.texture;scale.value.set(1/input.width,1/input.height)
      renderer.setRenderTarget(rt);blur.render(renderer);input=rt
    }
    opts.focus.value=camera.position.distanceTo(new T.Vector3(0,center,0))
    renderer.setRenderTarget(null);composite.render(renderer)
  }
  return {draw,resize}
}
