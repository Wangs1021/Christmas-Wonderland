// Keep pose interpretation separate from the camera so recordings of landmarks
// (or synthetic landmarks in tests) can be replayed without requesting access.
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x))
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const center = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const noop = () => {}

function measure(landmarks, aspect) {
  // MediaPipe normalizes x and y separately. Restore a common unit for
  // distance tests and mirror x only once, to match the selfie preview.
  const p = landmarks.map(({ x, y }) => ({ x: (1 - x) * aspect, y }))
  const palm = center(p[0], p[9])
  const size = Math.max(0.025, dist(p[5], p[17]), dist(p[0], p[9]) * 0.9)
  const fingers = [8, 12, 16, 20].map((tip) =>
    dist(p[tip], p[0]) > dist(p[tip - 2], p[0]) + size * 0.14 &&
    dist(p[tip], p[tip - 3]) > 0.78 * (
      dist(p[tip - 3], p[tip - 2]) + dist(p[tip - 2], p[tip - 1]) +
      dist(p[tip - 1], p[tip])
    )
  )
  const extended = fingers.filter(Boolean).length
  return {
    palm, size, index: p[8], thumb: p[4],
    pointing: fingers[0] && extended === 1,
    open: extended === 4 && dist(p[4], p[9]) > 0.78 * size,
    fist: !extended && dist(p[8], palm) < 0.95 * size,
    gap: dist(p[4], p[8]) / size,
    canPinch: extended > 0 || dist(p[8], palm) > 0.94 * size,
  }
}

function heart(a, b) {
  const size = (a.size + b.size) / 2
  const index = center(a.index, b.index)
  const thumb = center(a.thumb, b.thumb)
  return dist(a.index, b.index) < size * 0.68 &&
    dist(a.thumb, b.thumb) < size * 0.68 &&
    thumb.y - index.y > size * 0.42 &&
    Math.abs(index.x - thumb.x) < size * 0.95 &&
    Math.abs(a.palm.x - b.palm.x) > size * 0.95
}

export function createGestureTracker({
  onStatus = noop, onRotate = noop, onZoom = noop, onPoint = noop,
  onPinch = noop, onSpread = noop, onFist = noop, onHeart = noop,
} = {}) {
  let pose = '', since = 0, lastSeen = -Infinity, fired = false
  let lastX = null, spacing = 0, cursor = null, holding = false
  let lastHeart = -Infinity, lastMessage = '', stillX = 0

  function status(message) {
    if (message !== lastMessage) onStatus(message)
    lastMessage = message
  }
  function change(next, now) {
    if (pose === next) return
    if (holding) onPinch(cursor.x, cursor.y, 'end')
    cursor = null
    holding = fired = false
    since = now
    pose = next
  }
  function follow(target, aspect) {
    const x = clamp(target.x / aspect)
    const y = clamp(target.y)
    if (!cursor) cursor = { x, y }
    cursor.x += (x - cursor.x) * 0.48
    cursor.y += (y - cursor.y) * 0.48
  }
  function clear() {
    change('', 0)
    spacing = 0
    lastX = null
  }
  function update(landmarks, aspect, now) {
    if (!landmarks.length) {
      // Ignore a few missed frames without dropping a held ornament.
      if (now - lastSeen > 230) {
        clear()
        status('请将手放入画面')
      }
      return
    }
    lastSeen = now
    const [a, b] = landmarks.map((hand) => measure(hand, aspect))
    if (b) {
      lastX = null
      if (heart(a, b)) {
        change('heart', now)
        spacing = 0
        status('双手比心')
        if (!fired && now - since > 240 && now - lastHeart > 1800) {
          fired = true
          lastHeart = now
          onHeart()
        }
        return
      }
      change('zoom', now)
      status('双手缩放')
      const d = Math.max(0.12, dist(a.palm, b.palm))
      if (!spacing) spacing = d
      const factor = clamp((d / spacing) ** 0.42, 0.88, 1.14)
      if (Math.abs(factor - 1) > 0.009) {
        onZoom(factor)
        spacing *= factor
      }
      return
    }
    spacing = 0
    const x = a.palm.x / aspect
    if (a.canPinch && a.gap < (holding ? 0.43 : 0.26)) {
      change('pinch', now)
      lastX = null
      follow(center(a.index, a.thumb), aspect)
      if (now - since >= 65) {
        onPinch(cursor.x, cursor.y, holding ? 'move' : 'start')
        holding = true
        status('捏合移动')
      }
      return
    }
    if (a.pointing) {
      change('point', now)
      lastX = null
      follow(a.index, aspect)
      onPoint(cursor.x, cursor.y)
      status('指尖引导')
      return
    }
    if (a.fist) {
      change('fist', now)
      lastX = null
      status('握拳聚合')
      if (!fired && now - since > 250) {
        fired = true
        onFist()
      }
      return
    }

    if (pose !== 'palm') stillX = x
    change(a.open ? 'palm' : 'rotate', now)
    if (lastX === null) lastX = x
    const dx = x - lastX
    if (Math.abs(dx) > 0.006) {
      lastX += dx * 0.57
      if (Math.abs(dx) < 0.25) onRotate(dx * 3)
    }
    if (Math.abs(x - stillX) > 0.045) {
      stillX = x
      since = now
    }
    // Holding an open palm is distinct from swiping one across the picture.
    if (a.open && !fired && now - since > 550) {
      fired = true
      onSpread()
    }
    status(!a.open || Math.abs(dx) > 0.025 ? '挥手旋转' :
      fired ? '星光散开' : '保持张掌')
  }
  return { update, clear }
}

