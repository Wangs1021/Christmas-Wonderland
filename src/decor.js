import * as T from 'three'
import {gsap} from 'gsap'
import {rng,radius,items,clamp} from './config.js'
import {createJewel} from './jewels.js'
const V=T.Vector3, PI=Math.PI
function layout(){
  const r=rng(829),all=[]
  const kinds=['ball','bow','ball','gem','star','ball','bell','ball','ball','gem','ball','gift','ball','star']
  function put(type,tone,y,a,size,ground=0){
    all.push({id:'d'+all.length,type,tone,y,a,size,ground,scale:1,turn:0})
  }
  for(let row=0;row<13;row++){
    const y=1.18+row*.505
    const count=Math.floor(radius(y)*8.48)+2
    const start=r()*.39+row*.38
    for(let i=0;i<count;i++){
      const k=kinds[(row*3+i)%kinds.length],a=i*2*PI/count+start+(r()-.5)*.121
      const tone=k==='ball'?(r()<.45?'ruby':r()<.65?'gold':'silver'):({bow:'ruby',gem:'silver',gift:'ruby'})[k]||'gold'
      const size=(k==='bow'?.53:k==='star'?.31:k==='bell'?.365:.19+r()*.234)*(1.07-row*.025)
      put(k,tone,y+(r()-.5)*.28,a,size)
    }
  }
  for(let j=0;j<7;j++)for(const side of [1,-1]){
    const [a,d,size]=[[.96,2.43,1.03],[1.38,2.9,.74],[.57,2.66,.67],[.88,3.13,.54],[1.99,2.57,.89],[2.69,2.5,.72],[.16,2.53,.45]][j]
    const tone=['ruby','gold','pine','silver','gold','ruby','ruby'][(j+(side===1?0:3))%7]
    put('gift',tone,0,a*side+(r()-.5)*.1,size*(.88+.2*r()),d)
  }
  return all
}
function frame(src){
  const tex=new T.TextureLoader().load(src)
  tex.colorSpace=T.SRGBColorSpace
  const holder=new T.Group()
  const edge=new T.Mesh(new T.BoxGeometry(.96,1.09,.076),new T.MeshStandardMaterial({metalness:.86,roughness:.25,color:0xffcc6a}))
  holder.add(edge)
  const liner=new T.Mesh(new T.BoxGeometry(.88,1.01,.08),new T.MeshStandardMaterial({color:0xffedd2}))
  holder.add(liner)
  const img=new T.Mesh(new T.PlaneGeometry(.81,.81),new T.MeshBasicMaterial({map:tex}))
  img.position.set(0,.058,.043);holder.add(img)
  const loop=new T.Mesh(new T.TorusGeometry(.072,.019,6,18),edge.material)
  loop.position.y=.594;holder.add(loop)
  return holder
}
function disposeFrame(f){
  f.parent?.remove(f)
  f.children.forEach(m=>{m.geometry.dispose();m.material.map?.dispose();m.material.dispose()})
}
export function makeDecor(tree,camera,s,p){
  const defaults=layout(),buckets={},dummy=new T.Object3D(),pickPos=new V()
  let entries=[],selected=null,currentTop,top,showcase=null,closing=false
  const frames=new Map()
  const gifts={},motion={spin:0}
  const colors={ruby:new T.Color(),gold:new T.Color(),silver:new T.Color(),pine:new T.Color()}
  const highlight=new T.Mesh(new T.RingGeometry(.69,.72,64),new T.MeshBasicMaterial({color:0xffe39f,transparent:true,depthWrite:false,side:T.DoubleSide}))
  tree.add(highlight)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;void main(){float d=length(st);gl_FragColor=vec4(.002,.004,.007,.86*(1.-smoothstep(.2,.5,d)));}`
  }),16)
  shadows.frustumCulled=false;shadows.renderOrder=-2;tree.add(shadows)
  const shadowMatrix=new T.Matrix4()
  function createBatch(type){
    const source=createJewel(type,0xffffff),parts=[]
    source.traverse(child=>{
      if(!child.isMesh)return
      const mesh=new T.InstancedMesh(child.geometry,child.material,340)
      mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      tree.add(mesh)
      parts.push({mesh,lid:child.parent.name==='lid'})
    })
    buckets[type]={parts,count:0}
  }
  for(const type of items)createBatch(type)
  const stars=[]
  function rebuild(){
    selected=null
    for(const o of Object.values(gifts))gsap.killTweensOf(o)
    for(const [id,obj] of frames){disposeFrame(obj);frames.delete(id)}
    entries=defaults.map(d=>({...d,...s.edits[d.id]})).concat(s.added)
    for(const e of entries){
      if(e.type==='photo'){
        const f=frame(e.image);frames.set(e.id,f);tree.add(f)
      }
      e.pos=new V()
    }
    for(const star of stars){tree.remove(star);star.traverse(m=>m.material?.dispose())}
    stars.length=0
    for(const [i,w] of s.wishes.entries()){
      const star=createJewel('star',0xffd773)
      star.name=w;tree.add(star);stars.push(star)
    }
  }
  rebuild()
  const tempColor=new T.Color()
  function update(dt,t,fx){
    if(currentTop!==s.top){
      if(top){
        const old=top
        gsap.to(old.scale,{x:0,y:0,z:0,duration:.32,ease:'sine.in',onComplete(){
          tree.remove(old);old.traverse(m=>m.material?.dispose())
        }})
      }
      currentTop=s.top;top=createJewel(currentTop,p.gold);tree.add(top);top.position.y=8.42
      motion.spin=0;gsap.to(motion,{spin:1,duration:.64,overwrite:true,ease:'back.out(1.8)'})
    }
    top.scale.setScalar(1.35*motion.spin*clamp(fx.formed*5-4,.001,1))
    // Counter the tree's spin so stars and hearts turn left and right without rolling.
    const snowflake=currentTop==='snowflake'
    const yaw=snowflake?Math.sin(t*.59)*.52:Math.sin(t*PI/3)*PI/4
    top.rotation.set(0,yaw-tree.rotation.y,snowflake?(t-3.8)*.106:0)
    top.traverse(m=>{
      if(m.material?.userData.tint){
        m.material.color.copy(p.gold)
        m.material.emissive.copy(p.light).multiplyScalar(Math.max(.02,fx.lit-.84)*s.power/59)
        m.material.emissiveIntensity=1.25
      }
    })
    stars.forEach((m,i)=>{
      const a=t*.34+i*2.4,r=.82+i*.078
      m.position.set(Math.sin(a)*r,7.94+Math.cos(a*3)*.37,Math.cos(a)*r)
      m.scale.setScalar(.29*fx.formed);m.rotation.y=-tree.rotation.y+.3
    })
    for(const b of Object.values(buckets))b.count=0
    for(const k in colors)colors[k].copy(p[k])
    highlight.visible=false;shadows.count=0
    for(const e of entries){
      const ground=e.ground
      const size=e.size*e.scale
      const dist=ground||radius(e.y)*.951+size*(e.type==='photo'?.32:.2)
      const pos=e.pos.set(dist*Math.sin(e.a),ground?size*.425:e.y,dist*Math.cos(e.a))
      const level=clamp(fx.formed*3.6-1.71-e.y/8,0,1)
      e.visible=!e.hidden&&(e.type==='photo'||s.enabled.includes(e.type))&&level>.001
      if(!e.visible){if(frames.has(e.id))frames.get(e.id).visible=false;continue}
      const scale=size*level*(1+(e===selected?.07:0)+.23*(e.pulse||0))*(ground||e.type==='photo'?1:1-.53*fx.cosmic)
      dummy.position.copy(pos)
      dummy.rotation.set(0,e.a+(ground?e.a*.34:0),ground?0:Math.sin(e.y*4)*.122+Math.sin(t+e.a)*.027,'YXZ')
      if(ground||e.type==='ball'||e.type==='gift')dummy.rotation.y+=e.turn
      else dummy.rotation.z+=e.turn
      dummy.scale.setScalar(scale)
      if(e===selected){
        highlight.visible=!document.body.classList.contains('clean');highlight.position.copy(pos);highlight.scale.setScalar(scale)
        highlight.quaternion.copy(tree.quaternion).invert().multiply(camera.quaternion)
      }
      if(e.type==='photo'){
        const f=frames.get(e.id)
        f.visible=showcase?.userData.id!==e.id;f.position.copy(pos);f.rotation.copy(dummy.rotation);f.scale.copy(dummy.scale)
        continue
      }
      const b=buckets[e.type]
      dummy.updateMatrix()
      const c=tempColor.copy(colors[e.tone]).multiplyScalar(.13+.87*clamp((fx.lit-e.y/8)*9,0,1))
      if(ground){
        c.multiplyScalar(.72)
        shadowMatrix.makeRotationX(-PI*.5).scale(pickPos.setScalar(scale*1.98))
        shadowMatrix.setPosition(pos.x,.012,pos.z)
        shadows.setMatrixAt(shadows.count++,shadowMatrix)
      }
      if(e.pulse)c.addScalar(e.pulse*.8)
      for(const {mesh,lid} of b.parts){
        if(lid){
          const open=gifts[e.id]?.open||0
          const mat=new T.Matrix4().makeRotationX(-.68*open).setPosition(0,.342+open*.75,-open*.23)
          mesh.setMatrixAt(b.count,mat.premultiply(dummy.matrix))
        }else mesh.setMatrixAt(b.count,dummy.matrix)
        if(mesh.material.userData.tint)mesh.setColorAt(b.count,c)
      }
      b.count++
    }
    shadows.instanceMatrix.needsUpdate=true
    for(const b of Object.values(buckets))for(const {mesh} of b.parts){
      mesh.count=b.count;mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  function projected(pos){
    return pickPos.copy(pos).applyMatrix4(tree.matrixWorld).project(camera)
  }
  const screen=(n,axis)=>(axis==='x'?n+1:1-n)*.5*(axis==='x'?innerWidth:innerHeight)
  function hit(x,y){
    const f=innerHeight/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5)))
    const cam=tree.worldToLocal(camera.position.clone())
    const score=(pos,size)=>{
      const v=projected(pos)
      const d=Math.hypot(x-screen(v.x,'x'),y-screen(v.y,'y'))
      const px=f*size/pos.clone().applyMatrix4(tree.matrixWorld).distanceTo(camera.position)
      return d/Math.max(12,px*.69)
    }
    if(top&&score(top.position,1.18)<1)return {type:'top'}
    for(const m of stars)if(score(m.position,.36)<1)return {type:'wish',name:m.name}
    let best=1,match=null
    for(const e of entries){
      if(!e.visible||(e.pos.x*cam.x+e.pos.z*cam.z<-.18))continue
      const n=score(e.pos,e.size*e.scale)
      if(n<best){best=n;match=e}
    }
    return match
  }
  function place(e,x,y){
    const ndc=new T.Vector2(2*x/innerWidth-1,1-y*2/innerHeight)
    const ray=new T.Raycaster()
    ray.setFromCamera(ndc,camera);ray.ray.applyMatrix4(tree.matrixWorld.clone().invert())
    const v=ray.ray,pt=v.origin.clone(),d=v.direction
    const mid=-(pt.x*d.x+pt.z*d.z)/(d.x*d.x+d.z*d.z)
    let t=mid
    for(let i=0;i<5;i++){
      v.at(t,pt)
      const r=radius(clamp(pt.y,1,7.53))
      const dx=v.origin.x+mid*d.x,dz=v.origin.z+mid*d.z
      t=mid-Math.sqrt(Math.max(0,(r*r-dx*dx-dz*dz)/(d.x*d.x+d.z*d.z)))
    }
    e.a=Math.atan2(pt.x,pt.z);e.y=clamp(pt.y,1,7.55);e.ground=0;record(e)
  }
  function record(e){
    const {y,a,scale,turn,ground,hidden}=e
    if(e.id.startsWith('d'))s.edits[e.id]={y,a,scale,turn,ground,hidden}
  }
  function add(type,x,y,image){
    if(s.added.length>=100)throw Error('最多可添加 100 个挂饰')
    const e={id:'u'+Date.now(),type,tone:({ball:'ruby',gem:'silver',gift:'ruby',bow:'ruby'})[type]||'gold',
      scale:1,size:type==='photo'?1:type==='bow'?.68:.48,turn:0,image,ground:0}
    Object.defineProperty(e,'pos',{value:new V(),writable:true,enumerable:false})
    if(image){const f=frame(image);frames.set(e.id,f);tree.add(f)}
    else if(!s.enabled.includes(type))s.enabled.push(type)
    s.added.push(e);entries.push(e);place(e,x,y)
    return e
  }
  function pulse(e){
    e.pulse=1;gsap.to(e,{pulse:0,duration:.83,overwrite:true})
    if(e.type==='gift'){
      const f=gifts[e.id]??={open:0}
      gsap.killTweensOf(f)
      gsap.to(f,{open:1,yoyo:true,repeat:1,repeatDelay:2.4,duration:.86,ease:'power2.inOut'})
    }
  }
  function zoomPhoto(e,onClose){
    const from=frames.get(e.id);if(!from||showcase){onClose();return}
    const obj=showcase=from.clone()
    obj.userData.id=e.id
    obj.children.forEach(m=>{
      m.material=m.material.clone();m.material.depthTest=false;m.material.depthWrite=true
      m.material.transparent=true;m.renderOrder=100+obj.children.indexOf(m)
    })
    camera.add(obj)
    const start=from.getWorldPosition(new V()).applyMatrix4(camera.matrixWorldInverse)
    const rot=camera.quaternion.clone().invert().multiply(from.getWorldQuaternion(new T.Quaternion()))
    const full=3.5*Math.tan(camera.fov*PI/360)*1.23*Math.min(1,camera.aspect)
    const f={z:0},anim=gsap.to(f,{z:1,duration:.78,ease:'power2.inOut',onUpdate(){
      obj.position.lerpVectors(start,new V(0,0,-3.5),f.z)
      obj.quaternion.copy(rot).slerp(new T.Quaternion(),f.z)
      obj.scale.setScalar(T.MathUtils.lerp(e.scale,full,f.z))
    },onReverseComplete(){
      camera.remove(obj);obj.children.forEach(m=>m.material.dispose())
      showcase=null;closing=false;onClose()
    }})
    obj.userData.close=()=>{if(!closing){closing=true;anim.reverse()}}
  }
  return {update,hit,rebuild,place,record,add,pulse,zoomPhoto,
    closePhoto(){showcase?.userData.close()},
    has:e=>entries.includes(e),
    remove(e){
      if(!entries.includes(e))return
      if(e.id.startsWith('d')){e.hidden=true;record(e)}
      else{
        s.added.splice(s.added.indexOf(e),1);entries.splice(entries.indexOf(e),1)
        if(frames.has(e.id)){disposeFrame(frames.get(e.id));frames.delete(e.id)}
      }
      selected=null
    },
    select(e){selected=e},
    get current(){return selected},
    get showing(){return !!showcase},
    get peak(){return tree.localToWorld(new V(0,8.42,0))},
    get top(){return top}
  }
}
