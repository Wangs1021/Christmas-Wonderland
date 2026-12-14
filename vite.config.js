import {defineConfig} from 'vite'
export default defineConfig({
  optimizeDeps:{include:['three','gsap','lucide','@mediapipe/tasks-vision']},
  build:{rollupOptions:{output:{manualChunks(id){
    if(id.includes('three.core'))return 'three-core'
    if(id.includes('three.module'))return 'three-webgl'
    if(id.includes('/gsap/'))return 'motion'
  }}}}
})
