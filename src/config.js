export const themes = [
  // name, pine, gold, jewel, silver, particles, light, sky, aurora and ice
  ['皇家翡翠','#12664c','#f9b84d','#c50925','#ece3c9','#ffcd70','#ffb74e','#050f1d','#229889','#86bace'],
  ['冰雪奇缘','#68afca','#d4f4ff','#62b4ec','#ffffff','#9edfff','#abe3ff','#091733','#538ce8','#c0edff'],
  ['浪漫星河','#a65283','#ffae87','#ed497c','#eedbfa','#ffb0e5','#ff8da9','#1f0b29','#b75cbd','#f4bcdc'],
  ['赛博圣诞','#29349c','#23f4ff','#fb1deb','#796eff','#9b85ff','#27dafa','#060520','#6220e5','#45dfff'],
  ['暗夜鎏金','#45412d','#ffba3a','#986413','#fff0a0','#ffca63','#ffb343','#010102','#7c5526','#f2ba6d'],
  ['经典圣诞','#1e6927','#ffb338','#ed0a14','#fffbd4','#ffae54','#ff9033','#190710','#b12d31','#ffc889'],
  ['宇宙星辰','#3d3199','#9b9cff','#b766ff','#a3fffd','#97afff','#dd98ff','#070625','#552aac','#679fff']
].map(([name,pine,gold,ruby,silver,particle,light,sky,aurora,ice],id)=>({id,name,pine,gold,ruby,silver,particle,light,sky,aurora,ice}))
export const keys=['pine','gold','ruby','silver','particle','light','sky','aurora','ice']
export const items=['ball','star','gem','bell','bow','gift']
export const names=['彩球','星星','水晶','铃铛','蝴蝶结','礼盒']
export const fonts=['"STKaiti","KaiTi",serif','"Great Vibes","STKaiti",cursive','"Microsoft YaHei",sans-serif','"SimSun",serif']
export function preset(theme) {
  const t=themes[theme]
  return {theme,...Object.fromEntries(keys.map(k=>[k,t[k]])),top:['top','snowflake','heart','star','top','top','star'][theme],
    snow:[72,140,56,20,18,108,0][theme],rings:[3,3,3,4,3,3,5][theme],stars:true,north:theme!==4,
    mode:theme===3?'chase':'wave',setting:theme===6||theme===4?'space':'forest'}
}
export const defaults=()=>({...preset(0),height:100,width:100,density:100,amount:100,size:100,brightness:100,speed:100,
  power:100,frequency:100,snowSpeed:100,snowSize:100,ringSpeed:24,direction:1,spin:0,angle:5,zoom:100,view:'free',
  message:'愿你岁岁平安，所愿皆成真',font:0,fontSize:44,glow:65,enabled:items.slice(),edits:{},added:[],wishes:[],beat:true})
export const ranges={
  height:[70,125],width:[65,140],density:[50,150],amount:[0,150],size:[30,200],brightness:[0,180],speed:[0,220],
  power:[0,200],frequency:[0,220],snow:[0,200],snowSpeed:[0,240],snowSize:[25,200],rings:[0,6],ringSpeed:[0,150],
  spin:[-60,60],angle:[-4,40],zoom:[55,220],fontSize:[18,90],glow:[0,100],font:[0,3],theme:[0,6]
}
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export function rng(seed=123){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export const radius=y=>2.96*Math.pow(Math.max(0,(8-y)/7.28),.88)

const choices={
  direction:[1,-1],mode:['wave','chase','spark','still'],top:['top','heart','star','snowflake'],
  view:['free','cinema','orbit'],setting:['forest','space']
}
export function parseConfig(raw){
  const input=JSON.parse(raw),base=defaults()
  if(input?.v!==1||!input.state||typeof input.state!=='object'||Array.isArray(input.state))throw Error('配置格式错误')
  const s=input.state
  for(const k in base){
    if(typeof base[k]!==typeof s[k])continue
    if(ranges[k])base[k]=clamp(Math.round(s[k]),...ranges[k])
    else if(choices[k]){if(choices[k].includes(s[k]))base[k]=s[k]}
    else if(keys.includes(k)){if(/^#[a-f0-9]{6}$/i.test(s[k]))base[k]=s[k]}
    else if(typeof base[k]!=='object')base[k]=s[k]
  }
  base.message=base.message.slice(0,72)
  base.rotation=Number.isFinite(s.rotation)?s.rotation%(2*Math.PI):0
  if(Array.isArray(s.enabled))base.enabled=items.filter(k=>s.enabled.includes(k))
  const valid=o=>o&&['y','a','scale','turn'].every(k=>Number.isFinite(o[k]))
  const transform=o=>({
    y:clamp(o.y,0,7.55),a:o.a%(2*Math.PI),scale:clamp(o.scale,.4,2.5),turn:o.turn%(2*Math.PI),
    ground:Number.isFinite(o.ground)?clamp(o.ground,0,4):0,hidden:o.hidden===true
  })
  for(const [id,o] of Object.entries(s.edits||{})){
    if(/^d\d{1,3}$/.test(id)&&valid(o))base.edits[id]=transform(o)
  }
  for(const o of (s.added||[]).slice(0,100)){
    if(!valid(o)||!Number.isFinite(o.size))continue
    const photo=o.type==='photo'&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(o.image)
    if(!items.includes(o.type)&&!photo)continue
    const id='uload'+base.added.length
    const tone=['pine','ruby','gold','silver'].includes(o.tone)?o.tone:'gold'
    base.added.push({...transform(o),id,type:o.type,tone,size:clamp(o.size,.1,1.4),image:photo?o.image:undefined})
  }
  base.wishes=(s.wishes||[]).filter(w=>typeof w==='string').slice(-20).map(w=>w.slice(0,36))
  return base
}
