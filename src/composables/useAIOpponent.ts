import { PHYSICS, SCENE, AI } from '@/utils/constants'
import type { AIDifficulty, AirAction, ATHLETE } from '@/utils/constants'

export interface AIJumpResult {
  athlete: ATHLETE
  distance: number | null
  isFoul: boolean
  windReading: number
  takeOffAngle: number
  airAction: AirAction
  runSpeedReached: number
}

const gaussianRandom = (mean = 0, sigma = 1) => {
  const u = 1 - Math.random()
  const v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * sigma + mean
}

export function simulateAIJump(
  athlete: ATHLETE,
  difficulty: AIDifficulty,
  windReading: number
): AIJumpResult {
  const cfg = AI[difficulty]

  const isFoul = Math.random() < cfg.foulRate
  if (isFoul) {
    return {
      athlete,
      distance: null,
      isFoul: true,
      windReading,
      takeOffAngle: PHYSICS.JUMP_ANGLE_OPTIMAL,
      airAction: 'none',
      runSpeedReached: 0,
    }
  }

  const pbPx = athlete.pb * PHYSICS.PIXELS_PER_METER
  const targetVxVy = Math.sqrt(pbPx * PHYSICS.GRAVITY)
  const baseSpeed = (targetVxVy / Math.cos((PHYSICS.JUMP_ANGLE_OPTIMAL * Math.PI) / 180)) * cfg.runFactor

  const speedNoise = gaussianRandom(0, baseSpeed * 0.03)
  const actualSpeed = Math.max(6, Math.min(PHYSICS.MAX_RUN_SPEED, baseSpeed + speedNoise))

  const angleNoise = gaussianRandom(0, cfg.angleVariance)
  const actualAngle = PHYSICS.JUMP_ANGLE_OPTIMAL + angleNoise
  const clampedAngle = Math.max(PHYSICS.JUMP_ANGLE_MIN, Math.min(PHYSICS.JUMP_ANGLE_MAX, actualAngle))
  const rad = (clampedAngle * Math.PI) / 180

  let action: AirAction = 'none'
  let multiplier = 1
  if (Math.random() < cfg.actionRate) {
    const roll = Math.random()
    if (roll < 0.25) {
      action = 'hang'
      multiplier = PHYSICS.AIR_ACTION_MULTIPLIER_HANG
    } else if (roll < 0.65) {
      action = 'tuck'
      multiplier = PHYSICS.AIR_ACTION_MULTIPLIER_TUCK
    } else {
      action = 'stride'
      multiplier = PHYSICS.AIR_ACTION_MULTIPLIER_STRIDE
    }
  }

  const vx = actualSpeed * Math.cos(rad) * multiplier
  const vy = actualSpeed * Math.sin(rad) * 1.2
  const windInfluencePx = windReading * PHYSICS.WIND_INFLUENCE * 30

  const hangTime = (2 * vy) / PHYSICS.GRAVITY
  const totalPx = vx * hangTime + windInfluencePx

  const landingBonus = 0.98 + Math.random() * 0.03
  const finalPx = totalPx * landingBonus

  const distanceMeters = finalPx / PHYSICS.PIXELS_PER_METER
  const finalDistance = Math.max(0, Math.round(distanceMeters * 100) / 100)

  return {
    athlete,
    distance: finalDistance,
    isFoul: false,
    windReading,
    takeOffAngle: clampedAngle,
    airAction: action,
    runSpeedReached: actualSpeed,
  }
}

export function simulateAllOpponents(
  opponents: ATHLETE[],
  difficulty: AIDifficulty,
  getWindForRound: () => number
): AIJumpResult[] {
  return opponents.map((opp) => {
    const wind = getWindForRound()
    return simulateAIJump(opp, difficulty, wind)
  })
}
