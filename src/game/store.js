import { reactive, computed, ref } from 'vue'
import { WEAPONS, SCENES, MOVEMENT_PATTERNS, AI_PROFILES, AI_NAMES, GAME_MODES, RING_THRESHOLDS, BREATHING_CONFIG } from './config.js'
import { calculateBreathingOffset, calculateSwayOffset, calculateBulletDeviation, calculateLeadOffset, calculatePelletOffset } from './physics.js'
import { createAIPlayer, updateAI, resetAI } from './ai.js'
import { createMatch, updateMatch, endMatch } from './online.js'

const state = reactive({
  screen: 'menu',
  selectedWeapon: 'rifle',
  selectedScene: 'outdoor',
  selectedMode: 'free',
  selectedPattern: 'constant',
  gameActive: false,
  isPaused: false,
  score: 0,
  hits: 0,
  shots: 0,
  level: 1,
  ammo: 30,
  isReloading: false,
  reloadProgress: 0,
  containerWidth: 1200,
  containerHeight: 700,
  mouseX: 600,
  mouseY: 350,
  crosshairX: 600,
  crosshairY: 350,
  breathOffsetX: 0,
  breathOffsetY: 0,
  swayOffsetX: 0,
  swayOffsetY: 0,
  isShooting: false,
  showMuzzleFlash: false,
  isHoldingBreath: false,
  breathHoldStart: 0,
  breathSteadiness: 0,
  fatigueLevel: 0,
  windOffset: 0,
  windChangeTimer: 0,
  targets: [],
  bulletHoles: [],
  hitPopups: [],
  showLevelUp: false,
  holeIdCounter: 0,
  popupIdCounter: 0,
  matchTimer: 0,
  matchDuration: 60,
  matchmaking: false,
  matchCountdown: 0,
  matchCountdownActive: false,
  matchStarted: false,
  aiPlayers: [],
  matchResults: null,
  showTrajectory: false,
  showHitZones: false,
  trainingSpeed: 3,
  trainingPatternIndex: 0
})

let lastTime = 0
let animationId = null
let autoFireTimer = null
let isAutoFiring = false
let mouseDown = false

const weapon = computed(() => WEAPONS[state.selectedWeapon])
const scene = computed(() => SCENES[state.selectedScene])
const mode = computed(() => GAME_MODES[state.selectedMode])
const pattern = computed(() => MOVEMENT_PATTERNS[state.selectedPattern])

const accuracy = computed(() => {
  if (state.shots === 0) return 0
  return Math.round((state.hits / state.shots) * 100)
})

const maxAmmo = computed(() => weapon.value.magazineSize)

const gunX = computed(() => state.containerWidth / 2)
const gunY = computed(() => state.containerHeight - 90)

const gunAngle = computed(() => {
  const dx = state.crosshairX - gunX.value
  const dy = state.crosshairY - gunY.value
  let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90
  return Math.max(-50, Math.min(50, angle))
})

const totalSwayX = computed(() => {
  const weaponSway = weapon.value.swayMultiplier
  return (state.breathOffsetX + state.swayOffsetX) * weaponSway
})

const totalSwayY = computed(() => {
  const weaponSway = weapon.value.swayMultiplier
  return (state.breathOffsetY + state.swayOffsetY) * weaponSway
})

const leadOffsets = computed(() => {
  return state.targets.map(t => {
    if (!t.isVisible) return 0
    return calculateLeadOffset(t, gunX.value, gunY.value, weapon.value.bulletSpeed)
  })
})

function createTarget(id, overrides = {}) {
  const sceneData = scene.value
  const patternType = overrides.pattern || state.selectedPattern
  const speed = overrides.speed || sceneData.baseSpeed
  const targetY = Math.round(state.containerHeight * sceneData.targetDistance) + (overrides.yOffset || 0)
  return {
    id,
    x: 200 + Math.random() * 300,
    y: targetY,
    trackY: targetY,
    direction: Math.random() > 0.5 ? 1 : -1,
    speed,
    baseSpeed: speed,
    radius: overrides.radius || sceneData.targetSize,
    pattern: patternType,
    isHit: false,
    hitFlash: 0,
    isVisible: true,
    opacity: 1,
    zigzagTimer: 0,
    zigzagNextChange: 1500 + Math.random() * 1500,
    flashTimer: 0,
    flashNextMove: 2500 + Math.random() * 1500,
    varPhase: Math.random() * Math.PI * 2,
    currentSpeed: speed,
    ...overrides
  }
}

