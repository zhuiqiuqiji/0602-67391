import { ref, computed } from 'vue'
import { PHYSICS, SCENE } from '@/utils/constants'
import type { AirAction } from '@/utils/constants'

export interface AthleteState {
  x: number
  y: number
  vx: number
  vy: number
  rotation: number
  isOnGround: boolean
}

export interface TakeOffMetrics {
  takeOffSpeed: number
  takeOffAngle: number
  timingAccuracy: number
  timingLabel: 'perfect' | 'great' | 'good' | 'early' | 'late' | 'foul'
}

export interface LandingMetrics {
  bodyAngle: number
  landingBonus: number
  landingLabel: 'perfect' | 'good' | 'normal' | 'poor'
}

export function usePhysics() {
  const athlete = ref<AthleteState>({
    x: SCENE.START_OFFSET,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    isOnGround: true,
  })

  const runSpeed = ref(0)
  const airAction = ref<AirAction>('none')
  const jumpAngle = ref(PHYSICS.JUMP_ANGLE_OPTIMAL)
  const takeOffX = ref(0)
  const sandParticles = ref<Array<{ x: number; y: number; vx: number; vy: number; size: number }>>([])
  const landingAngleInput = ref(0)
  const appliedDistanceBonus = ref(1)
  const appliedWindInfluence = ref(0)
  const takeOffMetrics = ref<TakeOffMetrics | null>(null)
  const landingMetrics = ref<LandingMetrics | null>(null)

  const resetAthlete = () => {
    athlete.value = {
      x: SCENE.START_OFFSET,
      y: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      isOnGround: true,
    }
    runSpeed.value = 0
    airAction.value = 'none'
    jumpAngle.value = PHYSICS.JUMP_ANGLE_OPTIMAL
    takeOffX.value = 0
    sandParticles.value = []
    landingAngleInput.value = 0
    appliedDistanceBonus.value = 1
    appliedWindInfluence.value = 0
    takeOffMetrics.value = null
    landingMetrics.value = null
  }

  const accelerate = (dt: number) => {
    if (runSpeed.value < PHYSICS.MAX_RUN_SPEED) {
      runSpeed.value = Math.min(PHYSICS.MAX_RUN_SPEED, runSpeed.value + PHYSICS.RUN_ACCELERATION * dt)
    }
    athlete.value.x += runSpeed.value * dt
  }

  const checkFoul = (): boolean => {
    const foulLine = SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH
    return athlete.value.x > foulLine
  }

  const evaluateTakeOffTiming = (xAtTakeOff: number): TakeOffMetrics => {
    const boardStart = SCENE.TAKE_OFF_BOARD_POSITION
    const boardEnd = SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH
    const boardCenter = boardStart + SCENE.TAKE_OFF_BOARD_WIDTH / 2
    const sweetSpot = boardStart + SCENE.TAKE_OFF_BOARD_WIDTH * 0.6

    const distFromSweet = Math.abs(xAtTakeOff - sweetSpot)
    const maxDist = SCENE.TAKE_OFF_BOARD_WIDTH * 0.8
    const accuracy = Math.max(0, 1 - distFromSweet / maxDist)

    let label: TakeOffMetrics['timingLabel'] = 'good'
    if (xAtTakeOff < boardStart) {
      label = 'early'
    } else if (xAtTakeOff > boardEnd) {
      label = 'foul'
    } else if (accuracy > 0.85) {
      label = 'perfect'
    } else if (accuracy > 0.65) {
      label = 'great'
    } else if (accuracy > 0.4) {
      label = 'good'
    } else if (xAtTakeOff > boardCenter) {
      label = 'late'
    }

    return {
      takeOffSpeed: runSpeed.value,
      takeOffAngle: jumpAngle.value,
      timingAccuracy: accuracy,
      timingLabel: label,
    }
  }

  const takeOff = () => {
    const rawX = athlete.value.x
    takeOffX.value = Math.min(rawX, SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH)
    const boardCenter = SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH / 2
    const offset = (boardCenter - rawX) / 30
    const angle = PHYSICS.JUMP_ANGLE_OPTIMAL + offset
    jumpAngle.value = Math.max(PHYSICS.JUMP_ANGLE_MIN, Math.min(PHYSICS.JUMP_ANGLE_MAX, angle))

    takeOffMetrics.value = evaluateTakeOffTiming(rawX)

    const timingBonus = 1 + (takeOffMetrics.value.timingAccuracy - 0.5) * 0.04

    const radians = (jumpAngle.value * Math.PI) / 180
    athlete.value.vx = runSpeed.value * Math.cos(radians) * timingBonus
    athlete.value.vy = runSpeed.value * Math.sin(radians) * 1.2 * timingBonus
    athlete.value.isOnGround = false
  }

  const setLandingAngleInput = (value: number) => {
    landingAngleInput.value = Math.max(-1, Math.min(1, value))
  }

  const applyAirAction = (action: AirAction) => {
    if (airAction.value === 'none') {
      airAction.value = action
      if (action === 'hang') {
        athlete.value.vx *= PHYSICS.AIR_ACTION_MULTIPLIER_HANG
        athlete.value.vy += 1.6
      } else if (action === 'tuck') {
        athlete.value.vx *= PHYSICS.AIR_ACTION_MULTIPLIER_TUCK
        athlete.value.vy += 2
      } else if (action === 'stride') {
        athlete.value.vx *= PHYSICS.AIR_ACTION_MULTIPLIER_STRIDE
        athlete.value.vy += 1.2
      }
    }
  }

  const getAirActionMultiplier = (): number => {
    switch (airAction.value) {
      case 'hang': return PHYSICS.AIR_ACTION_MULTIPLIER_HANG
      case 'tuck': return PHYSICS.AIR_ACTION_MULTIPLIER_TUCK
      case 'stride': return PHYSICS.AIR_ACTION_MULTIPLIER_STRIDE
      default: return 1
    }
  }

  const updateJumping = (dt: number, windSpeed: number = 0): 'flying' | 'landing' => {
    appliedWindInfluence.value = windSpeed * PHYSICS.WIND_INFLUENCE * dt
    athlete.value.vx += appliedWindInfluence.value

    athlete.value.vy -= PHYSICS.GRAVITY * dt
    athlete.value.x += athlete.value.vx * dt
    athlete.value.y += athlete.value.vy * dt

    if (airAction.value === 'stride') {
      athlete.value.rotation += 0.05 * dt
    } else if (airAction.value === 'tuck') {
      athlete.value.rotation += 0.1 * dt
    } else if (airAction.value === 'hang') {
      athlete.value.rotation += 0.02 * dt
    }

    if (athlete.value.y <= 0) {
      athlete.value.y = 0
      athlete.value.vy = 0
      athlete.value.vx = 0
      athlete.value.isOnGround = true
      athlete.value.rotation = 0

      const landBonus = evaluateLanding()
      appliedDistanceBonus.value = landBonus.landingBonus
      landingMetrics.value = landBonus

      if (landBonus.landingBonus !== 1) {
        const bonusPx = (athlete.value.x - SCENE.TAKE_OFF_BOARD_POSITION) * (landBonus.landingBonus - 1)
        athlete.value.x += bonusPx
      }

      createSandParticles()
      return 'landing'
    }
    return 'flying'
  }

  const evaluateLanding = (): LandingMetrics => {
    const input = landingAngleInput.value
    let label: LandingMetrics['landingLabel'] = 'normal'
    let bonus = 1

    if (input > 0.7) {
      label = 'perfect'
      bonus = 1 + PHYSICS.TAKE_OFF_TIMING_BONUS
    } else if (input > 0.3) {
      label = 'good'
      bonus = 1.008
    } else if (input < -0.4) {
      label = 'poor'
      bonus = PHYSICS.LANDING_BODY_FORWARD_BONUS
    }

    return {
      bodyAngle: input,
      landingBonus: bonus,
      landingLabel: label,
    }
  }

  const createSandParticles = () => {
    const count = 25
    for (let i = 0; i < count; i++) {
      sandParticles.value.push({
        x: athlete.value.x,
        y: 5,
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 8 + 2,
        size: Math.random() * 5 + 3,
      })
    }
  }

  const updateSandParticles = (dt: number) => {
    sandParticles.value = sandParticles.value
      .map((p) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy - 0.4 * dt,
        size: p.size * Math.pow(0.98, dt),
      }))
      .filter((p) => p.y > 0 && p.size > 0.5)
  }

  const calculateDistance = (): number => {
    const distancePx = athlete.value.x - SCENE.TAKE_OFF_BOARD_POSITION
    const distanceMeters = distancePx / PHYSICS.PIXELS_PER_METER
    return Math.max(0, Math.round(distanceMeters * 100) / 100)
  }

  const getDistanceProgress = (): number => {
    const totalPx = SCENE.SAND_PIT_WIDTH
    const currentPx = Math.max(0, athlete.value.x - SCENE.TAKE_OFF_BOARD_POSITION)
    return Math.min(1, currentPx / totalPx)
  }

  const airActionMultiplier = computed(() => getAirActionMultiplier())

  return {
    athlete,
    runSpeed,
    airAction,
    airActionMultiplier,
    jumpAngle,
    takeOffX,
    sandParticles,
    takeOffMetrics,
    landingMetrics,
    appliedDistanceBonus,
    appliedWindInfluence,
    resetAthlete,
    accelerate,
    checkFoul,
    takeOff,
    applyAirAction,
    updateJumping,
    updateSandParticles,
    calculateDistance,
    getDistanceProgress,
    setLandingAngleInput,
  }
}
