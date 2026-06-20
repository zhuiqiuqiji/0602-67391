<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import LongJumpGame from '@/components/LongJumpGame.vue'
import { TRAINING_DRILL_INFO } from '@/utils/constants'
import type { TrainingDrill } from '@/utils/constants'

const router = useRouter()
const gameRef = ref<InstanceType<typeof LongJumpGame> | null>(null)
const currentDrill = ref<TrainingDrill | null>(null)
const drillScores: Record<TrainingDrill, { attempts: number; successes: number; last: string | null }> = {
  rhythm: { attempts: 0, successes: 0, last: null },
  power: { attempts: 0, successes: 0, last: null },
  landing: { attempts: 0, successes: 0, last: null },
}

const drillList = computed(() => {
  const keys: TrainingDrill[] = ['rhythm', 'power', 'landing']
  return keys.map((k) => ({
    id: k,
    ...TRAINING_DRILL_INFO[k],
    score: drillScores[k],
  }))
})

const selectDrill = (id: TrainingDrill) => {
  currentDrill.value = id
  drillScores[id].attempts++
}

const finishDrill = () => {
  if (!currentDrill.value) return
  const drill = currentDrill.value
  if (gameRef.value) {
    const dist = gameRef.value.currentDistance as number
    const foul = gameRef.value.isFouled as boolean
    let passed = false
    if (drill === 'rhythm') passed = !foul && dist > 5
    else if (drill === 'power') passed = !foul && dist > 6.5
    else if (drill === 'landing') passed = !foul && dist > 6
    if (passed) {
      drillScores[drill].successes++
      drillScores[drill].last = `✔ ${dist.toFixed(2)}m`
    } else {
      drillScores[drill].last = foul ? '✘ 犯规' : `✘ ${dist.toFixed(2)}m`
    }
  }
}

const handleGameFinish = () => {
  setTimeout(() => finishDrill(), 100)
}

const goBack = () => {
  if (currentDrill.value) {
    currentDrill.value = null
    gameRef.value?.reset()
  } else {
    router.push('/')
  }
}
</script>

<template>
  <div class="page-wrap">
    <button class="back-btn" @click="goBack">{{ currentDrill ? '← 训练列表' : '← 返回菜单' }}</button>

    <div v-if="!currentDrill" class="drill-select">
      <header class="title">
        <h1>🎯 专项训练</h1>
        <p>选择训练模块，逐项提升你的跳远技术</p>
      </header>

      <div class="drill-cards">
        <div
          v-for="d in drillList"
          :key="d.id"
          class="drill-card"
          @click="selectDrill(d.id)"
        >
          <div class="card-head">
            <h2>{{ d.title }}</h2>
            <div class="score-badge">
              {{ d.score.successes }} / {{ d.score.attempts }}
            </div>
          </div>
          <p class="desc">{{ d.desc }}</p>
          <div class="goal">🎯 目标：{{ d.goal }}</div>
          <div v-if="d.score.last" class="last" :class="d.score.last.startsWith('✔') ? 'ok' : 'bad'">
            上一次：{{ d.score.last }}
          </div>
          <button class="start-btn">开始训练 →</button>
        </div>
      </div>
    </div>

    <div v-else class="drill-run">
      <div class="title-bar">
        <h1>{{ TRAINING_DRILL_INFO[currentDrill].title }} 训练</h1>
        <p>{{ TRAINING_DRILL_INFO[currentDrill].goal }}</p>
      </div>
      <div class="game-area">
        <LongJumpGame
          ref="gameRef"
          :wind-enabled="currentDrill !== 'rhythm'"
          :show-controls-help="true"
          :on-finish="handleGameFinish"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(160deg, #093028 0%, #237A57 100%);
  color: white;
  padding: 24px 32px;
  position: relative;
  overflow-x: hidden;
}
.page-wrap:has(.drill-run) {
  padding: 0;
  height: 100vh;
  overflow: hidden;
}
.back-btn {
  position: fixed;
  top: 18px;
  left: 20px;
  z-index: 100;
  padding: 9px 18px;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(10px);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}
.back-btn:hover { background: rgba(255,255,255,0.22); }
.title {
  max-width: 1100px;
  margin: 30px auto 28px;
  text-align: center;
}
.title h1 {
  font-size: 34px;
  font-weight: 900;
  letter-spacing: 2px;
  margin-bottom: 8px;
}
.title p {
  font-size: 14px;
  color: rgba(255,255,255,0.7);
  letter-spacing: 0.6px;
}
.drill-cards {
  max-width: 1100px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}
.drill-card {
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 20px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s;
}
.drill-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 14px 40px rgba(0,0,0,0.4);
  border-color: rgba(56, 239, 125, 0.5);
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.card-head h2 {
  font-size: 22px;
  font-weight: 800;
}
.score-badge {
  padding: 5px 12px;
  background: rgba(56, 239, 125, 0.15);
  border: 1px solid rgba(56, 239, 125, 0.4);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: #69F0AE;
}
.desc {
  font-size: 13px;
  color: rgba(255,255,255,0.75);
  line-height: 1.6;
  margin-bottom: 14px;
}
.goal {
  font-size: 12.5px;
  padding: 8px 12px;
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.25);
  border-radius: 10px;
  margin-bottom: 14px;
  color: #FFE082;
}
.last {
  font-size: 12px;
  margin-bottom: 14px;
  padding: 5px 0;
}
.last.ok { color: #69F0AE; }
.last.bad { color: #EF9A9A; }
.start-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  border: none;
  color: white;
  font-weight: 700;
  border-radius: 12px;
  cursor: pointer;
  letter-spacing: 1px;
}
.title-bar {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  text-align: center;
  color: white;
  pointer-events: none;
}
.title-bar h1 {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 1px;
}
.title-bar p {
  font-size: 11px;
  color: rgba(255,255,255,0.7);
  margin-top: 2px;
}
.game-area {
  width: 100%;
  height: 100%;
}
</style>
