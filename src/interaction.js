import {clamp,items,names} from './config.js'
import {$,$$} from './ui.js'
import {createHands} from './hands.js'

export function enableInput(app,s,ui,actions){
  const stage=$('#stage')
  const {decor,tree,fx}=app
  let dragging,down,pairDistance,lastTap,oneTap,handPick
  const contacts=new Map()
  // Do not dispatch a delayed single tap into a dialog, after reset, or during a second tap.
  document.addEventListener('pointerdown',()=>clearTimeout(oneTap),true)
  document.addEventListener('keydown',()=>clearTimeout(oneTap),true)
  function zoom(factor){s.zoom=Math.round(clamp(s.zoom*factor,55,220));ui.sync()}
  function select(e){
    decor.select(e)
    $('#edit').hidden=!e
    if(e)ui.close()
  }
  function inspect(e){
    if(!e)return select(null)
    if(e.id&&!decor.has(e))return
    if(e.type==='top'){app.fire();return}
    if(e.type==='wish'){ui.toast(e.name);return}
    select(e)
    decor.pulse(e)
    app.bursts.emit(tree.localToWorld(e.pos.clone()),app.p.gold,3)
    if(e.type==='gift')actions.greeting(3.1)
    if(e.type==='photo'){
      actions.hide(true)
      $('#close-photo').hidden=false
      decor.zoomPhoto(e,()=>{actions.hide(false);$('#close-photo').hidden=true})
    }
  }
  function add(type,x=innerWidth*.5,y=innerHeight*.47,image){
    try{
      if(matchMedia('(max-width:970px),(max-height:610px)').matches)ui.side('diy',false)
      if(fx.formed<.9)app.form(1)
      const e=decor.add(type,x,y,image)
      select(e);ui.sync();decor.pulse(e)
      ui.toast('已添加，拖动选中的挂饰可调整位置')
    }catch(err){ui.toast(err.message)}
  }
  $$('[data-add]').forEach(btn=>{
    btn.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      e.preventDefault()
      btn.setPointerCapture(e.pointerId)
      dragging={type:btn.dataset.add,x:e.clientX,y:e.clientY,moved:false}
    })
    btn.addEventListener('pointermove',e=>{
      if(!dragging)return
      const ghost=$('#drag')
      if(Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)>6){
        dragging.moved=true;ghost.hidden=false
        ghost.textContent=names[items.indexOf(dragging.type)]
        ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'
      }
    })
    btn.addEventListener('pointerup',e=>{
      if(!dragging)return
      if(!dragging.moved)add(dragging.type)
      else add(dragging.type,e.clientX,e.clientY)
      $('#drag').hidden=true;dragging=null
    })
    btn.addEventListener('pointercancel',()=>{dragging=null;$('#drag').hidden=true})
    btn.addEventListener('click',e=>{if(e.detail===0)add(btn.dataset.add)})
  })
  function hit(x,y){return fx.formed>.85?decor.hit(x,y):null}
  stage.addEventListener('wheel',e=>{
    e.preventDefault()
    if(!decor.showing)zoom(Math.exp(-e.deltaY*.00115))
  },{passive:false})
  function dist(){
    const [a,b]=contacts.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||actions.busy())return
    if(decor.showing){decor.closePhoto();return}
    ui.close()
    document.body.classList.remove('open-themes','open-diy')
    stage.setPointerCapture(e.pointerId)
    const x=e.clientX,y=e.clientY
    contacts.set(e.pointerId,{x,y})
    if(contacts.size>1){pairDistance=dist();down=null;return}
    down={x,y,lastX:x,lastY:y,item:hit(x,y),moved:false}
  })
  stage.addEventListener('pointermove',e=>{
    const x=e.clientX,y=e.clientY
    app.cursor(x,y)
    if(decor.showing)return
    if(!contacts.has(e.pointerId)){
      stage.style.cursor=hit(x,y)?'pointer':'grab'
      return
    }
    contacts.set(e.pointerId,{x,y})
    if(contacts.size===2){
      const d=dist();zoom(d/pairDistance);pairDistance=d;return
    }
    if(!down)return
    if(Math.hypot(x-down.x,y-down.y)>4)down.moved=true
    if(!down.moved)return
    if(down.item&&decor.current===down.item){
      decor.place(down.item,x,y)
    }else{
      fx.rot+=(x-down.lastX)*.009
      s.angle=clamp(s.angle+(y-down.lastY)*.15,-4,40)
      ui.sync()
    }
    down.lastX=x;down.lastY=y
  })
  stage.addEventListener('pointerup',e=>{
    contacts.delete(e.pointerId)
    if(!down)return
    if(!down.moved){
      const now=performance.now(),a=down.item
      if(lastTap&&now-lastTap.time<325&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<30){
        clearTimeout(oneTap);select(null);app.form(0,1,true);lastTap=null
      }else{
        lastTap={x:e.clientX,y:e.clientY,time:now}
        if(a?.type==='photo'||a?.type==='gift')oneTap=setTimeout(()=>inspect(a),320)
        else inspect(a)
      }
    }
    down=null
  })
  stage.addEventListener('pointercancel',e=>{contacts.delete(e.pointerId);down=null})
  $('#close-photo').onclick=()=>decor.closePhoto()
  const canGesture=()=>!actions.busy()&&!decor.showing&&$('#overlay').hidden
  const hands=createHands({
    onStatus(str){
      $('#camera span').textContent=str
      if(!hands.active){
        $('#camera').hidden=true;$('[data-do=gesture]').classList.remove('on')
        if(str.includes('中断'))ui.toast(str)
      }
    },
    onRotate(delta){if(canGesture())fx.rot+=delta},
    onZoom:k=>canGesture()&&zoom(k),onPoint:(x,y)=>canGesture()&&app.cursor(innerWidth*x,innerHeight*y),
    onPinch(x,y,phase){
      if(!canGesture()){handPick=null;return}
      x*=innerWidth;y*=innerHeight
      app.cursor(x,y)
      if(phase==='start'){
        handPick=hit(x,y)
        if(handPick?.id)select(handPick)
        else if(handPick)inspect(handPick)
      }else if(phase==='move'&&handPick?.id&&decor.has(handPick))decor.place(handPick,x,y)
      else if(phase==='end')handPick=null
    },
    onSpread:()=>canGesture()&&app.form(0),onFist:()=>canGesture()&&app.form(1),onHeart:()=>canGesture()&&app.heart
  })
  return {add,select,hands}
}
