import { BREATHING_CONFIG } from './config.js'

export function calculateBreathingOffset(time, isHoldingBreath, breathHoldStart) {
  const { cycleDuration, swayAmplitude, holdBreathMax, fatigueThreshold, fatigueMultiplier } = BREATHING_CONFIG
  const phase = (time % cycleDuration) / cycleDuration * Math.PI * 2
  let x = Math.sin(phase) * swayAmplitude * 0.6
  let y = Math.cos(phase * 0.7 + 0.5) * swayAmplitude
  let steadiness = 0
  let fatigue = 0

  if (isHoldingBreath && breathHoldStart > 0) {
    const holdDuration = time - breathHoldStart
    steadiness = Math.min(holdDuration / 400, 1)

    if (holdDuration > fatigueThreshold) {
      fatigue = Math.min((holdDuration - fatigueThreshold) / (holdBreathMax - fatigueThreshold), 1)
      const shakeX = (Math.random() - 0.5) * fatigue * fatigueMultiplier * 20
      const shakeY = (Math.random() - 0.5) * fatigue * fatigueMultiplier * 20
      x = x * (1 - steadiness) + shakeX
      y = y * (1 - steadiness) + shakeY
    } else {
      x *= (1 - steadiness)
      y *= (1 - steadiness)
    }

    if (holdDuration >= holdBreathMax) {
      return { x, y, steadiness: 0, fatigue: 1 }
    }
  }

  return { x, y, steadiness, fatigue }
}

export function calculateSwayOffset(time, weaponSwayMultiplier, fatigueLevel) {
  const baseAmplitude = 3
  const t1 = time * 0.001
  const t2 = time * 0.0017
  const t3 = time * 0.0031

  const x = (
    Math.sin(t1 * 1.3 + 0.4) * baseAmplitude * 0.5 +
    Math.sin(t2 * 2.1 + 1.7) * baseAmplitude * 0.3 +
    Math.sin(t3 * 0.7 + 3.2) * baseAmplitude * 0.2
  ) * weaponSwayMultiplier

  const y = (
    Math.cos(t1 * 0.9 + 2.1) * baseAmplitude * 0.5 +
    Math.cos(t2 * 1.8 + 0.3) * baseAmplitude * 0.3 +
    Math.cos(t3 * 1.2 + 1.5) * baseAmplitude * 0.2
  ) * weaponSwayMultiplier

  const fatigueMultiplier = 1 + fatigueLevel * 2
  return { x: x * fatigueMultiplier, y: y * fatigueMultiplier }
}

export function calculateBulletDeviation(weaponData, totalSwayX, totalSwayY) {
  const spreadBase = weaponData.spread
  const swayFactor = Math.sqrt(totalSwayX * totalSwayX + totalSwayY * totalSwayY) / 20
  const totalSpread = spreadBase * (1 + swayFactor * 0.5)

  const angle = Math.random() * Math.PI * 2
  const distance = Math.random() * totalSpread

  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance
  }
}

export function calculateLeadOffset(target, gunX, gunY, bulletSpeed) {
  const dx = target.x - gunX
  const dy = target.y - gunY
  const distance = Math.sqrt(dx * dx + dy * dy)
  const flyTime = distance / bulletSpeed
  const speed = (target.currentSpeed !== undefined) ? target.currentSpeed : target.speed
  return speed * 60 * flyTime * target.direction
}

export function calculatePelletOffset(pelletIndex, totalPellets, spreadDeg) {
  if (totalPellets <= 1) return { x: 0, y: 0 }
  const half = (totalPellets - 1) / 2
  const step = spreadDeg / (totalPellets - 1)
  const deg = (pelletIndex - half) * step
  const rad = deg * (Math.PI / 180)
  const dist = 24 + totalPellets * 2.5
  return {
    x: Math.sin(rad) * dist,
    y: (1 - Math.cos(rad)) * dist * 0.35
  }
}
