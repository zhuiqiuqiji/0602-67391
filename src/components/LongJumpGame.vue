<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useGameState } from '@/composables/useGameState'
import { usePhysics } from '@/composables/usePhysics'
import { useInput } from '@/composables/useInput'
import { useRenderer } from '@/composables/useRenderer'
import { useWind } from '@/composables/useWind'
import { PHYSICS, SCENE, AIR_ACTION_INFO, COLORS, PLAYER_ATHLETE } from '@/utils/constants'
import type { AirAction } from '@/utils/constants'

const props = defineProps<{
  windEnabled?: boolean
  windOverride?: number
  athleteColor?: string
  showControlsHelp?: boolean
  minAthleteName?: string
  onFinish?: (result: { distance: number | null; isFoul: boolean; wind: number; action: AirAction }) => void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const frameCount = ref(0)
const cameraX = ref(0)
let animationId: number | null = null
let lastTimestamp = 0

const gameState = useGameState()
const physics = usePhysics()
const input = useInput()
const renderer = useRenderer()
const wind = useWind()

const speedPercent = computed(() =>
  Math.min(100, (physics.runSpeed.value / PHYSICS.MAX_RUN_SPEED) * 100)
)

const speedColor = computed(() => {
  const p = speedPercent.value
  if (p < 50) return '#4CAF50'
  if (p < 80) return '#FFC107'
  return '#F44336'
})

const boardWarningThreshold = computed(() => SCENE.TAKE_OFF_BOARD_POSITION * 0.8)
const athleteX = computed(() => physics.athlete.value.x)

const selectedAirAction = computed(() => physics.airAction.value)
const actionLabel = computed(() => {
  if (selectedAirAction.value === 'none') return '无'
  return AIR_ACTION_INFO[selectedAirAction.value as Exclude<AirAction, 'none'>]?.label ?? selectedAirAction.value
})

const windColorClass = computed(() => {
  if (!props.windEnabled) return ''
  if (!wind.isLegal.value) return 'illegal-wind'
  if (wind.isTailwind.value) return 'tailwind'
  if (wind.isHeadwind.value) return 'headwind'
  return ''
})

const handleResize = () => {
  if (!canvasRef.value || !containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const w = Math.floor(rect.width)
  const h = Math.floor(rect.height)
  renderer.resize(w, h)
}

const updateCamera = () => {
  const targetX = Math.max(0, physics.athlete.value.x - 250)
  cameraX.value += (targetX - cameraX.value) * 0.1
}

const finishCurrentJump = (distance: number | null, isFoul: boolean, action: AirAction) => {
  if (typeof props.onFinish === 'function') {
    props.onFinish({
      distance,
      isFoul,
      wind: wind.windSpeed.value,
      action,
    })
  }
}

const gameLoop = (timestamp: number) => {
  frameCount.value++

  if (lastTimestamp === 0) lastTimestamp = timestamp
  const elapsed = timestamp - lastTimestamp
  lastTimestamp = timestamp
  const rawDt = elapsed / (1000 / PHYSICS.TARGET_FPS)
  const dt = Math.min(rawDt, 3)

  if (gameState.isIdle.value) {
    if (input.isSpacePressed.value) {
      gameState.startRunning()
      if (props.windEnabled) {
        if (typeof props.windOverride === 'number') {
          wind.generateWind({ forceValue: props.windOverride, fix: true })
        } else if (!wind.fixedForRound.value) {
          wind.generateWind({ fix: true })
        }
      }
    }
  }

  if (gameState.isRunning.value) {
    if (input.isSpacePressed.value) {
      physics.accelerate(dt)
    }

    const spaceReleased = input.consumeSpaceRelease()
    const isNearBoard = physics.athlete.value.x > SCENE.TAKE_OFF_BOARD_POSITION * 0.8

    if (spaceReleased && isNearBoard) {
      if (physics.checkFoul()) {
        gameState.foul('踩线犯规！')
        finishCurrentJump(null, true, physics.airAction.value)
      } else {
        gameState.startJumping()
        physics.takeOff()
      }
    } else if (spaceReleased && !isNearBoard) {
      gameState.foul('起跳过早！')
      finishCurrentJump(null, true, physics.airAction.value)
    }

    if (
      physics.athlete.value.x > SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH &&
      input.isSpacePressed.value
    ) {
      gameState.foul('踩线犯规！')
      finishCurrentJump(null, true, physics.airAction.value)
    }
  }

  if (gameState.isJumping.value) {
    const airAction = input.consumeAirAction()
    if (airAction) {
      physics.applyAirAction(airAction)
    }

    const landingIn = input.consumeLandingInput()
    if (landingIn !== 0) {
      physics.setLandingAngleInput(landingIn)
    }

    const windSpeed = props.windEnabled ? wind.windSpeed.value : 0
    const result = physics.updateJumping(dt, windSpeed)
    if (result === 'landing') {
      const distance = physics.calculateDistance()
      if (distance > 0) {
        gameState.land(distance)
        finishCurrentJump(distance, false, physics.airAction.value)
      } else {
        gameState.foul('未落入沙坑！')
        finishCurrentJump(null, true, physics.airAction.value)
      }
    }
  }

  if (gameState.isLanded.value || gameState.isFouled.value) {
    physics.updateSandParticles(dt)
  }

  updateCamera()

  renderer.render({
    athlete: physics.athlete.value,
    runSpeed: physics.runSpeed.value,
    airAction: physics.airAction.value,
    sandParticles: physics.sandParticles.value,
    frameCount: frameCount.value,
    cameraX: cameraX.value,
    isIdle: gameState.isIdle.value,
    isRunning: gameState.isRunning.value,
    isJumping: gameState.isJumping.value,
    isLanded: gameState.isLanded.value,
    isFouled: gameState.isFouled.value,
    currentDistance: gameState.currentDistance.value,
    bestRecord: gameState.bestRecord.value,
    windSpeed: props.windEnabled ? wind.windSpeed.value : 0,
    windEnabled: props.windEnabled,
    athleteColor: props.athleteColor ?? PLAYER_ATHLETE.color,
  })

  animationId = requestAnimationFrame(gameLoop)
}

const handleRestart = () => {
  gameState.resetGame()
  physics.resetAthlete()
  input.resetInput()
  cameraX.value = 0
  frameCount.value = 0
  lastTimestamp = 0
  if (props.windEnabled && typeof props.windOverride !== 'number') {
    wind.reset()
  }
}

const resetExternal = () => {
  handleRestart()
}

defineExpose({
  reset: resetExternal,
  currentDistance: computed(() => gameState.currentDistance.value),
  isFinished: computed(() => gameState.isFinished.value),
  isFouled: computed(() => gameState.isFouled.value),
  isIdle: computed(() => gameState.isIdle.value),
  airAction: computed(() => physics.airAction.value),
  wind: wind.windSpeed,
})

watch(
  () => gameState.currentDistance.value,
  (newVal, oldVal) => {
    if (newVal > 0 && oldVal === 0 && gameState.isLanded.value) {
      console.log(`成绩: ${newVal}米, 风速: ${wind.windSpeed.value.toFixed(1)}m/s, 动作: ${actionLabel.value}`)
    }
  }
)

onMounted(() => {
  if (canvasRef.value) {
    renderer.init(canvasRef.value)
    handleResize()
    animationId = requestAnimationFrame(gameLoop)
  }
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="game-container" ref="containerRef">
    <canvas ref="canvasRef" class="game-canvas" />

    <div class="hud-top">
      <div class="hud-left">
        <div class="speed-meter">
          <div class="speed-label">速度</div>
          <div class="speed-bar-container">
            <div
              class="speed-bar-fill"
              :style="{ width: `${speedPercent}%`, backgroundColor: speedColor }"
            />
          </div>
          <div class="speed-value">{{ speedPercent.toFixed(0) }}%</div>
        </div>

        <div v-if="selectedAirAction !== 'none'" class="action-indicator">
          <span class="action-pill" :class="selectedAirAction">
            {{ actionLabel }}
          </span>
        </div>
      </div>

      <div class="hud-center">
        <div v-if="windEnabled" class="wind-meter" :class="windColorClass">
          <div class="wind-icon">{{ wind.isTailwind ? '→→' : wind.isHeadwind ? '←←' : '••' }}</div>
          <div class="wind-info">
            <div class="wind-direction">{{ wind.directionLabel }}</div>
            <div class="wind-value">{{ wind.displayValue }}</div>
          </div>
          <div v-if="!wind.isLegal" class="wind-illegal">⚠️超风速</div>
        </div>
      </div>

      <div class="hud-right">
        <div class="record-panel">
          <div class="record-item best">
            <span class="record-label">最佳</span>
            <span class="record-value">{{ gameState.bestRecord.value.toFixed(2) }}m</span>
          </div>
          <div v-if="gameState.isLanded.value" class="record-item current">
            <span class="record-label">本次</span>
            <span class="record-value" :class="{ 'wind-aided': windEnabled && !wind.isLegal }">
              {{ gameState.currentDistance.value.toFixed(2) }}m
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="action-hints" v-if="gameState.isJumping.value">
      <div class="hint-item" :class="{ active: selectedAirAction === 'hang' }">
        <kbd>↑</kbd> <kbd>W</kbd>
        <span>蹲踞式</span>
      </div>
      <div class="hint-item" :class="{ active: selectedAirAction === 'tuck' }">
        <kbd>↓</kbd> <kbd>S</kbd>
        <span>挺身式</span>
      </div>
      <div class="hint-item" :class="{ active: selectedAirAction === 'stride' }">
        <kbd>→</kbd> <kbd>D</kbd>
        <span>走步式</span>
      </div>
      <div class="hint-item minor">
        <kbd>←</kbd> <kbd>A</kbd>
        <span>前倾落地</span>
      </div>
    </div>

    <div class="hud-bottom">
      <div v-if="gameState.isIdle.value" class="start-hint">
        <div class="start-icon">🏃</div>
        <div class="start-text">按住 <kbd>空格</kbd> 开始助跑</div>
        <div class="start-sub">接近踏板时松开起跳 · 空中方向键选择动作</div>
      </div>

      <div v-if="gameState.isRunning.value" class="run-hint">
        <div class="run-text">继续按住加速，在踏板处松开起跳！</div>
        <div class="board-warning" v-if="athleteX > boardWarningThreshold">
          ⚠️ 即将到达踏板！
        </div>
      </div>

      <div v-if="gameState.isFinished.value" class="result-panel">
        <div v-if="gameState.isFouled.value" class="result-foul">
          <div class="foul-icon">🚫</div>
          <div class="foul-text">{{ gameState.foulReason.value }}</div>
        </div>
        <div v-if="gameState.isLanded.value" class="result-success">
          <div class="success-icon">🎉</div>
          <div class="success-text">
            成绩：<span class="distance-num">{{ gameState.currentDistance.value.toFixed(2) }}</span> 米
          </div>
          <div class="result-meta">
            <span v-if="windEnabled" class="meta-item" :class="{ illegal: !wind.isLegal }">
              风速 {{ wind.displayValue }}
            </span>
            <span v-if="selectedAirAction !== 'none'" class="meta-item">{{ actionLabel }}</span>
            <span v-if="physics.takeOffMetrics.value" class="meta-item timing">
              起跳{{
                ({ perfect: 'PERFECT', great: '极佳', good: '良好', early: '偏早', late: '偏晚', foul: '犯规' } as any)[
                  physics.takeOffMetrics.value.timingLabel
                ]
              }}
            </span>
            <span v-if="physics.landingMetrics.value" class="meta-item landing">
              落地{{
                ({ perfect: 'PERFECT', good: '良好', normal: '标准', poor: '欠佳' } as any)[
                  physics.landingMetrics.value.landingLabel
                ]
              }}
            </span>
          </div>
          <div v-if="windEnabled && !wind.isLegal" class="wind-aid-warn">
            ⚠️ 超风速（>2.0m/s）成绩将不计入正式记录
          </div>
          <div
            v-if="
              gameState.currentDistance.value >= gameState.bestRecord.value &&
              gameState.currentDistance.value > 0
            "
            class="new-record"
          >
            ✨ 新纪录！
          </div>
        </div>
        <button class="restart-btn" @click="handleRestart">再来一次</button>
      </div>
    </div>

    <div v-if="showControlsHelp" class="controls-help">
      <div class="help-title">操作说明</div>
      <div class="help-items">
        <div class="help-item"><kbd>空格</kbd> 按住助跑 / 松开起跳 / 落地前倾</div>
        <div class="help-item"><kbd>↑</kbd><kbd>W</kbd> 蹲踞式（稳定）</div>
        <div class="help-item"><kbd>↓</kbd><kbd>S</kbd> 挺身式（平衡）</div>
        <div class="help-item"><kbd>→</kbd><kbd>D</kbd> 走步式（最远加成）</div>
        <div class="help-item"><kbd>←</kbd><kbd>A</kbd> 落地前倾修正</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.game-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: linear-gradient(180deg, #4FC3F7 0%, #FFB74D 100%);
  user-select: none;
}

.game-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.hud-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 18px 28px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  pointer-events: none;
}

.hud-left,
.hud-right,
.hud-center {
  pointer-events: auto;
  flex-shrink: 0;
}

.speed-meter {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.speed-label {
  color: white;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.8px;
}

.speed-bar-container {
  width: 130px;
  height: 13px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 7px;
  overflow: hidden;
}

.speed-bar-fill {
  height: 100%;
  border-radius: 7px;
  transition: width 0.08s linear, background-color 0.2s;
}

.speed-value {
  color: white;
  font-size: 15px;
  font-weight: 700;
  min-width: 40px;
  text-align: right;
}

.action-indicator {
  margin-top: 10px;
}

.action-pill {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 999px;
  font-weight: 700;
  font-size: 13px;
  color: white;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.action-pill.hang {
  background: linear-gradient(135deg, #2196F3, #00BCD4);
}
.action-pill.tuck {
  background: linear-gradient(135deg, #9C27B0, #673AB7);
}
.action-pill.stride {
  background: linear-gradient(135deg, #F44336, #FF5722);
}

.wind-meter {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 12px 22px;
  display: flex;
  align-items: center;
  gap: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  color: white;
  min-width: 180px;
}

.wind-meter.tailwind {
  border-color: rgba(76, 175, 80, 0.6);
  background: rgba(46, 125, 50, 0.55);
}
.wind-meter.headwind {
  border-color: rgba(255, 152, 0, 0.6);
  background: rgba(230, 81, 0, 0.55);
}
.wind-meter.illegal-wind {
  border-color: rgba(244, 67, 54, 0.8);
  background: rgba(198, 40, 40, 0.6);
  animation: illegalPulse 1s ease-in-out infinite alternate;
}

@keyframes illegalPulse {
  from {
    box-shadow: 0 0 0 rgba(244, 67, 54, 0.6);
  }
  to {
    box-shadow: 0 0 20px rgba(244, 67, 54, 0.8);
  }
}

.wind-icon {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 2px;
}

.wind-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wind-direction {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 1px;
}

.wind-value {
  font-size: 18px;
  font-weight: 800;
}

.wind-illegal {
  font-size: 10px;
  padding: 3px 8px;
  background: #F44336;
  border-radius: 6px;
  font-weight: 700;
  margin-left: auto;
}

.record-panel {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 12px 20px;
  display: flex;
  gap: 22px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.record-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.record-label {
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  letter-spacing: 1px;
}

.record-value {
  color: white;
  font-size: 20px;
  font-weight: 700;
}

.record-item.best .record-value {
  color: #FFD700;
}

.record-item.current .record-value {
  color: #69F0AE;
}

.record-value.wind-aided {
  color: #FFD54F !important;
  text-decoration: line-through;
  text-decoration-color: rgba(255, 82, 82, 0.6);
}

.action-hints {
  position: absolute;
  top: 50%;
  left: 24px;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
}

.hint-item {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
  padding: 8px 14px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 13px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.hint-item.minor {
  background: rgba(0, 0, 0, 0.35);
  opacity: 0.85;
}

.hint-item.active {
  background: rgba(102, 126, 234, 0.85);
  border-color: rgba(255, 255, 255, 0.5);
  animation: actionGlow 1.2s ease-in-out infinite alternate;
}

@keyframes actionGlow {
  from {
    box-shadow: 0 0 8px rgba(102, 126, 234, 0.5);
  }
  to {
    box-shadow: 0 0 20px rgba(102, 126, 234, 0.9);
  }
}

.hint-item kbd {
  display: inline-block;
  padding: 2px 7px;
  background: linear-gradient(180deg, #fff 0%, #e0e0e0 100%);
  color: #333;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  font-family: monospace;
  box-shadow: 0 2px 0 #999;
  border: 1px solid #bbb;
}

.hud-bottom {
  position: absolute;
  bottom: 120px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: none;
  padding: 0 24px;
}

.start-hint,
.run-hint,
.result-panel {
  pointer-events: auto;
}

.start-hint {
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
  border-radius: 22px;
  padding: 24px 42px;
  text-align: center;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

.start-icon {
  font-size: 48px;
  margin-bottom: 10px;
}

.start-text {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 6px;
}

.start-text kbd {
  display: inline-block;
  padding: 4px 12px;
  background: linear-gradient(180deg, #fff 0%, #e0e0e0 100%);
  color: #333;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 700;
  font-family: monospace;
  box-shadow: 0 2px 0 #999, 0 3px 10px rgba(0, 0, 0, 0.2);
  border: 1px solid #bbb;
  vertical-align: middle;
  margin: 0 2px;
}

.start-sub {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 0.3px;
}

.run-hint {
  background: rgba(244, 67, 54, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 14px;
  padding: 12px 24px;
  color: white;
  font-size: 17px;
  font-weight: 600;
  box-shadow: 0 4px 20px rgba(244, 67, 54, 0.4);
}

.board-warning {
  margin-top: 4px;
  font-size: 13px;
  animation: shake 0.3s ease-in-out infinite;
  text-align: center;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-2px); }
  75% { transform: translateX(2px); }
}

.result-panel {
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(20px);
  border-radius: 22px;
  padding: 28px 44px;
  text-align: center;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.4);
  min-width: 360px;
  max-width: 560px;
}

.result-foul,
.result-success {
  margin-bottom: 20px;
}

.foul-icon,
.success-icon {
  font-size: 52px;
  margin-bottom: 10px;
}

.foul-text {
  font-size: 21px;
  font-weight: 700;
  color: #FF5252;
}

.success-text {
  font-size: 21px;
  font-weight: 600;
}

.distance-num {
  font-size: 38px;
  font-weight: 800;
  color: #69F0AE;
  margin: 0 4px;
}

.result-meta {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px 12px;
}

.meta-item {
  font-size: 12px;
  padding: 4px 10px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  letter-spacing: 0.3px;
}

.meta-item.illegal {
  background: rgba(244, 67, 54, 0.35);
  color: #FFCDD2;
  border-color: rgba(244, 67, 54, 0.6);
}
.meta-item.timing {
  background: rgba(76, 175, 80, 0.3);
  color: #C8E6C9;
  border-color: rgba(76, 175, 80, 0.6);
}
.meta-item.landing {
  background: rgba(156, 39, 176, 0.3);
  color: #E1BEE7;
  border-color: rgba(156, 39, 176, 0.6);
}

.wind-aid-warn {
  margin-top: 12px;
  font-size: 13px;
  color: #FFD54F;
  letter-spacing: 0.4px;
  padding: 8px 12px;
  background: rgba(255, 193, 7, 0.12);
  border-radius: 10px;
  border: 1px solid rgba(255, 193, 7, 0.35);
}

.new-record {
  margin-top: 14px;
  font-size: 17px;
  color: #FFD700;
  font-weight: 700;
  animation: glow 1s ease-in-out infinite alternate;
}

@keyframes glow {
  from { text-shadow: 0 0 5px #FFD700; }
  to { text-shadow: 0 0 20px #FFD700, 0 0 30px #FFA500; }
}

.restart-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 36px;
  font-size: 16px;
  font-weight: 700;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  letter-spacing: 0.8px;
}

.restart-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
}

.restart-btn:active {
  transform: translateY(0);
}

.controls-help {
  position: absolute;
  bottom: 18px;
  right: 24px;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(10px);
  border-radius: 13px;
  padding: 12px 18px;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  pointer-events: none;
}

.help-title {
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 8px;
  color: rgba(255, 255, 255, 0.85);
  letter-spacing: 0.8px;
}

.help-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.help-item {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.75);
  line-height: 1.6;
}

.help-item kbd {
  display: inline-block;
  padding: 1px 6px;
  margin: 0 1px;
  background: linear-gradient(180deg, #fff 0%, #e0e0e0 100%);
  color: #333;
  border-radius: 3px;
  font-size: 10px;
  font-weight: 700;
  font-family: monospace;
  box-shadow: 0 1px 0 #999;
  border: 1px solid #bbb;
}
</style>