function initTargets() {
  state.targets = []
  const sceneData = scene.value
  for (let i = 0; i < sceneData.targetCount; i++) {
    const yOffset = sceneData.targetCount > 1 ? (i === 0 ? -50 : 50) : 0
    const patterns = Object.keys(MOVEMENT_PATTERNS)
    const pat = state.selectedMode === 'training'
      ? state.selectedPattern
      : patterns[i % patterns.length]
    state.targets.push(createTarget(i, {
      yOffset,
      pattern: pat,
      x: 200 + i * 300 + Math.random() * 200
    }))
  }
}

function updateTargetMovement(target, delta, time) {
  if (!target.isVisible) {
    if (target.pattern === 'flash') {
      target.flashTimer += delta * 16.67
      if (target.flashTimer >= target.flashNextMove) {
        target.isVisible = true
        target.opacity = 0
        target.flashTimer = 0
        target.flashNextMove = 2000 + Math.random() * 2000
        target.x = 100 + Math.random() * (state.containerWidth - 200)
      }
    }
    return
  }

  const speed = target.speed
  const margin = target.radius + 40

  switch (target.pattern) {
    case 'constant':
      target.currentSpeed = speed
      target.x += speed * target.direction * delta
      break

    case 'variable':
      target.varPhase += delta * 0.03
      const speedMod = 0.4 + 0.6 * Math.abs(Math.sin(target.varPhase))
      target.currentSpeed = speed * speedMod
      target.x += speed * target.direction * speedMod * delta
      break

    case 'flash':
      target.flashTimer += delta * 16.67
      if (target.opacity < 1) {
        target.opacity = Math.min(1, target.opacity + delta * 0.08)
      }
      if (target.flashTimer >= target.flashNextMove) {
        target.isVisible = false
        target.opacity = 0
        target.flashTimer = 0
        target.flashNextMove = 1800 + Math.random() * 1200
        return
      }
      target.currentSpeed = speed * 0.3
      target.x += speed * 0.3 * target.direction * delta
      break

    case 'zigzag':
      target.zigzagTimer += delta * 16.67
      if (target.zigzagTimer >= target.zigzagNextChange) {
        target.direction *= -1
        target.zigzagTimer = 0
        target.zigzagNextChange = 800 + Math.random() * 2000
        target.speed = target.baseSpeed * (0.7 + Math.random() * 0.6)
      }
      target.currentSpeed = target.speed
      target.x += target.speed * target.direction * delta
      break
  }

  if (target.x >= state.containerWidth - margin) {
    target.x = state.containerWidth - margin
    target.direction = -1
  } else if (target.x <= margin) {
    target.x = margin
    target.direction = 1
  }

  target.y = target.trackY + Math.sin(time / 500 + target.id * 1.5) * 6
}

