<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useGameState } from '@/composables/useGameState'
import { usePhysics } from '@/composables/usePhysics'
import { useInput } from '@/composables/useInput'
import { useRenderer } from '@/composables/useRenderer'
import { PHYSICS, SCENE } from '@/utils/constants'

const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)
const frameCount = ref(0)
const cameraX = ref(0)
let animationId: number | null = null
let lastTimestamp = 0

const {
  bestRecord,
  currentDistance,
  foulReason,
  isIdle,
  isRunning,
  isJumping,
  isLanded,
  isFouled,
  isFinished,
  resetGame,
  startRunning,
  startJumping,
  land,
  foul,
} = useGameState()
const physics = usePhysics()
const input = useInput()
const renderer = useRenderer()

const speedPercent = computed(() => {
  return Math.min(100, (physics.runSpeed.value / PHYSICS.MAX_RUN_SPEED) * 100)
})

const athleteX = computed(() => physics.athlete.value.x)

const boardWarningThreshold = computed(() => SCENE.TAKE_OFF_BOARD_POSITION * 0.8)

const speedColor = computed(() => {
  const p = speedPercent.value
  if (p < 50) return '#4CAF50'
  if (p < 80) return '#FFC107'
  return '#F44336'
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

const gameLoop = (timestamp: number) => {
  frameCount.value++

  if (lastTimestamp === 0) lastTimestamp = timestamp
  const elapsed = timestamp - lastTimestamp
  lastTimestamp = timestamp
  const rawDt = elapsed / (1000 / PHYSICS.TARGET_FPS)
  const dt = Math.min(rawDt, 3)

  if (isIdle.value) {
    if (input.isSpacePressed.value) {
      startRunning()
    }
  }

  if (isRunning.value) {
    if (input.isSpacePressed.value) {
      physics.accelerate(dt)
    }

    const spaceReleased = input.consumeSpaceRelease()
    const isNearBoard = physics.athlete.value.x > SCENE.TAKE_OFF_BOARD_POSITION * 0.8

    if (spaceReleased && isNearBoard) {
      if (physics.checkFoul()) {
        foul('踩线犯规！')
      } else {
        startJumping()
        physics.takeOff()
      }
    } else if (spaceReleased && !isNearBoard) {
      foul('起跳过早！')
    }

    if (physics.athlete.value.x > SCENE.TAKE_OFF_BOARD_POSITION + SCENE.TAKE_OFF_BOARD_WIDTH && input.isSpacePressed.value) {
      foul('踩线犯规！')
    }
  }

  if (isJumping.value) {
    const airAction = input.consumeAirAction()
    if (airAction) {
      physics.applyAirAction(airAction)
    }

    const result = physics.updateJumping(dt)
    if (result === 'landing') {
      const distance = physics.calculateDistance()
      if (distance > 0) {
        land(distance)
      } else {
        foul('未落入沙坑！')
      }
    }
  }

  if (isLanded.value || isFouled.value) {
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
    isIdle: isIdle.value,
    isRunning: isRunning.value,
    isJumping: isJumping.value,
    isLanded: isLanded.value,
    isFouled: isFouled.value,
    currentDistance: currentDistance.value,
    bestRecord: bestRecord.value,
  })

  animationId = requestAnimationFrame(gameLoop)
}

const handleRestart = () => {
  resetGame()
  physics.resetAthlete()
  input.resetInput()
  cameraX.value = 0
  frameCount.value = 0
  lastTimestamp = 0
}

watch(
  () => currentDistance.value,
  (newVal, oldVal) => {
    if (newVal > 0 && oldVal === 0 && isLanded.value) {
      console.log(`成绩: ${newVal}米`)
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
      </div>

      <div class="hud-right">
        <div class="record-panel">
          <div class="record-item best">
            <span class="record-label">最佳</span>
            <span class="record-value">{{ bestRecord.toFixed(2) }}m</span>
          </div>
          <div v-if="isLanded" class="record-item current">
            <span class="record-label">本次</span>
            <span class="record-value">{{ currentDistance.toFixed(2) }}m</span>
          </div>
        </div>
      </div>
    </div>

    <div class="action-hints" v-if="isJumping">
      <div class="hint-item">
        <kbd>↑</kbd> <kbd>W</kbd>
        <span>挺身式</span>
      </div>
      <div class="hint-item">
        <kbd>→</kbd> <kbd>D</kbd>
        <span>走步式</span>
      </div>
    </div>

    <div class="hud-bottom">
      <div v-if="isIdle" class="start-hint">
        <div class="start-icon">🏃</div>
        <div class="start-text">按住 <kbd>空格</kbd> 开始助跑</div>
        <div class="start-sub">接近踏板时松开起跳</div>
      </div>

      <div v-if="isRunning" class="run-hint">
        <div class="run-text">继续按住加速，在踏板处松开起跳！</div>
        <div class="board-warning" v-if="athleteX > boardWarningThreshold">
          ⚠️ 即将到达踏板！
        </div>
      </div>

      <div v-if="isFinished" class="result-panel">
        <div v-if="isFouled" class="result-foul">
          <div class="foul-icon">🚫</div>
          <div class="foul-text">{{ foulReason }}</div>
        </div>
        <div v-if="isLanded" class="result-success">
          <div class="success-icon">🎉</div>
          <div class="success-text">
            成绩：<span class="distance-num">{{ currentDistance.toFixed(2) }}</span> 米
          </div>
          <div v-if="currentDistance >= bestRecord && currentDistance > 0" class="new-record">
            ✨ 新纪录！
          </div>
        </div>
        <button class="restart-btn" @click="handleRestart">
          再来一次
        </button>
      </div>
    </div>

    <div class="controls-help">
      <div class="help-title">操作说明</div>
      <div class="help-items">
        <div class="help-item"><kbd>空格</kbd> 按住助跑 / 松开起跳</div>
        <div class="help-item"><kbd>↑</kbd> <kbd>W</kbd> 挺身式（加高度）</div>
        <div class="help-item"><kbd>→</kbd> <kbd>D</kbd> 走步式（加距离）</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.game-container {
  position: relative;
  width: 100%;
  height: 100vh;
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
  padding: 20px 30px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  pointer-events: none;
}

.hud-left,
.hud-right {
  pointer-events: auto;
}

.speed-meter {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 14px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.speed-label {
  color: white;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
}

.speed-bar-container {
  width: 140px;
  height: 14px;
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
  font-size: 16px;
  font-weight: 700;
  min-width: 42px;
  text-align: right;
}

.record-panel {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 14px 20px;
  display: flex;
  gap: 24px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
}

.record-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.record-label {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  letter-spacing: 1px;
}

.record-value {
  color: white;
  font-size: 22px;
  font-weight: 700;
}

.record-item.best .record-value {
  color: #FFD700;
}

.record-item.current .record-value {
  color: #69F0AE;
}

.action-hints {
  position: absolute;
  top: 50%;
  left: 30px;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 14px;
  pointer-events: none;
}

.hint-item {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px);
  padding: 10px 16px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: white;
  font-size: 14px;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: translateX(0); opacity: 0.9; }
  50% { transform: translateX(6px); opacity: 1; }
}

kbd {
  display: inline-block;
  padding: 3px 9px;
  background: linear-gradient(180deg, #fff 0%, #e0e0e0 100%);
  color: #333;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 700;
  font-family: monospace;
  box-shadow: 0 2px 0 #999, 0 3px 6px rgba(0, 0, 0, 0.3);
  border: 1px solid #bbb;
}

.hud-bottom {
  position: absolute;
  bottom: 140px;
  left: 0;
  right: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: none;
}

.start-hint,
.run-hint,
.result-panel {
  pointer-events: auto;
}

.start-hint {
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
  border-radius: 24px;
  padding: 28px 48px;
  text-align: center;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.start-icon {
  font-size: 56px;
  margin-bottom: 12px;
}

.start-text {
  font-size: 24px;
  font-weight: 700;
  margin-bottom: 8px;
}

.start-sub {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.7);
}

.run-hint {
  background: rgba(244, 67, 54, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 14px 28px;
  color: white;
  font-size: 18px;
  font-weight: 600;
  box-shadow: 0 4px 20px rgba(244, 67, 54, 0.4);
}

.board-warning {
  margin-top: 6px;
  font-size: 14px;
  animation: shake 0.3s ease-in-out infinite;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
}

.result-panel {
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  padding: 32px 48px;
  text-align: center;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 15px 50px rgba(0, 0, 0, 0.4);
  min-width: 320px;
}

.result-foul,
.result-success {
  margin-bottom: 20px;
}

.foul-icon,
.success-icon {
  font-size: 56px;
  margin-bottom: 12px;
}

.foul-text {
  font-size: 22px;
  font-weight: 700;
  color: #FF5252;
}

.success-text {
  font-size: 22px;
  font-weight: 600;
}

.distance-num {
  font-size: 40px;
  font-weight: 800;
  color: #69F0AE;
  margin: 0 6px;
}

.new-record {
  margin-top: 10px;
  font-size: 18px;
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
  padding: 14px 40px;
  font-size: 18px;
  font-weight: 700;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  letter-spacing: 1px;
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
  bottom: 20px;
  right: 30px;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(10px);
  border-radius: 14px;
  padding: 14px 20px;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  pointer-events: none;
}

.help-title {
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 8px;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 0.5px;
}

.help-items {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.help-item {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.75);
}

.help-item kbd {
  margin-right: 3px;
}
</style>
