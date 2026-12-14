import {build} from 'vite'
import {cpSync, readFileSync, mkdirSync, statSync, readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Keep the local dist as-is. This compact release uses the same app and both WASM backends.
const out = '.test/direct'
const integrity={}
for(const name of ['vision_wasm_internal.wasm','vision_wasm_nosimd_internal.wasm']){
  integrity[name]='sha256-'+createHash('sha256').update(readFileSync('public/mediapipe/wasm/'+name)).digest('base64')
}
// Reserve space under the controls for the hosting provider's two links on small screens.
await build({mode:'direct',publicDir:false,build:{outDir:out},define:{__WASM_INTEGRITY__:JSON.stringify(integrity)},
  plugins:[{name:'mobile-sharing-layout',transformIndexHtml(){
    return [{tag:'style',children:'@media(max-width:940px){:root{--bottom:max(62px,env(safe-area-inset-bottom,0px))}}',injectTo:'head'}]
  }}]
})
const dest = out + '/mediapipe'
mkdirSync(dest + '/wasm',{recursive:true})
for (const name of ['tree.svg','themes']) cpSync('public/' + name,out + '/' + name,{recursive:true})
for (const suffix of ['internal','nosimd_internal']) {
  const name = 'wasm/vision_wasm_' + suffix
  cpSync('public/mediapipe/' + name + '.js',dest + '/' + name + '.js')
}
cpSync('public/mediapipe/hand_landmarker.task',dest+'/hand_landmarker.task')
const sizes = readdirSync(out,{recursive:true}).map(p=>statSync(out + '/' + p)).filter(s=>s.isFile()).map(s=>s.size)
console.log('Files:',sizes.length,'bytes:',sizes.reduce((a,b)=>a+b,0),'largest:',Math.max(...sizes))
