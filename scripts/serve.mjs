import http from 'node:http'
import {existsSync,readFile} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve,sep,extname} from 'node:path'
import {execFile} from 'node:child_process'

// Standalone local preview, usable without node_modules.
const root=fileURLToPath(new URL('../dist/',import.meta.url))
if(!existsSync(join(root,'index.html'))){
  console.error('dist/index.html missing. Run npm ci and npm run build first.')
  process.exit(1)
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2',
  '.wasm':'application/wasm','.task':'application/octet-stream'}
const server=http.createServer((req,res)=>{
  const name=req.url.split('?')[0]
  const path=resolve(root,name==='/'?'index.html':'.'+name)
  if(!path.startsWith(resolve(root)+sep)||!mime[extname(path)]||!['GET','HEAD'].includes(req.method)){
    res.writeHead(404).end();return
  }
  readFile(path,(err,data)=>{
    if(err){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Content-Length':data.length,'Cache-Control':'no-cache',
      'X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(self), microphone=()'})
    res.end(req.method==='HEAD'?undefined:data)
  })
})
let port=Number(process.env.PORT||4173)
const first=port
server.on('error',error=>{
  if(error.code==='EADDRINUSE'&&port<first+10){server.listen(++port,'127.0.0.1');return}
  console.error(error.message);process.exitCode=1
})
server.on('listening',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/'
  console.log('Christmas Wonderland   '+url+'\nPress Ctrl+C to stop.')
  if(process.argv.includes('--open')&&process.platform==='win32'){
    execFile('cmd.exe',['/d','/c','start','',url],{windowsHide:true},err=>{if(err)console.log('Open '+url+' in your browser.')})
  }
})
server.listen(port,'127.0.0.1')
