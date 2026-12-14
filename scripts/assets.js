import {cpSync, existsSync} from 'node:fs'
if(!existsSync('public/mediapipe/hand_landmarker.task')) throw Error('缺少 public/mediapipe/hand_landmarker.task，请检查源码包是否完整')
cpSync('node_modules/@mediapipe/tasks-vision/wasm', 'public/mediapipe/wasm',{recursive:true})