function checkHit(shootX, shootY, pelletIndex = 0, totalPellets = 1, pelletSpread = 0) {
  const weaponData = weapon.value
  const deviation = calculateBulletDeviation(weaponData, totalSwayX.value, totalSwayY.value)

  const pelletOffset = totalPellets > 1
    ? calculatePelletOffset(pelletIndex, totalPellets, pelletSpread)
    : { x: 0, y: 0 }

  const actualX = shootX + deviation.x + state.windOffset + pelletOffset.x
  const actualY = shootY + deviation.y + pelletOffset.y

  let bestRing = 0
  let bestTarget = null

  for (let i = 0; i < state.targets.length; i++) {
    const t = state.targets[i]
    if (!t.isVisible) continue

    const dx = actualX - gunX.value
    const dy = actualY - gunY.value
    const bulletDist = Math.sqrt(dx * dx + dy * dy)
    const flyTime = bulletDist / weaponData.bulletSpeed
    const predictedX = t.x + (t.currentSpeed || t.speed) * 60 * flyTime * t.direction
    const predictedY = t.y

    const hitDx = actualX - predictedX
    const hitDy = actualY - predictedY
    const distance = Math.sqrt(hitDx * hitDx + hitDy * hitDy)

    for (const threshold of RING_THRESHOLDS) {
      if (distance <= t.radius * threshold.max) {
        if (threshold.ring > bestRing) {
          bestRing = threshold.ring
          bestTarget = t
        }
        break
      }
    }
  }

  const hitRing = bestRing

  if (hitRing > 0 && bestTarget) {
    if (totalPellets <= 1) {
      state.hits++
    }
    const pts = hitRing * weaponData.damage
    if (totalPellets <= 1) {
      state.score += pts
    }
    bestTarget.isHit = true
    bestTarget.hitFlash = 1
    setTimeout(() => {
      bestTarget.isHit = false
      bestTarget.hitFlash = 0
    }, 200)

    const ringInfo = RING_THRESHOLDS.find(r => r.ring === hitRing)
    addHitPopup(actualX, actualY, ringInfo)

    if (totalPellets <= 1 && state.hits > 0 && state.hits % 5 === 0) {
      levelUp()
    }
  }

  addBulletHole(actualX, actualY, hitRing)

  return { ring: hitRing, actualX, actualY }
}

function addHitPopup(x, y, ringInfo) {
  const id = state.popupIdCounter++
  const pts = ringInfo.ring * weapon.value.damage
  state.hitPopups.push({
    id,
    x,
    y: y - 60,
    ring: ringInfo.ring,
    text: `${ringInfo.label} +${pts}`,
    cls: ringInfo.cls,
    time: 0
  })
  setTimeout(() => {
    const idx = state.hitPopups.findIndex(p => p.id === id)
    if (idx > -1) state.hitPopups.splice(idx, 1)
  }, 800)
}

function addBulletHole(x, y, ring) {
  const id = state.holeIdCounter++
  state.bulletHoles.push({ id, x, y, ring })
  setTimeout(() => {
    const idx = state.bulletHoles.findIndex(h => h.id === id)
    if (idx > -1) state.bulletHoles.splice(idx, 1)
  }, 4000)
}

function levelUp() {
  state.level++
  state.targets.forEach(t => {
    t.speed = Math.min(t.speed + 0.5, 10)
    t.baseSpeed = Math.min(t.baseSpeed + 0.5, 10)
  })
  state.showLevelUp = true
  setTimeout(() => { state.showLevelUp = false }, 2000)
}

function startReload() {
  if (state.isReloading || state.ammo === maxAmmo.value) return
  state.isReloading = true
  state.reloadProgress = 0
  const duration = weapon.value.reloadTime
  const startTime = performance.now()
  const animate = (now) => {
    const elapsed = now - startTime
    state.reloadProgress = Math.min((elapsed / duration) * 100, 100)
    if (elapsed < duration) {
      requestAnimationFrame(animate)
    } else {
      state.ammo = maxAmmo.value
      state.isReloading = false
      state.reloadProgress = 0
    }
  }
  requestAnimationFrame(animate)
}

function fire() {
  if (!state.gameActive || state.isPaused || state.isReloading) return
  if (state.ammo <= 0) {
    startReload()
    return
  }
  state.shots++
  state.ammo--
  state.isShooting = true
  state.showMuzzleFlash = true
  setTimeout(() => {
    state.isShooting = false
    state.showMuzzleFlash = false
  }, 80)

  const weaponData = weapon.value
  const pellets = weapon.value.pellets || 1
  const pelletSpread = 28

  if (pellets === 1) {
    checkHit(state.crosshairX, state.crosshairY, 0, 1, 0)
  } else {
    let hitCount = 0
    let totalScore = 0
    for (let i = 0; i < pellets; i++) {
      const result = checkHit(state.crosshairX, state.crosshairY, i, pellets, pelletSpread)
      if (result.ring > 0) {
        hitCount++
        totalScore += result.ring * weaponData.damage
      }
    }
    if (hitCount > 0) {
      state.hits++
      state.score += totalScore
      if (state.hits > 0 && state.hits % 5 === 0) {
        levelUp()
      }
    }
  }
}

