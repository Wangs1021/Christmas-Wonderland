import {makeScene} from './scene.js'
import {defaults} from './config.js'
import {createMusic} from './music.js'
import {control} from './control.js'
import './style.css'
const s=defaults()
let ui
const music=createMusic({onEnd:()=>ui?.playUI()})
const canvas=document.querySelector('#stage')
try{
  const app=makeScene(canvas,s,music)
  ui=control(app,s,music)
}catch(error){
  console.error(error)
  document.querySelector('#notice').className='shown'
  document.querySelector('#notice').textContent='三维场景未能启动，请使用启用硬件加速和 WebGL 2 的浏览器。'
}
