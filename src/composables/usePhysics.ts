import { ref } from 'vue'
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

  const takeOff = () => {
    takeOffX.value = Math.min(athlete.value.x, SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH)
    const boardCenter = SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH / 2
    const offset = (boardCenter - athlete.value.x) / 30
    const angle = PHYSICS.JUMP_ANGLE_OPTIMAL + offset
    jumpAngle.value = Math.max(PHYSICS.JUMP_ANGLE_MIN, Math.min(PHYSICS.JUMP_ANGLE_MAX, angle))
    
    const radians = (jumpAngle.value * Math.PI) / 180
    athlete.value.vx = runSpeed.value * Math.cos(radians)
    athlete.value.vy = runSpeed.value * Math.sin(radians) * 1.2
    athlete.value.isOnGround = false
  }

  const applyAirAction = (action: AirAction) => {
    if (airAction.value === 'none') {
      airAction.value = action
      if (action === 'tuck') {
        athlete.value.vx *= PHYSICS.AIR_ACTION_MULTIPLIER_TUCK
        athlete.value.vy += 2
      } else if (action === 'stride') {
        athlete.value.vx *= PHYSICS.AIR_ACTION_MULTIPLIER_STRIDE
        athlete.value.vy += 1.2
      }
    }
  }

  const updateJumping = (dt: number): 'flying' | 'landing' => {
    athlete.value.vy -= PHYSICS.GRAVITY * dt
    athlete.value.x += athlete.value.vx * dt
    athlete.value.y += athlete.value.vy * dt

    if (airAction.value === 'stride') {
      athlete.value.rotation += 0.05 * dt
    } else if (airAction.value === 'tuck') {
      athlete.value.rotation += 0.15 * dt
    }

    if (athlete.value.y <= 0) {
      athlete.value.y = 0
      athlete.value.vy = 0
      athlete.value.vx = 0
      athlete.value.isOnGround = true
      athlete.value.rotation = 0
      createSandParticles()
      return 'landing'
    }
    return 'flying'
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

  return {
    athlete,
    runSpeed,
    airAction,
    jumpAngle,
    takeOffX,
    sandParticles,
    resetAthlete,
    accelerate,
    checkFoul,
    takeOff,
    applyAirAction,
    updateJumping,
    updateSandParticles,
    calculateDistance,
    getDistanceProgress,
  }
}
