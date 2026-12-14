import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,items,parseConfig,preset,themes} from '../src/config.js'
const read=s=>parseConfig(JSON.stringify({v:1,state:s}))
test('seven palettes round trip and preserve explicit decoration choices',()=>{
  assert.equal(themes.length,7)
  for(const {id} of themes){
    const original={...defaults(),...preset(id),rotation:.25,enabled:items.slice(2),wishes:['平安']}
    assert.deepEqual(read(original),original)
  }
})
test('invalid saved values cannot cause a missing mesh or change a default decoration type',()=>{
  const basic={a:1,y:2,scale:1,turn:0}
  const s=read({zoom:987,top:'unavailable',pine:'no',edits:{d12:{...basic,type:'other'}},
    added:[{...basic,type:'ball',size:.4,tone:'other'},{...basic,type:'photo',size:1,image:'http://example.com/'}]})
  assert.equal(s.zoom,220);assert.equal(s.top,'top')
  assert.equal(s.edits.d12.type,undefined)
  assert.equal(s.added.length,1);assert.equal(s.added[0].tone,'gold')
  assert.deepEqual(s.enabled,items)
  assert.throws(()=>parseConfig('{"v":2}'))
})
