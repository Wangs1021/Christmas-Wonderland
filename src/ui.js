import {createElement,TreePine,SlidersHorizontal,Palette,ChevronDown,ChevronLeft,ChevronRight,Check,EyeOff,Eye,CircleHelp,
  Sparkles,Lightbulb,Snowflake,Gift,Camera,Music2,Hand,Maximize,Expand,Star,FolderOpen,Save,RotateCcw,WandSparkles,
  X,Play,Pause,Upload,Volume2,VolumeX,Clapperboard,Heart,Orbit,PartyPopper,Sun,RotateCw,Trash2,Plus,Minus,
  ImagePlus,MessageCircleHeart,Send,MousePointer2,MoveHorizontal,Move,ZoomIn,Video,VideoOff,CloudMoon,
  Gem,Bell,Circle,BowArrow,Ribbon,Settings2,RefreshCcw,Download,FileUp,Focus,Scan,Mouse} from 'lucide'
import {themes,items,names,ranges} from './config.js'

const icons={TreePine,SlidersHorizontal,Palette,ChevronDown,ChevronLeft,ChevronRight,Check,EyeOff,Eye,CircleHelp,Sparkles,Lightbulb,Snowflake,Gift,Camera,Music2,Hand,Maximize,Expand,Star,FolderOpen,Save,RotateCcw,WandSparkles,X,Play,Pause,Upload,Volume2,VolumeX,Clapperboard,Heart,Orbit,PartyPopper,Sun,RotateCw,Trash2,Plus,Minus,ImagePlus,MessageCircleHeart,Send,MousePointer2,MoveHorizontal,Move,ZoomIn,Video,VideoOff,CloudMoon,Gem,Bell,Circle,BowArrow,Ribbon,Settings2,RefreshCcw,Download,FileUp,Focus,Scan,Mouse}
export const $=s=>document.querySelector(s)
export const $$=s=>Array.from(document.querySelectorAll(s))
export const icon=(name,size=18)=>createElement(icons[name],{width:size,height:size,'stroke-width':1.65,'aria-hidden':'true'}).outerHTML
const btn=(id,ic,label,cl='',size=18,hidden=false)=>`<button data-do="${id}" title="${label}" aria-label="${label}" class="${cl}">${ic?icon(ic,size):''}${hidden?'':'<span>'+label+'</span>'}</button>`
const mini=(id,ic,label)=>btn(id,ic,label,'mini',18,true)
const slide=(k,name,suffix='%',step=1)=>`<label class="range"><span>${name}</span><input data-k="${k}" type="range" min="${ranges[k][0]}" max="${ranges[k][1]}" step="${step}"><output data-suffix="${suffix}"></output></label>`
const color=(k,name)=>`<label class="line">${name}<input type="color" data-k="${k}"></label>`
const choice=(k,name,list)=>`<label class="line">${name}<select data-k="${k}">${Object.entries(list).map(([val,l])=>`<option value="${val}">${l}</option>`).join('')}</select></label>`
const toggle=(k,name)=>`<label class="line">${name}<input data-k="${k}" type="checkbox" role="switch"></label>`
const acc=(key,ic,name,content)=>`<section class="fold ${key==='tree'?'opened':''}" id="${key}"><button class="toggle" data-section="${key}">${icon(ic,17)}<span>${name}</span>${icon('ChevronDown',15)}</button><div class="props">${content}</div></section>`
const head=(ic,name,close)=>`<div class="cap">${icon(ic,20)}<h2>${name}</h2>${mini(close,close==='themes'?'ChevronLeft':'ChevronRight','收起面板')}</div>`
const swatches=['#12664c','#306c8c','#784791','#b53242','#b48d46']
const atop={top:'水晶五角星',snowflake:'冰晶雪花',heart:'水晶爱心',star:'金色星星'}
const views={free:'自由视角',orbit:'自动环绕',cinema:'电影漫游'}
const poems={0:'楷书',1:'手写花体',2:'现代黑体',3:'古典宋体'}
const spark='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="currentColor" d="M12 0C13.7 9.5 14.5 10.3 24 12C14.5 13.7 13.7 14.5 12 24C10.3 14.5 9.5 13.7 0 12C9.5 10.3 10.3 9.5 12 0Z"/></svg>'
export function makeUI(s){
  $('#ui').innerHTML=`
  <header>
    <div class="brand"><img src="${import.meta.env.BASE_URL}tree.svg" alt=""><div>星愿圣诞树<small>Christmas Wonderland</small></div></div>
    <h1><i>${spark}</i><span>Merry Christmas</span><i>${spark}</i></h1>
    <div class="tools">${btn('hide','EyeOff','隐藏界面','subtle',16)}${btn('help','CircleHelp','操作指南','round',20,true)}</div>
  </header>
  <aside id="left" class="glass panel">${head('Palette','主题风格','themes')}
    <div class="cards">${themes.map(t=>`<button class="theme" data-theme="${t.id}" style="--poster:url('${import.meta.env.BASE_URL}themes/${t.id}.webp')"><span>${t.name}</span><b>${icon('Check',12)}</b></button>`).join('')}</div>
  </aside>
  <aside id="right" class="glass panel">${head('SlidersHorizontal','个性装扮','diy')}
    <div class="sections">
      ${acc('tree','TreePine','树体设置',
        slide('height','高度')+slide('width','宽度')+slide('density','枝叶密度')+
        `<div class="line swatches">树体颜色<div>${swatches.map(c=>`<button title="${c}" data-tint="${c}" style="background:${c}"></button>`).join('')}<label title="自选颜色"><input type="color" data-k="pine" aria-label="自选树体颜色"></label></div></div>`)}
      ${acc('dust','Sparkles','星光粒子',slide('amount','数量')+slide('size','粒径')+slide('brightness','亮度')+slide('speed','运动速度')+color('particle','粒子颜色'))}
      ${acc('lighting','Lightbulb','灯光与光环',
        choice('mode','灯光模式',{wave:'呼吸波浪',spark:'星光闪烁',chase:'追逐流光',still:'常亮'})+
        color('light','灯光颜色')+slide('power','灯光亮度')+slide('frequency','闪烁频率')+slide('rings','光环圈数','')+
        choice('direction','旋转方向',{1:'顺时针','-1':'逆时针'})+slide('ringSpeed','光环速度'))}
      ${acc('ornaments','Gift','挂饰与照片',
        choice('top','树顶装饰',atop)+color('ruby','宝石与丝绒')+color('gold','贵金属')+color('silver','水晶与银饰')+
        '<p>点击或拖到树上添加，勾选控制显示</p><div class="items">'+items.map((k,i)=>`<div><button draggable="false" data-add="${k}">${icon(['Circle','Star','Gem','Bell','Ribbon','Gift'][i],16)}${names[i]}</button><input type="checkbox" aria-label="显示${names[i]}" data-check="${k}"></div>`).join('')+'</div>'+btn('photo','ImagePlus','上传照片挂饰','action'))}
      ${acc('sky','Snowflake','飘雪与环境',
        slide('snow','飘雪数量')+slide('snowSpeed','飘落速度')+slide('snowSize','雪花大小')+
        choice('setting','环境',{forest:'雪夜森林',space:'星空秘境'})+color('sky','夜空底色')+toggle('stars','璀璨星空')+toggle('north','流动极光')+color('aurora','极光颜色'))}
      ${acc('shoot','Clapperboard','镜头与旋转',
        choice('view','镜头模式',views)+slide('spin','树体转速','')+slide('angle','仰俯视角','°')+slide('zoom','缩放比例')+btn('center','Focus','镜头复位','action'))}
      ${acc('greetings','MessageCircleHeart','圣诞祝福',
        '<textarea data-k="message" maxlength="72" aria-label="祝福内容" rows="2" placeholder="写一段祝福"></textarea>'+
        choice('font','祝福字体',poems)+slide('fontSize','文字大小','px')+slide('glow','发光强度')+btn('bless','Sparkles','播放圣诞祝福','action'))}
    </div>
    <div class="ops">${btn('random','WandSparkles','随机装扮','random',16)}${mini('reset','RotateCcw','重置装扮')}${mini('save','Save','保存配置')}${mini('load','FolderOpen','加载配置')}</div>
  </aside>
  ${btn('themes','Palette','主题','side left glass')}${btn('diy','SlidersHorizontal','装扮','side right glass')}
  <nav class="glass">
    ${btn('audio','Music2','音乐','dock',22)}
    ${btn('magic','Sparkles','特效','dock',22)}
    ${btn('gesture','Hand','手势','dock',22)}
    <i></i><button data-do="wish" class="wish" title="星愿时刻">${icon('Star',21)}<span>星愿时刻</span></button><i></i>
    ${btn('lens','Clapperboard','运镜','dock',22)}
    ${btn('capture','Camera','截图','dock',22)}
    ${btn('full','Maximize','全屏','dock',22)}
  </nav>
  <div id="pop" class="glass" hidden></div>
  <div id="edit" class="glass" hidden>
    ${mini('smaller','Minus','缩小')}${mini('bigger','Plus','放大')}${mini('turn','RotateCw','旋转')}${mini('delete','Trash2','删除')}${mini('unselect','X','取消选择')}
  </div>
  <div id="camera" hidden><video playsinline muted></video><span></span>${mini('stop','X','关闭摄像头')}</div>
  <div id="drag" hidden></div>
  <input id="photo-file" type="file" accept="image/png,image/jpeg,image/webp" hidden>
  <input id="audio-file" type="file" accept="audio/*" hidden>
  <input id="state-file" type="file" accept=".json" hidden>`
  document.body.insertAdjacentHTML('beforeend',`
    <div id="greeting" hidden></div>
    <button id="restore" class="round" aria-label="显示界面" title="显示界面">${icon('Eye',19)}</button>
    <div id="overlay" hidden><article class="glass" role="dialog" aria-modal="true"></article></div>
    <button id="close-photo" class="round" title="收起照片" hidden>${icon('X')}</button>`)
  function sync(){
    $$('[data-k]').forEach(el=>{
      const k=el.dataset.k,v=s[k]
      if(el.type==='checkbox')el.checked=v
      else if(el.value!==String(v))el.value=v
      if(el.type==='range'){
        el.style.setProperty('--fill',(v-el.min)/(el.max-el.min)*100+'%')
        el.nextElementSibling.textContent=v+el.nextElementSibling.dataset.suffix
      }
    })
    $$('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.theme)===s.theme))
    $$('[data-tint]').forEach(el=>el.classList.toggle('on',el.dataset.tint===s.pine))
    $$('[data-check]').forEach(el=>el.checked=s.enabled.includes(el.dataset.check))
    $$('[data-section]').forEach(el=>el.setAttribute('aria-expanded',el.parentElement.classList.contains('opened')))
    $$('[data-view]').forEach(el=>el.classList.toggle('on',el.dataset.view===s.view))
    $('[data-do=lens]').classList.toggle('on',s.view!=='free')
  }
  let timer
  function toast(str){
    const n=$('#notice');n.textContent=str;n.classList.add('shown');clearTimeout(timer)
    timer=setTimeout(()=>n.classList.remove('shown'),2650)
  }
  function close(){
    $('#overlay').hidden=true
    $('#pop').hidden=true;$('#pop').dataset.name=''
    $$('.dock').forEach(b=>b.classList.remove('active'))
  }
  function pop(name,title,html){
    const box=$('#pop'),was=box.dataset.name;close()
    if(was===name)return
    const b=$('[data-do='+name+']')
    b.classList.add('active')
    box.dataset.name=name;box.hidden=false
    box.innerHTML=`<div class="cap"><h2>${title}</h2>${mini('close','X','关闭')}</div>${html}`
    sync()
  }
  function modal(title,content){
    close()
    const o=$('#overlay');o.hidden=false
    o.querySelector('article').innerHTML=`${mini('close','X','关闭')}<div class="emblem">${spark}</div><h2>${title}</h2>${content}`
    o.querySelector('textarea, input, .action')?.focus()
  }
  function side(id,force){
    const mobile=matchMedia('(max-width: 970px), (max-height: 610px)').matches
    if(mobile&&force!==false)document.body.classList.remove(id==='themes'?'open-diy':'open-themes')
    const cl=(mobile?'open-':'fold-')+id
    if(force===undefined)document.body.classList.toggle(cl)
    else document.body.classList.toggle(cl,mobile?force:!force)
  }
  sync()
  return {sync,toast,modal,pop,close,side,btn,mini,toggle,views}
}
