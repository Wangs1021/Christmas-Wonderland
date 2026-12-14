import test from 'node:test'
import assert from 'node:assert/strict'
import { createGestureTracker } from '../src/hands.js'

// Synthetic 21-point MediaPipe hand, facing the camera. The coordinates
// below use the image height as the unit, so tests can vary the aspect ratio.
function hand(x, pose = 'open', side = 1) {
  const points = [{ x, y: 0.8 }]
  const add = (dx, y) => points.push({ x: x + dx * side, y })
  add(0.07, 0.72)
  add(0.14, 0.67)
  add(0.19, 0.61)
  add(0.22, 0.57)
  for (let i = 0; i < 4; i++) {
    const dx = 0.09 - i * 0.06
    const curled = pose === 'fist' || (pose === 'point' && i > 0)
    const joints = curled ? [0.60, 0.57, 0.60, 0.64] : [0.60, 0.51, 0.45, 0.40]
    joints.forEach((y) => add(dx, y))
  }
  if (pose === 'fist') points[4] = { x: x + 0.09, y: 0.67 }
  if (pose === 'pinch') points[4] = { x: x + 0.11, y: 0.41 }
  if (pose === 'heart') {
    points[4] = { x: 0.5, y: 0.59 }
    points[8] = { x: 0.5, y: 0.4 }
  }
  return points
}

function replay(callbacks, aspect = 1) {
  let time = 0
  const tracker = createGestureTracker(callbacks)
  return (hands, frames = 1) => {
    const landmarks = hands.map((h) => h.map(({ x, y }) => ({ x: x / aspect, y })))
    for (let i = 0; i < frames; i++) tracker.update(landmarks, aspect, time += 80)
  }
}

test('a moving palm rotates, held open and closed poses fire once each', () => {
  const poses = [], rotations = []
  const send = replay({
    onSpread: () => poses.push('spread'),
    onFist: () => poses.push('fist'),
    onRotate: (delta) => rotations.push(delta),
  })
  for (let i = 0; i < 10; i++) send([hand(0.75 - i * 0.055)])
  assert.ok(rotations.length > 0 && rotations.every((dx) => dx > 0))
  assert.deepEqual(poses, [])
  send([hand(0.25)], 15)
  send([hand(0.25, 'fist')], 3)
  assert.deepEqual(poses, ['spread'])
  send([hand(0.25, 'fist')], 12)
  assert.deepEqual(poses, ['spread', 'fist'])
})

test('single finger coordinates follow a mirrored wide video', () => {
  let pointer
  const aspect = 16 / 9
  const send = replay({ onPoint: (x, y) => { pointer = [x, y] } }, aspect)
  send([hand(0.4, 'point')])
  assert.ok(Math.abs(pointer[0] - (1 - 0.49 / aspect)) < 1e-6)
  assert.equal(pointer[1], 0.4)
})

test('pinches tolerate a missing frame, then release on loss or pose change', () => {
  const phases = []
  const send = replay({ onPinch: (x, y, phase) => phases.push(phase) }, 4 / 3)
  send([hand(0.35, 'pinch')], 2)
  send([])
  send([hand(0.4, 'pinch')])
  send([], 5)
  send([hand(0.4, 'pinch')], 2)
  send([hand(0.4, 'point')])
  assert.deepEqual(phases, ['start', 'move', 'end', 'start', 'end'])
})

test('two-hand zoom ignores hand ordering and yields to a heart pose', () => {
  const zoom = []
  let hearts = 0
  const send = replay({
    onZoom: (factor) => zoom.push(factor),
    onHeart: () => hearts++,
  })
  send([hand(0.3), hand(0.7, 'open', -1)])
  send([hand(0.7, 'open', -1), hand(0.3)])
  assert.equal(zoom.length, 0)
  send([hand(0.2), hand(0.8, 'open', -1)])
  send([hand(0.38), hand(0.62, 'open', -1)])
  assert.ok(zoom[0] > 1 && zoom[1] < 1)
  send([hand(0.3, 'heart'), hand(0.7, 'heart', -1)], 30)
  assert.equal(zoom.length, 2)
  assert.equal(hearts, 1)
})