function startAutoFire() {
  if (!weapon.value.auto) return
  isAutoFiring = true
  const doFire = () => {
    if (!isAutoFiring || !mouseDown) return
    fire()
    autoFireTimer = setTimeout(doFire, weapon.value.fireRate)
  }
  autoFireTimer = setTimeout(doFire, weapon.value.fireRate)
}

function stopAutoFire() {
  isAutoFiring = false
  if (autoFireTimer) {
    clearTimeout(autoFireTimer)
    autoFireTimer = null
  }
}

function onMouseMove(e, container) {
  if (!state.gameActive || state.isPaused) return
  const rect = container.getBoundingClientRect()
  state.mouseX = e.clientX - rect.left
  state.mouseY = e.clientY - rect.top
}

function onMouseDown(e, container) {
  if (!state.gameActive || state.isPaused) return
  mouseDown = true
  const rect = container.getBoundingClientRect()
  state.mouseX = e.clientX - rect.left
  state.mouseY = e.clientY - rect.top
  fire()
  if (weapon.value.auto) startAutoFire()
}

function onMouseUp() {
  mouseDown = false
  stopAutoFire()
}

function updateWind(delta) {
  const sceneData = scene.value
  if (sceneData.windEffect <= 0) {
    state.windOffset = 0
    return
  }
  state.windChangeTimer += delta * 16.67
  if (state.windChangeTimer > 3000) {
    state.windChangeTimer = 0
    state.windOffset = (Math.random() - 0.5) * 2 * sceneData.windEffect * 30
  }
}

function gameLoop(time) {
  if (!lastTime) lastTime = time
  const deltaMs = time - lastTime
  const delta = deltaMs / 16.67
  lastTime = time

  if (state.gameActive && !state.isPaused) {
    const breathOffset = calculateBreathingOffset(time, state.isHoldingBreath, state.breathHoldStart)
    state.breathOffsetX = breathOffset.x
    state.breathOffsetY = breathOffset.y
    state.breathSteadiness = breathOffset.steadiness
    state.fatigueLevel = breathOffset.fatigue

    const swayOffset = calculateSwayOffset(time, weapon.value.swayMultiplier, state.fatigueLevel)
    state.swayOffsetX = swayOffset.x
    state.swayOffsetY = swayOffset.y

    state.crosshairX = state.mouseX + totalSwayX.value
    state.crosshairY = state.mouseY + totalSwayY.value

    updateWind(delta)

    state.targets.forEach(t => updateTargetMovement(t, delta, time))

    if (state.selectedMode === 'competition' && state.matchStarted) {
      state.matchTimer -= deltaMs / 1000
      if (state.matchTimer <= 0) {
        state.matchTimer = 0
        finishMatch()
      }
      state.aiPlayers.forEach(ai => {
        const result = updateAI(ai, state.targets, delta, deltaMs, state.containerWidth, state.containerHeight)
        if (result) {
          ai.score += result.ring
          ai.shots++
          if (result.ring > 0) ai.hits++
        }
      })
    }

    state.hitPopups.forEach(p => p.time += deltaMs)
  }

  animationId = requestAnimationFrame(gameLoop)
}

function startGame() {
  state.gameActive = true
  state.isPaused = false
  state.score = 0
  state.hits = 0
  state.shots = 0
  state.level = 1
  state.ammo = maxAmmo.value
  state.isReloading = false
  state.reloadProgress = 0
  state.isHoldingBreath = false
  state.breathHoldStart = 0
  state.breathSteadiness = 0
  state.fatigueLevel = 0
  state.windOffset = 0
  state.windChangeTimer = 0
  state.bulletHoles.splice(0)
  state.hitPopups.splice(0)
  state.showLevelUp = false
  lastTime = 0

  initTargets()

  state.showTrajectory = state.selectedMode === 'training'
  state.showHitZones = state.selectedMode === 'training'

  if (state.selectedMode === 'competition') {
    startMatchmaking()
  } else {
    state.screen = 'playing'
  }
}

