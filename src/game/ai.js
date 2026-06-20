export function createAIPlayer(name, profile) {
  return {
    name,
    profile,
    score: 0,
    hits: 0,
    shots: 0,
    lastShotTime: 0,
    targetIndex: 0,
    reactionTimer: 0,
    isReacting: false,
    color: profile.color
  }
}

export function resetAI(ai) {
  ai.score = 0
  ai.hits = 0
  ai.shots = 0
  ai.lastShotTime = 0
  ai.reactionTimer = 0
  ai.isReacting = false
}

export function updateAI(ai, targets, delta, deltaMs, containerWidth, containerHeight) {
  const now = performance.now()
  const profile = ai.profile
  const activeTargets = targets.filter(t => t.isVisible)
  if (activeTargets.length === 0) return null

  if (!ai.isReacting) {
    ai.reactionTimer += deltaMs
    if (ai.reactionTimer >= profile.reactionTime * (0.8 + Math.random() * 0.4)) {
      ai.isReacting = true
      ai.targetIndex = Math.floor(Math.random() * activeTargets.length)
    }
    return null
  }

  const timeSinceLastShot = now - ai.lastShotTime
  if (timeSinceLastShot < profile.fireRate * (0.8 + Math.random() * 0.4)) {
    return null
  }

  const target = activeTargets[ai.targetIndex % activeTargets.length]
  if (!target) {
    ai.isReacting = false
    ai.reactionTimer = 0
    return null
  }

  ai.lastShotTime = now
  ai.isReacting = false
  ai.reactionTimer = 0

  if (Math.random() > profile.accuracy) {
    return { ring: 0, target: null }
  }

  const ringRoll = Math.random()
  let accumulated = 0
  for (const ringScore of profile.scorePerShot) {
    accumulated += 1 / profile.scorePerShot.length
    if (ringRoll <= accumulated) {
      return { ring: ringScore, target }
    }
  }

  return { ring: profile.scorePerShot[profile.scorePerShot.length - 1], target }
}
