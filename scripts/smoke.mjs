import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('.test',{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:5258}})
const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome',headless:true,
  args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const p=await b.newPage({viewport:{width:1280,height:800}})
p.setDefaultTimeout(7000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
p.on('console',e=>{if(e.type()==='error'&&e.text()!=='INFO: Created TensorFlow Lite XNNPACK delegate for CPU.')errors.push(e.text());console.log(e.text().slice(0,600))})
p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url())})
const act=id=>p.click('[data-do="'+id+'"]:visible')
const img=name=>p.screenshot({path:'.test/'+name+'.png'})
const wait=ms=>p.waitForTimeout(ms)
const pane=name=>p.click('[data-section="'+name+'"]')
const save=async()=>{await act('save');return p.evaluate(()=>JSON.parse(localStorage.getItem('ChristmasWonderland.v1')).state)}
const shot=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),act('capture')]);assert.match(d.suggestedFilename(),/\.png$/)}
try{
  await p.goto(server.resolvedUrls.local[0])
  await wait(3700)
  await img('default')
  console.log('draw FPS',await p.evaluate(async()=>{
    let count=0;const start=performance.now()
    while(performance.now()-start<1500){await new Promise(requestAnimationFrame);count++}
    return [count*1000/(performance.now()-start),document.querySelector('canvas').width]
  }))
  await p.mouse.move(400,350);await p.mouse.down();await p.mouse.move(525,379,{steps:7});await p.mouse.up()
  await p.mouse.wheel(0,-130);await wait(300)
  const moved=await save();assert.ok(moved.zoom>100&&moved.angle>5)
  await act('lens');await p.click('#pop [data-do=center]');await act('close')
  await act('audio');await act('play');await wait(340);await act('mute');await act('mute');await act('play');await act('close')
  for(const id of [1,2,3,4,5,6]){
    await p.click('[data-theme="'+id+'"]');await wait(1250)
    assert.equal((await save()).theme,id)
    await img('theme'+id)
  }
  console.log('themes okay')
  await act('reset')
  await pane('ornaments')
  await wait(400);await img('ornaments')
  const rect=await p.locator('[data-add=star]').boundingBox()
  await p.mouse.move(rect.x+10,rect.y+8);await p.mouse.down()
  await p.mouse.move(620,379,{steps:5});await p.mouse.up()
  await act('bigger');await act('turn')
  const saved=await save()
  assert.equal(saved.added.length,1);assert.ok(saved.added[0].scale>1)
  await act('delete');await act('load');await act('local')
  assert.equal((await save()).added.length,1)
  await p.setInputFiles('#photo-file','public/themes/3.webp');await wait(600)
  assert.equal((await save()).added.length,2)
  await img('photo');await p.mouse.click(640,400);await wait(1500)
  await img('photo-large')
  assert.ok(await p.isVisible('#close-photo'));await p.click('#close-photo')
  await wait(1050)
  await act('hide');await p.keyboard.press('h');await shot()
  await act('full');await wait(300);await act('full')
  await p.mouse.dblclick(520,380);await wait(1470);await img('disperse');await wait(2230)
  await act('lens');await p.click('[data-view=cinema]')
  await wait(550);await act('lens');await p.click('#pop [data-do=center]');await act('close')
  await act('wish');await p.fill('#wish','陪你看一场初雪');await act('grant');await wait(970)
  await img('wishing')
  await wait(3950)
  assert.deepEqual((await save()).wishes,['陪你看一场初雪'])
  await act('magic');await act('bless');await wait(6550)
  await img('blessing')
  assert.ok(await p.isVisible('#greeting'))
  await wait(5000)
  await act('gesture');await act('start')
  await p.waitForFunction(()=>document.querySelector('#camera span').innerText.includes('放入')||document.querySelector('#camera').hidden)
  assert.ok(await p.isVisible('#camera'));await act('stop')
  console.log('input and effects okay')
  await p.setViewportSize({width:390,height:844})
  await wait(510);await act('themes');await p.click('[data-theme="1"]')
  await wait(1350);await img('mobile')
  await act('diy');await pane('dust');await wait(380);await img('mobile-diy')
  await p.locator('#dust input').first().fill('53')
  assert.equal((await save()).amount,53)
  assert.deepEqual(errors,[])
  console.log('PASS')
}catch(error){await img('error');throw error}
finally{await b.close();server.httpServer.close()}