function startMatchmaking() {
  state.matchmaking = true
  state.screen = 'playing'
  state.matchStarted = false
  state.matchResults = null

  const difficulties = Object.keys(AI_PROFILES)
  state.aiPlayers = []
  for (let i = 0; i < 4; i++) {
    const diffKey = difficulties[Math.floor(Math.random() * difficulties.length)]
    const profile = AI_PROFILES[diffKey]
    state.aiPlayers.push(createAIPlayer(
      AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)] + (i + 1),
      profile
    ))
  }

  setTimeout(() => {
    state.matchmaking = false
    state.matchCountdown = 3
    state.matchCountdownActive = true
    const countdownTick = () => {
      state.matchCountdown--
      if (state.matchCountdown <= 0) {
        state.matchCountdownActive = false
        state.matchStarted = true
        state.matchTimer = GAME_MODES.competition.matchDuration
        state.aiPlayers.forEach(ai => resetAI(ai))
      } else {
        setTimeout(countdownTick, 1000)
      }
    }
    setTimeout(countdownTick, 1000)
  }, 2000)
}

function finishMatch() {
  state.matchStarted = false
  state.matchResults = createMatch(state.score, state.hits, state.shots, state.aiPlayers)
  state.screen = 'results'
}

function togglePause() {
  state.isPaused = !state.isPaused
  if (!state.isPaused) lastTime = 0
}

function holdBreath(active) {
  if (active && !state.isHoldingBreath) {
    state.isHoldingBreath = true
    state.breathHoldStart = performance.now()
  } else if (!active) {
    state.isHoldingBreath = false
    state.breathHoldStart = 0
  }
}

function updateContainerSize(el) {
  if (!el) return
  const rect = el.getBoundingClientRect()
  state.containerWidth = rect.width
  state.containerHeight = rect.height
}

function goToMenu() {
  state.screen = 'menu'
  state.gameActive = false
  state.isPaused = false
  stopAutoFire()
  mouseDown = false
}

function selectWeapon(id) { state.selectedWeapon = id }
function selectScene(id) { state.selectedScene = id }
function selectMode(id) { state.selectedMode = id }
function selectPattern(id) { state.selectedPattern = id }

function startGameLoop() {
  animationId = requestAnimationFrame(gameLoop)
}

function stopGameLoop() {
  if (animationId) cancelAnimationFrame(animationId)
}

function handleKeydown(e) {
  if (e.key === 'r' || e.key === 'R') startReload()
  if (e.key === 'Escape' && state.gameActive) togglePause()
  if (e.key === 'Shift' && state.gameActive) holdBreath(true)
  if ((e.key === '1') && state.screen === 'menu') selectWeapon('pistol')
  if ((e.key === '2') && state.screen === 'menu') selectWeapon('rifle')
  if ((e.key === '3') && state.screen === 'menu') selectWeapon('sniper')
  if ((e.key === '4') && state.screen === 'menu') selectWeapon('shotgun')
}

function handleKeyup(e) {
  if (e.key === 'Shift') holdBreath(false)
}

export function useGameStore() {
  return {
    state,
    weapon,
    scene,
    mode,
    pattern,
    accuracy,
    maxAmmo,
    gunX,
    gunY,
    gunAngle,
    totalSwayX,
    totalSwayY,
    leadOffsets,
    startGame,
    togglePause,
    holdBreath,
    startReload,
    fire,
    onMouseMove,
    onMouseDown,
    onMouseUp,
    updateContainerSize,
    goToMenu,
    selectWeapon,
    selectScene,
    selectMode,
    selectPattern,
    startGameLoop,
    stopGameLoop,
    handleKeydown,
    handleKeyup
  }
}