export function createHands(callbacks = {}) {
  const status = callbacks.onStatus || noop
  let current = null

  function stop() {
    const run = current
    if (!run) return
    current = null
    cancelAnimationFrame(run.frame)
    window.removeEventListener('pagehide', stop)
    run.stream?.getTracks().forEach((track) => track.stop())
    if (run.video.srcObject === run.stream) {
      run.video.pause()
      run.video.srcObject = null
    }
    run.detector?.close()
    run.tracker.clear()
    status('手势已关闭')
  }

  async function start(video) {
    if (current) return
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('请在 HTTPS 或 localhost 中开启摄像头')
    }
    const run = { video, tracker: createGestureTracker(callbacks) }
    current = run
    window.addEventListener('pagehide', stop)
    try {
      status('等待摄像头授权')
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 },
        },
      })
      if (current !== run) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      run.stream = stream
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (current === run) stop()
      }, { once: true })
      video.muted = video.playsInline = true
      video.srcObject = stream
      await video.play()
      if (current !== run) return
      status('加载本地手势模型')
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
      const root = import.meta.env.BASE_URL + 'mediapipe/'
      const vision = await FilesetResolver.forVisionTasks(root + 'wasm')
      if (current !== run) return
      let blobURL
      if (import.meta.env.MODE === 'direct') {
        // Static hosting does not accept executables. Only fetch the matching npm
        // runtime after consent. The model and the user's video stay in the browser.
        const binary = vision.wasmBinaryPath.split('/').pop()
        const file = await fetch('https://unpkg.com/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm/' + binary, {
          integrity: __WASM_INTEGRITY__[binary], referrerPolicy:'no-referrer', credentials:'omit'
        })
        if (!file.ok) throw Error('MediaPipe runtime HTTP ' + file.status)
        const wasm = await file.blob()
        if (current !== run) return
        blobURL = URL.createObjectURL(wasm)
        vision.wasmBinaryPath = blobURL
      }
      let detector
      try {
        detector = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: root + 'hand_landmarker.task', delegate: 'CPU' },
          runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.53, minTrackingConfidence: 0.52,
        })
      } finally {
        if (blobURL) URL.revokeObjectURL(blobURL)
      }
      if (current !== run) {
        detector.close()
        return
      }
      run.detector = detector
      let previous = -Infinity, videoTime = -1
      function tick(now) {
        if (current !== run) return
        if (now - previous >= 65 && video.readyState >= 2 && video.currentTime !== videoTime) {
          previous = now
          videoTime = video.currentTime
          try {
            const result = detector.detectForVideo(video, now)
            run.tracker.update(result.landmarks, video.videoWidth / video.videoHeight, now)
          } catch (error) {
            stop()
            console.error('HandLandmarker', error)
            status('识别中断，请重新开启')
            return
          }
        }
        if (current === run) run.frame = requestAnimationFrame(tick)
      }
      status('请将手放入画面')
      run.frame = requestAnimationFrame(tick)
    } catch (error) {
      if (current !== run) return
      stop()
      const reasons = {
        NotAllowedError: '摄像头未获授权，可继续使用鼠标或触屏',
        NotFoundError: '未找到摄像头',
        NotReadableError: '摄像头正被占用或无法启动',
      }
      throw new Error(reasons[error.name] || '手势启动失败，请检查本地模型和摄像头', { cause: error })
    }
  }
  return { start, stop, get active() { return current !== null } }
}
