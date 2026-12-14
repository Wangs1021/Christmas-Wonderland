import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('.test',{recursive:true})
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5246}})
await server.listen()
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const w=+(process.argv[2]||1440),h=+(process.argv[3]||900)
const p=await b.newPage({viewport:{width:w,height:h}})
let count=0
p.on('pageerror',e=>console.log(e))
p.on('console',e=>{if(count++<10)console.log(e.text())})
await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
await p.waitForTimeout(4500)
await p.screenshot({path:'.test/view'+w+'.png'})
console.log(await p.evaluate(()=>[document.querySelector('canvas').width,document.body.innerText.slice(0,120)]))
}finally{await b.close();await server.close()}
