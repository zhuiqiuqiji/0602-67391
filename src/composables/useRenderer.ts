import { SCENE, COLORS, ANIMATION, PHYSICS } from '@/utils/constants'
import type { AirAction } from '@/utils/constants'
import type { AthleteState } from './usePhysics'

export interface RenderOptions {
  athlete: AthleteState
  runSpeed: number
  airAction: AirAction
  sandParticles: Array<{ x: number; y: number; size: number }>
  frameCount: number
  cameraX: number
  isIdle: boolean
  isRunning: boolean
  isJumping: boolean
  isLanded: boolean
  isFouled: boolean
  currentDistance: number
  bestRecord: number
  windSpeed?: number
  athleteColor?: string
  takeOffBoardX?: number
  landingX?: number | null
  showMarkers?: boolean
  windEnabled?: boolean
}

export function useRenderer() {
  let ctx: CanvasRenderingContext2D | null = null
  let canvas: HTMLCanvasElement | null = null
  let width = 0
  let height = 0

  const init = (canvasEl: HTMLCanvasElement) => {
    canvas = canvasEl
    ctx = canvasEl.getContext('2d')
    width = canvasEl.width
    height = canvasEl.height
  }

  const resize = (w: number, h: number) => {
    if (canvas) {
      canvas.width = w
      canvas.height = h
      width = w
      height = h
    }
  }

  const groundY = () => height - SCENE.GROUND_HEIGHT

  const drawSky = (wind: number) => {
    if (!ctx) return
    const gradient = ctx.createLinearGradient(0, 0, 0, groundY())
    gradient.addColorStop(0, COLORS.SKY_TOP)
    gradient.addColorStop(1, COLORS.SKY_BOTTOM)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, groundY())

    const drawCloud = (cx: number, cy: number, scale: number, drift: number) => {
      if (!ctx) return
      const x = (cx + drift) % (width + 200) - 100
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'
      ctx.beginPath()
      ctx.arc(x, cy, 25 * scale, 0, Math.PI * 2)
      ctx.arc(x + 25 * scale, cy - 10 * scale, 30 * scale, 0, Math.PI * 2)
      ctx.arc(x + 50 * scale, cy, 25 * scale, 0, Math.PI * 2)
      ctx.arc(x + 25 * scale, cy + 8 * scale, 22 * scale, 0, Math.PI * 2)
      ctx.fill()
    }
    const drift = (wind ?? 0) * 8
    drawCloud(120, 80, 1, drift * 0.8)
    drawCloud(500, 60, 0.8, drift * 0.5)
    drawCloud(850, 100, 1.1, drift * 1.1)
  }

  const drawWindIndicators = (wind: number, frame: number) => {
    if (!ctx || !wind) return
    const intensity = Math.min(1, Math.abs(wind) / 4)
    const direction = wind >= 0 ? 1 : -1
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 * intensity})`
    ctx.lineWidth = 1.5
    for (let i = 0; i < 10; i++) {
      const sy = 40 + ((i * 73 + frame * direction * 3) % (groundY() - 80))
      const sx = ((frame * direction * (6 + Math.abs(wind) * 4) + i * 130) % (width + 300)) - 150
      const len = 20 + intensity * 30
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx + len * direction, sy)
      for (let j = 0; j < 3; j++) {
        const tx = sx + (len * direction) / 4 + j * (len * direction) / 4
        ctx.moveTo(tx, sy - 3)
        ctx.lineTo(tx + 6 * direction, sy)
        ctx.lineTo(tx, sy + 3)
      }
      ctx.stroke()
    }
  }

  const drawGrass = (cameraX: number) => {
    if (!ctx) return
    ctx.fillStyle = COLORS.GRASS
    ctx.fillRect(0, groundY() - 10, width, 15)

    ctx.fillStyle = COLORS.GRASS_DARK
    for (let i = 0; i < width; i += 12) {
      const offset = (i - (cameraX * 0.3) % 12)
      ctx.fillRect(offset, groundY() - 14, 3, 6)
    }
  }

  const drawTrack = (cameraX: number) => {
    if (!ctx) return
    const y = groundY() + 5

    ctx.fillStyle = COLORS.GRASS_DARK
    ctx.fillRect(0, y, width, SCENE.GROUND_HEIGHT - 5)

    const trackX = 0 - cameraX
    ctx.fillStyle = COLORS.TRACK
    ctx.fillRect(trackX, y, SCENE.TRACK_WIDTH, 35)

    ctx.strokeStyle = COLORS.TRACK_LINE
    ctx.lineWidth = 2
    ctx.setLineDash([20, 15])
    ctx.beginPath()
    ctx.moveTo(trackX, y + 17)
    ctx.lineTo(trackX + SCENE.TRACK_WIDTH, y + 17)
    ctx.stroke()
    ctx.setLineDash([])

    const takeOffX = SCENE.TAKE_OFF_BOARD_POSITION - cameraX
    ctx.fillStyle = COLORS.TAKE_OFF_BOARD
    ctx.fillRect(takeOffX, y - 3, SCENE.TAKE_OFF_BOARD_WIDTH, 41)

    ctx.strokeStyle = COLORS.TAKE_OFF_LINE
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(takeOffX + SCENE.TAKE_OFF_BOARD_WIDTH, y - 5)
    ctx.lineTo(takeOffX + SCENE.TAKE_OFF_BOARD_WIDTH, y + 40)
    ctx.stroke()

    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.font = 'bold 12px sans-serif'
    ctx.fillText('踏板', takeOffX - 5, y - 10)

    const sweetSpot = takeOffX + SCENE.TAKE_OFF_BOARD_WIDTH * 0.6
    ctx.fillStyle = 'rgba(76, 175, 80, 0.55)'
    ctx.fillRect(sweetSpot - 3, y - 5, 6, 45)
  }

  const drawSandPit = (cameraX: number) => {
    if (!ctx) return
    const y = groundY() + 5
    const sandX = SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH - cameraX
    const sandWidth = SCENE.SAND_PIT_WIDTH

    const gradient = ctx.createLinearGradient(0, y, 0, y + 35)
    gradient.addColorStop(0, COLORS.SAND_PIT)
    gradient.addColorStop(1, COLORS.SAND_PIT_DARK)
    ctx.fillStyle = gradient
    ctx.fillRect(sandX, y, sandWidth, 35)

    ctx.fillStyle = 'rgba(200, 150, 50, 0.3)'
    for (let i = 0; i < 60; i++) {
      const px = sandX + (i * 17) % sandWidth
      const py = y + 5 + (i * 7) % 25
      ctx.fillRect(px, py, 2, 2)
    }

    ctx.fillStyle = '#666'
    ctx.font = '13px sans-serif'
    for (let m = 1; m <= 10; m++) {
      const mx = sandX + m * PHYSICS.PIXELS_PER_METER
      if (mx > -20 && mx < width + 20) {
        const isMajor = m % 2 === 0
        ctx.fillRect(mx - 1, y - (isMajor ? 12 : 8), 2, isMajor ? 14 : 10)
        if (isMajor) {
          ctx.fillText(`${m}m`, mx - 10, y - 15)
        }
      }
    }
  }

  const drawAthlete = (
    athlete: AthleteState,
    frameCount: number,
    isRunning: boolean,
    isJumping: boolean,
    airAction: AirAction,
    jerseyColor: string = COLORS.ATHLETE_CLOTHES
  ) => {
    if (!ctx) return

    const scale = 1.4
    const ax = athlete.x
    const ay = groundY() - 5 - athlete.y

    ctx.save()
    ctx.translate(ax, ay)
    if (athlete.rotation !== 0) {
      ctx.rotate(athlete.rotation)
    }
    ctx.scale(scale, scale)

    let frame = 0
    if (isRunning) {
      frame = Math.floor(frameCount / ANIMATION.FRAME_INTERVAL) % ANIMATION.RUN_FRAME_COUNT
    }

    drawAthleteBody(ctx, frame, isRunning, isJumping, airAction, athlete.y > 0, jerseyColor)

    ctx.restore()
  }

  const drawAthleteBody = (
    ctx: CanvasRenderingContext2D,
    frame: number,
    isRunning: boolean,
    isJumping: boolean,
    airAction: AirAction,
    inAir: boolean,
    jerseyColor: string
  ) => {
    const legAngles = [
      { front: 0.5, back: -0.5 },
      { front: 0.2, back: -0.3 },
      { front: -0.3, back: 0.5 },
      { front: -0.1, back: 0.2 },
    ]

    const armAngles = [
      { front: -0.6, back: 0.6 },
      { front: -0.3, back: 0.3 },
      { front: 0.5, back: -0.5 },
      { front: 0.2, back: -0.2 },
    ]

    let legFrontAngle = 0
    let legBackAngle = 0
    let armFrontAngle = 0
    let armBackAngle = 0
    let bodyTilt = 0

    if (isRunning && !inAir) {
      legFrontAngle = legAngles[frame].front
      legBackAngle = legAngles[frame].back
      armFrontAngle = armAngles[frame].front
      armBackAngle = armAngles[frame].back
      bodyTilt = 0.05
    } else if (inAir) {
      if (airAction === 'hang') {
        legFrontAngle = 0.2
        legBackAngle = 0.15
        armFrontAngle = -0.1
        armBackAngle = -0.15
        bodyTilt = -0.1
      } else if (airAction === 'tuck') {
        legFrontAngle = -0.8
        legBackAngle = -0.8
        armFrontAngle = -0.9
        armBackAngle = -0.9
        bodyTilt = -0.05
      } else if (airAction === 'stride') {
        legFrontAngle = 0.95
        legBackAngle = -0.75
        armFrontAngle = -0.85
        armBackAngle = 0.75
        bodyTilt = 0.02
      } else {
        legFrontAngle = 0.3
        legBackAngle = -0.2
        armFrontAngle = -0.5
        armBackAngle = 0.4
      }
    }

    ctx.save()
    ctx.rotate(bodyTilt)

    ctx.fillStyle = jerseyColor
    ctx.beginPath()
    ctx.roundRect(-8, -30, 16, 22, 4)
    ctx.fill()

    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fillRect(-4, -25, 2, 12)
    ctx.fillRect(2, -25, 2, 12)

    drawLimb(ctx, -4, -10, 4, 16, legBackAngle, jerseyColor, COLORS.ATHLETE_SHOES, COLORS.ATHLETE_SKIN, true)
    drawLimb(ctx, 4, -10, 4, 16, legFrontAngle, jerseyColor, COLORS.ATHLETE_SHOES, COLORS.ATHLETE_SKIN, true)

    drawLimb(ctx, -8, -26, 3, 14, armBackAngle, COLORS.ATHLETE_SKIN, COLORS.ATHLETE_SKIN, COLORS.ATHLETE_SKIN, false)
    drawLimb(ctx, 8, -26, 3, 14, armFrontAngle, COLORS.ATHLETE_SKIN, COLORS.ATHLETE_SKIN, COLORS.ATHLETE_SKIN, false)

    ctx.fillStyle = COLORS.ATHLETE_SKIN
    ctx.beginPath()
    ctx.arc(0, -38, 9, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = COLORS.ATHLETE_HAIR
    ctx.beginPath()
    ctx.arc(0, -42, 8, Math.PI, 2 * Math.PI)
    ctx.fill()
    ctx.fillRect(-7, -44, 14, 4)

    ctx.fillStyle = '#333'
    ctx.beginPath()
    ctx.arc(3, -38, 1.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#8B4513'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(1, -34, 3, 0.2, Math.PI - 0.2)
    ctx.stroke()

    ctx.restore()
  }

  const drawLimb = (
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    len: number,
    angle: number,
    upperColor: string,
    footColor: string,
    jointColor: string,
    isLeg: boolean
  ) => {
    ctx.save()
    ctx.translate(ox, oy)
    ctx.rotate(angle)

    ctx.fillStyle = upperColor
    ctx.beginPath()
    ctx.roundRect(-w / 2, 0, w, len * 0.55, 2)
    ctx.fill()

    ctx.fillStyle = jointColor
    ctx.beginPath()
    ctx.arc(0, len * 0.55, w * 0.7, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = upperColor
    ctx.beginPath()
    ctx.roundRect(-w / 2 + 0.5, len * 0.55, w - 1, len * 0.35, 2)
    ctx.fill()

    if (isLeg) {
      ctx.fillStyle = footColor
      ctx.beginPath()
      ctx.roundRect(-w / 2 - 2, len * 0.9, w + 4, 6, 2)
      ctx.fill()
    }

    ctx.restore()
  }

  const drawSandParticles = (particles: Array<{ x: number; y: number; size: number }>, cameraX: number) => {
    if (!ctx) return
    const y = groundY()
    particles.forEach((p) => {
      ctx!.fillStyle = `rgba(210, 160, 60, ${Math.min(1, p.size / 4)})`
      ctx!.beginPath()
      ctx!.arc(p.x - cameraX, y - p.y, p.size, 0, Math.PI * 2)
      ctx!.fill()
    })
  }

  const drawSpeedLines = (runSpeed: number, frameCount: number) => {
    if (!ctx || runSpeed < 3) return
    const intensity = Math.min(1, runSpeed / PHYSICS.MAX_RUN_SPEED)
    ctx.strokeStyle = `rgba(255, 255, 255, ${intensity * 0.6})`
    ctx.lineWidth = 2
    for (let i = 0; i < 8; i++) {
      const ly = groundY() - 20 - (i * 8) + ((frameCount * 2 + i * 15) % 40)
      const len = 30 + intensity * 40
      const lx = ((frameCount * (6 + runSpeed * 0.5) + i * 80) % (width + 100)) - 50
      ctx.beginPath()
      ctx.moveTo(lx, ly)
      ctx.lineTo(lx + len, ly)
      ctx.stroke()
    }
  }

  const drawMarkers = (
    cameraX: number,
    takeOffX: number,
    landingX: number | null,
    frameCount: number
  ) => {
    if (!ctx) return
    if (takeOffX > 0) {
      const tx = takeOffX - cameraX
      if (tx > -20 && tx < width + 20) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
        ctx.lineWidth = 2
        ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.moveTo(tx, 50)
        ctx.lineTo(tx, groundY() - 5)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
    if (landingX !== null && landingX > 0) {
      const lx = landingX - cameraX
      if (lx > -20 && lx < width + 20) {
        const pulse = 0.7 + Math.sin(frameCount * 0.08) * 0.3
        ctx.strokeStyle = `rgba(0, 200, 100, ${0.8 * pulse})`
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(lx, 30)
        ctx.lineTo(lx, groundY() - 5)
        ctx.stroke()

        ctx.fillStyle = 'rgba(0, 200, 100, 0.9)'
        ctx.beginPath()
        ctx.moveTo(lx - 10, 30)
        ctx.lineTo(lx + 10, 30)
        ctx.lineTo(lx, 12)
        ctx.closePath()
        ctx.fill()
      }
    }
  }

  const render = (opts: RenderOptions) => {
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)

    const wind = opts.windSpeed ?? 0

    drawSky(wind)
    if (opts.windEnabled && Math.abs(wind) > 0.3) {
      drawWindIndicators(wind, opts.frameCount)
    }
    drawGrass(opts.cameraX)
    drawTrack(opts.cameraX)
    drawSandPit(opts.cameraX)

    drawSpeedLines(opts.runSpeed, opts.frameCount)

    if (opts.showMarkers !== false) {
      const landingX = opts.landingX ?? (opts.isLanded ? opts.athlete.x : null)
      const toX = opts.takeOffBoardX ?? (opts.isJumping || opts.isLanded || opts.isFouled
        ? SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH
        : 0)
      drawMarkers(opts.cameraX, toX, landingX, opts.frameCount)
    }

    drawSandParticles(opts.sandParticles, opts.cameraX)
    drawAthlete(
      { ...opts.athlete, x: opts.athlete.x - opts.cameraX },
      opts.frameCount,
      opts.isRunning,
      opts.isJumping,
      opts.airAction,
      opts.athleteColor
    )
  }

  return {
    init,
    resize,
    render,
    groundY,
  }
}
