import {gsap} from 'gsap'
import {defaults,preset,parseConfig,keys,fonts,clamp} from './config.js'
import {makeUI,$,$$,icon} from './ui.js'
import {enableInput} from './interaction.js'
import {grantWish} from './wish.js'

const slot='ChristmasWonderland.v1'
const names={audio:'音乐',magic:'魔法特效',gesture:'手势识别',lens:'镜头运镜'}
export function control(app,s,music){
  const ui=makeUI(s)
  const {btn,mini,modal,pop,toast,close,sync}=ui
  const {decor,fx}=app
  let busy=false,muted=false,volume=55,track='平安夜 · 八音盒',hideTimer,greetingAnim
  const {add,select,hands}=enableInput(app,s,ui,{greeting,hide,busy:()=>busy})
  const mobile=()=>matchMedia('(max-width:970px),(max-height:610px)').matches
  function hide(v){
    if(v)$('#notice').classList.remove('shown');document.body.classList.toggle('clean',v);close();reveal()
  }
  function reveal(){
    document.body.classList.remove('quiet')
    clearTimeout(hideTimer)
    hideTimer=setTimeout(()=>document.body.classList.add('quiet'),2100)
  }
  addEventListener('pointermove',()=>{if(document.body.classList.contains('clean'))reveal()})
  $('#restore').onclick=()=>{if(!busy&&!decor.showing)hide(false)}
  function greeting(seconds=4){
    const text=$('#greeting')
    text.hidden=false;text.textContent=s.message.trim()||'圣诞快乐'
    Object.assign(text.style,{fontFamily:fonts[s.font],fontSize:Math.min(innerWidth*.078,s.fontSize)+'px',
      textShadow:`0 2px 10px #100900,0 2px 18px #000,0 0 ${s.glow*.38}px rgba(255,186,66,${s.glow*.01}),0 0 ${s.glow*.9}px #ffb740${Math.round(2.55*s.glow).toString(16).padStart(2,'0')}`})
    greetingAnim?.kill()
    greetingAnim=gsap.timeline({onComplete(){text.hidden=true}})
      .fromTo(text,{opacity:0,scale:.78,y:26},{opacity:1,scale:1,y:0,duration:.86,ease:'power2.out'})
      .to(text,{opacity:0,y:-20,duration:.75},'+='+seconds)
  }
  function startShow(){
    if(busy)return false
    busy=true;document.body.classList.add('playing-show');select(null);hide(true)
    document.body.classList.remove('open-themes','open-diy')
    app.form(1,.72)
    music.chime()
    return true
  }
  function finishShow(){busy=false;document.body.classList.remove('playing-show');hide(false)}
  function bless(){
    if(!startShow())return
    const wasPlaying=music.playing
    if(!wasPlaying)music.play().catch(()=>{})
    gsap.timeline().to(fx,{lit:-.18,duration:1.7,ease:'sine.inOut'})
      .call(()=>music.chime(),[], '+=.23')
      .to(fx,{lit:1.2,duration:3.3,ease:'sine.inOut'})
      .call(()=>{app.fire();greeting(3.85);music.chime()})
      .call(()=>{if(!wasPlaying){music.pause();playUI()}finishShow()},[],'+=5.4')
  }
  function choose(id){
    Object.assign(s,preset(id));app.recolor();sync()
    if(mobile())ui.side('themes',false)
  }
  function load(state){
    select(null);Object.assign(s,state)
    app.recolor();decor.rebuild();fx.rot=state.rotation||0;app.form(1)
    close();sync()
  }
  function download(blob,name){
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  }
  function snapshot(){
    app.draw()
    const src=$('#stage'),out=document.createElement('canvas')
    out.width=src.width;out.height=src.height
    const ctx=out.getContext('2d')
    ctx.drawImage(src,0,0)
    const t=$('#greeting')
    if(!t.hidden){
      const style=getComputedStyle(t)
      ctx.font=parseFloat(style.fontSize)*src.width/innerWidth+'px '+style.fontFamily
      ctx.textAlign='center';ctx.shadowColor='#e69631';ctx.shadowBlur=s.glow
      ctx.fillStyle='#fff0b9';ctx.fillText(t.textContent,src.width/2,src.height*.48,src.width*.85)
    }
    out.toBlob(b=>{if(b){download(b,'星愿圣诞树-'+Date.now()+'.png');toast('已导出纯景 PNG')}else toast('截图失败，请重试')})
  }
  function serialize(){
    return JSON.stringify({v:1,state:{...s,rotation:fx.rot%(2*Math.PI)}},(k,v)=>['pos','visible','pulse','_gsap'].includes(k)?undefined:v)
  }
  function playUI(){
    $('[data-do=audio]').classList.toggle('on',music.playing)
    const b=$('[data-do=play]')
    if(b){
      b.innerHTML=icon(music.playing?'Pause':'Play')
      b.title=b.ariaLabel=music.playing?'暂停':'播放'
    }
  }
  function audioPanel(){
    pop('audio','圣诞音乐',`
      <div class="row"><div id="track"></div>${mini('play','Play','播放')}</div>
      <div class="row">${mini('mute',muted?'VolumeX':'Volume2','切换静音')}<input type="range" min="0" max="100" id="volume" aria-label="音量" value="${volume}" style="--fill:${volume}%"><output>${volume}%</output></div>
      ${ui.toggle('beat','音乐律动')}<div class="row">${btn('upload','Upload','上传音乐','action',15)}${btn('original','Music2','内置音乐','action',15)}</div>`)
    $('#track').textContent=track;playUI()
  }
  async function changeTrack(file){
    await music.load(file);track=file?file.name:'平安夜 · 八音盒'
    if($('#track'))$('#track').textContent=track
    await music.play();playUI()
  }
  function action(id){
    const e=decor.current
    const actions={
      themes:()=>ui.side('themes'),diy:()=>ui.side('diy'),close,hide:()=>hide(true),
      help:()=>modal('操作指南',`
        <p>拖动旋转，垂直拖动调整俯仰。滚轮或双指缩放。双击画面让树化作星辰，再慢慢聚合。</p>
        <p>在「挂饰与照片」里点击或拖入挂饰。点选树上的挂饰后可拖动、旋转、缩放或删除。点击相框放大照片，点击礼盒打开祝福。</p>
        <p>点树顶看烟花，点许愿留下的小星星重温心愿。「特效」里可以播放圣诞祝福。</p>
        <p>H 隐藏界面，Esc 返回，Delete 删除当前挂饰。照片与心愿仅随配置保存在本机。</p>${btn('close',null,'开始探索','primary')}`),
      random(){
        choose((s.theme+1+Math.floor(Math.random()*6))%7)
        Object.assign(s,{width:85+Math.floor(Math.random()*41),density:70+Math.floor(Math.random()*76),
          height:85+Math.floor(Math.random()*26),top:['top','star','snowflake','heart'][Math.floor(Math.random()*4)],
          rings:1+Math.floor(Math.random()*5),mode:['wave','chase','spark'][Math.floor(Math.random()*3)],snow:Math.floor(Math.random()*160)})
        fx.rot+=Math.random()*4;sync()
      },
      reset(){
        if(s.added.length||s.wishes.length||Object.keys(s.edits).length){
          modal('重置装扮',`<p>将移除本次编辑中的挂饰、照片和心愿。之前手动保存的配置仍会保留。</p>${btn('confirmReset','RotateCcw','确认重置','primary')}`)
        }else actions.confirmReset()
      },
      confirmReset(){load(defaults());toast('已恢复皇家翡翠主题')},
      save(){
        try{localStorage.setItem(slot,serialize());toast('装扮已保存在本机')}
        catch{modal('本机储存空间不足','<p>可以把含照片和心愿的配置保存成 JSON 文件。</p>'+btn('export','Download','导出配置','action'))}
      },
      load(){
        modal('加载与备份',btn('local','FolderOpen','读取本机保存的配置','file')+btn('import','FileUp','导入 JSON 配置','file')+btn('export','Download','导出当前配置','file')+
        '<p>加载会替换当前装扮。配置包含照片与心愿，请妥善保管。</p>')
      },
      local(){const raw=localStorage.getItem(slot);if(!raw)return toast('还没有保存过装扮');load(parseConfig(raw));toast('已加载本机配置')},
      export(){download(new Blob([serialize()],{type:'application/json'}),'Christmas-Wonderland.json');close()},
      import:()=>$('#state-file').click(),
      photo:()=>$('#photo-file').click(),upload:()=>$('#audio-file').click(),original:()=>changeTrack(null),
      center(){Object.assign(s,{angle:5,spin:0,view:'free',zoom:100});fx.rot=0;sync()},
      turn(){if(e){e.turn+=Math.PI/8;decor.record(e)}},
      bigger(){if(e){e.scale=clamp(e.scale*1.16,.4,2.5);decor.record(e)}},
      smaller(){if(e){e.scale=clamp(e.scale/1.16,.4,2.5);decor.record(e)}},
      delete(){if(e)decor.remove(e);select(null)},
      unselect:()=>select(null),
      audio:audioPanel,
      async play(){if(music.playing)music.pause();else await music.play();playUI()},
      mute(){muted=!muted;music.setMuted(muted);$('[data-do=mute]').innerHTML=icon(muted?'VolumeX':'Volume2')},
      magic(){
        pop(id,names[id],btn('blast','PartyPopper','金色烟花','file')+btn('heart','Heart','爱心星河','file')+
          btn('explode','Sparkles','粒子解构与重组','file')+btn('bless','Gift','播放圣诞祝福','file'))
      },
      explode(){close();select(null);app.form(0,1.1,true)},
      blast(){close();app.fire()},heart(){close();app.heart()},bless,
      gesture(){
        pop(id,names[id],`<p>张掌停留可解构，握拳可聚合<br>左右移手旋转，双手开合缩放<br>捏合移动挂饰，单指引导粒子<br>双手食指与拇指比心，绽放爱心烟花</p>
          <p>仅在本机识别，不录制或上传影像。</p>${hands.active?btn('stop','VideoOff','关闭摄像头','action'):btn('start','Video','开启摄像头','action')}`)
      },
      async start(){
        close();$('#camera').hidden=false;$('[data-do=gesture]').classList.add('on')
        try{await hands.start($('video'))}catch(error){actions.stop();throw error}
      },
      stop(){hands.stop();$('#camera').hidden=true;$('[data-do=gesture]').classList.remove('on');close()},
      wish(){modal('星愿时刻',`<textarea id="wish" rows="3" maxlength="36" placeholder="把此刻的心愿，写给星空…" aria-label="我的心愿"></textarea>${btn('grant','Star','许下心愿','primary')}`)},
      grant(){
        const wish=$('#wish').value.trim().replace(/\s+/g,' ')
        if(!wish)return toast('请先写下心愿')
        if(startShow())grantWish(wish,app,s,()=>{finishShow();toast('心愿已化作树梢的星星')})
      },
      lens(){pop(id,names[id],Object.entries(ui.views).map(([k,l],i)=>`<button class="file" data-view="${k}">${icon(['MousePointer2','Orbit','Clapperboard'][i])}${l}</button>`).join('')+btn('center','Focus','镜头复位','file'))},
      capture:snapshot,
      async full(){
        if(document.fullscreenElement)return document.exitFullscreen()
        if(document.documentElement.requestFullscreen){
          try{return await document.documentElement.requestFullscreen()}catch{}
        }
        hide(true);toast('浏览器不支持全屏，已进入纯景模式')
      }
    }
    return actions[id]?.()
  }
  document.addEventListener('fullscreenchange',()=>{
    const el=$('[data-do=full]')
    el.querySelector('span').textContent=document.fullscreenElement?'退出':'全屏'
    el.title=el.ariaLabel=document.fullscreenElement?'退出全屏':'全屏'
  })
  document.addEventListener('click',async ev=>{
    if(ev.target===$('#overlay'))close()
    const b=ev.target.closest('button')
    if(!b||decor.showing||busy)return
    const d=b.dataset
    if(mobile()&&b.closest('nav'))document.body.classList.remove('open-themes','open-diy')
    try{
      if(d.do)await action(d.do)
      if(d.theme!==undefined)choose(+d.theme)
      if(d.tint){s.pine=d.tint;app.setColor('pine');sync()}
      if(d.view){s.view=d.view;close();sync()}
      if(d.section){
        const section=b.parentElement,show=!section.classList.contains('opened')
        $$('.fold').forEach(el=>el.classList.remove('opened'))
        if(show)section.classList.add('opened')
        sync()
        if(show)section.scrollIntoView({block:'nearest',behavior:'smooth'})
      }
    }catch(error){toast(error.message||'操作未完成')}
  })
  document.addEventListener('input',ev=>{
    const el=ev.target,k=el.dataset.k
    if(k){
      s[k]=el.type==='checkbox'?el.checked:typeof s[k]==='number'?Number(el.value):el.value
      if(keys.includes(k))app.setColor(k,true)
      if(k!=='message')sync()
    }else if(el.id==='volume'){
      volume=Number(el.value);music.setVolume(volume/100)
      el.style.setProperty('--fill',volume+'%');el.nextElementSibling.textContent=volume+'%'
    }else if(el.dataset.check){
      const type=el.dataset.check
      if(el.checked)s.enabled.push(type)
      else s.enabled=s.enabled.filter(k=>k!==type)
      if(decor.current?.type===type)select(null)
    }
  })
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){
      if(decor.showing)decor.closePhoto()
      else if(!busy){hide(false);select(null);document.body.classList.remove('open-themes','open-diy')}
      return
    }
    if(busy||decor.showing||!$('#overlay').hidden||/input|textarea|select/i.test(ev.target.tagName))return
    if(ev.key.toLowerCase()==='h'&&!ev.ctrlKey&&!ev.metaKey)hide(!document.body.classList.contains('clean'))
    if(ev.key==='Delete')action('delete')
  })
  for(const el of $$('input[type=file]'))el.onchange=async()=>{
    const file=el.files[0];el.value=''
    if(!file)return
    try{
      if(el.id==='audio-file')await changeTrack(file)
      else if(el.id==='state-file')load(parseConfig(await file.text()))
      else{
        const bitmap=await createImageBitmap(file)
        const cv=document.createElement('canvas')
        cv.width=cv.height=768
        const fit=768/Math.max(bitmap.width,bitmap.height)
        const w=bitmap.width*fit,h=bitmap.height*fit
        const ctx=cv.getContext('2d')
        ctx.fillStyle='#14212a';ctx.fillRect(0,0,768,768)
        ctx.drawImage(bitmap,(768-w)/2,(768-h)/2,w,h)
        bitmap.close()
        add('photo',innerWidth*.5,innerHeight*.5,cv.toDataURL('image/jpeg',.87))
      }
    }catch(err){toast(el.id==='state-file'?'配置无效，请检查文件':err.message||'文件读取失败')}
  }
  return {playUI}
}
