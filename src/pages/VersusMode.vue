<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import LongJumpGame from '@/components/LongJumpGame.vue'
import { simulateAIJump } from '@/composables/useAIOpponent'
import { ATHLETES_POOL } from '@/utils/constants'
import type { AIDifficulty, ATHLETE } from '@/utils/constants'

const router = useRouter()
const gameRef = ref<InstanceType<typeof LongJumpGame> | null>(null)
const phase = ref<'select' | 'play' | 'result'>('select')
const difficulty = ref<AIDifficulty>('normal')
const opponent = ref<ATHLETE | null>(null)
const playerResult = ref<{ distance: number | null; wind: number; foul: boolean } | null>(null)
const aiResult = ref<ReturnType<typeof simulateAIJump> | null>(null)

const diffs: Array<{ id: AIDifficulty; label: string; desc: string; stars: number; color: string }> = [
  { id: 'easy', label: '新秀', desc: '适合刚入门的新手', stars: 1, color: '#4CAF50' },
  { id: 'normal', label: '职业', desc: '标准比赛强度', stars: 2, color: '#2196F3' },
  { id: 'hard', label: '精英', desc: '世界一流水平', stars: 3, color: '#FF9800' },
  { id: 'pro', label: '传奇', desc: '世界纪录保持者级', stars: 4, color: '#F44336' },
]

const startMatch = () => {
  if (!opponent.value) return
  phase.value = 'play'
  playerResult.value = null
  aiResult.value = null
}

const onGameFinish = (res: { distance: number | null; isFoul: boolean; wind: number }) => {
  playerResult.value = { distance: res.distance, wind: res.wind, foul: res.isFoul }
  setTimeout(() => {
    if (opponent.value) {
      aiResult.value = simulateAIJump(opponent.value, difficulty.value, res.wind)
    }
    phase.value = 'result'
  }, 1200)
}

const playerWins = computed(() => {
  if (!playerResult.value || !aiResult.value) return null
  const p = playerResult.value.foul ? -1 : playerResult.value.distance ?? -1
  const a = aiResult.value.isFoul ? -1 : aiResult.value.distance ?? -1
  return p >= a
})

const pickRandomOpponent = () => {
  const pool = ATHLETES_POOL.filter((a) => {
    if (difficulty.value === 'easy') return a.pb < 8.5
    if (difficulty.value === 'normal') return a.pb >= 8.3 && a.pb < 8.7
    if (difficulty.value === 'hard') return a.pb >= 8.5
    return a.pb >= 8.85
  })
  opponent.value = pool[Math.floor(Math.random() * pool.length)] ?? ATHLETES_POOL[0]
}

watch(difficulty, () => pickRandomOpponent(), { immediate: true })

const backHome = () => router.push('/')
const rematch = () => {
  phase.value = 'select'
  pickRandomOpponent()
  gameRef.value?.reset()
}
</script>

<template>
  <div class="page-wrap">
    <button class="back-btn" @click="phase === 'select' ? backHome() : phase = 'select'">← 返回</button>

    <div v-if="phase === 'select'" class="select-view">
      <header class="title">
        <h1>🤖 AI 对战</h1>
        <p>选择难度，与AI选手进行一决胜战</p>
      </header>

      <div class="selector-block">
        <div class="block-title">难度选择</div>
        <div class="diff-grid">
          <div
            v-for="d in diffs"
            :key="d.id"
            class="diff-card"
            :class="{ active: difficulty === d.id }"
            @click="difficulty = d.id"
          >
            <div class="diff-label" :style="{ color: d.color }">{{ d.label }}</div>
            <div class="diff-stars">
              <span v-for="i in 4" :key="i" :class="{ on: i <= d.stars }">★</span>
            </div>
            <div class="diff-desc">{{ d.desc }}</div>
          </div>
        </div>
      </div>

      <div class="selector-block">
        <div class="block-title">本轮对手</div>
        <div v-if="opponent" class="opponent-card" :style="{ borderColor: opponent.color }">
          <div class="flag">{{ opponent.flag }}</div>
          <div class="opp-info">
            <div class="name">{{ opponent.name }}</div>
            <div class="country">{{ opponent.country }} · PB {{ opponent.pb }}m</div>
          </div>
          <button class="swap-btn" @click.stop="pickRandomOpponent">换一个</button>
        </div>
      </div>

      <div class="start-wrap">
        <button class="start-fight-btn" :disabled="!opponent" @click="startMatch">⚔️ 开始对战</button>
      </div>
    </div>

    <div v-else class="run-view">
      <div class="top-strip">
        <div class="player-col you">
          <div class="flag">🇨🇳</div>
          <div class="meta">
            <div class="pname">YOU</div>
            <div class="pres" v-if="playerResult">
              {{ playerResult.foul ? '犯规' : (playerResult.distance !== null ? playerResult.distance.toFixed(2) + 'm' : '—') }}
            </div>
          </div>
        </div>
        <div class="vs">VS</div>
        <div class="player-col cpu">
          <div v-if="opponent" class="flag">{{ opponent.flag }}</div>
          <div class="meta">
            <div class="pname">{{ opponent?.name }}</div>
            <div class="pres" v-if="phase === 'result' && aiResult">
              {{ aiResult.isFoul ? '犯规' : (aiResult.distance !== null ? aiResult.distance.toFixed(2) + 'm' : '—') }}
            </div>
            <div class="pres pending" v-else-if="phase === 'play'">进行中…</div>
          </div>
        </div>
      </div>

      <div class="game-area">
        <LongJumpGame
          v-if="phase === 'play'"
          ref="gameRef"
          :wind-enabled="true"
          :show-controls-help="true"
          :on-finish="onGameFinish"
        />
        <div v-else class="result-panel">
          <div class="winner-banner" :class="{ win: playerWins, lose: !playerWins }">
            <span v-if="playerWins">🏆 你赢了！</span>
            <span v-else>😢 再接再厉</span>
          </div>
          <div class="score-grid">
            <div class="score you">
              <div class="lbl">你</div>
              <div class="dist" :class="{ foul: playerResult?.foul }">
                {{ playerResult?.foul ? 'FOUL' : (playerResult?.distance?.toFixed(2) ?? '—') + 'm' }}
              </div>
              <div class="wind">风速 {{ playerResult?.wind.toFixed(1) }} m/s</div>
            </div>
            <div class="vs-big">VS</div>
            <div class="score cpu">
              <div class="lbl">{{ opponent?.name }}</div>
              <div class="dist" :class="{ foul: aiResult?.isFoul }">
                {{ aiResult?.isFoul ? 'FOUL' : (aiResult?.distance?.toFixed(2) ?? '—') + 'm' }}
              </div>
              <div class="wind">风速 {{ aiResult?.windReading.toFixed(1) }} m/s</div>
            </div>
          </div>
          <div class="actions">
            <button class="btn" @click="rematch">再来一局</button>
            <button class="btn alt" @click="backHome">返回菜单</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(160deg, #3a1c71 0%, #d76d77 50%, #ffaf7b 100%);
  color: white;
  padding: 24px 32px;
  position: relative;
}
.page-wrap:has(.run-view) {
  padding: 0;
  height: 100vh;
  overflow: hidden;
  background: #2a1a4a;
}
.back-btn {
  position: fixed;
  top: 18px;
  left: 20px;
  z-index: 200;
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
.title {
  max-width: 1000px;
  margin: 30px auto 26px;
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
  color: rgba(255,255,255,0.75);
}
.selector-block {
  max-width: 1000px;
  margin: 0 auto 28px;
}
.block-title {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  margin-bottom: 12px;
  color: rgba(255,255,255,0.85);
}
.diff-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
}
.diff-card {
  background: rgba(0,0,0,0.3);
  backdrop-filter: blur(10px);
  border: 2px solid transparent;
  border-radius: 16px;
  padding: 18px 16px;
  cursor: pointer;
  transition: all 0.25s;
}
.diff-card.active {
  border-color: white;
  background: rgba(255,255,255,0.12);
  transform: translateY(-2px);
}
.diff-label {
  font-size: 20px;
  font-weight: 800;
  margin-bottom: 6px;
}
.diff-stars {
  letter-spacing: 3px;
  margin-bottom: 8px;
  font-size: 16px;
  color: rgba(255,255,255,0.25);
}
.diff-stars .on { color: #FFD700; }
.diff-desc {
  font-size: 12px;
  color: rgba(255,255,255,0.65);
  line-height: 1.5;
}
.opponent-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 18px 20px;
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(12px);
  border-radius: 18px;
  border: 2px solid;
}
.opponent-card .flag {
  font-size: 46px;
}
.opp-info { flex: 1; }
.opp-info .name {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.5px;
}
.opp-info .country {
  font-size: 13px;
  color: rgba(255,255,255,0.65);
  margin-top: 3px;
}
.swap-btn {
  padding: 8px 16px;
  background: rgba(255,255,255,0.12);
  border: 1px solid rgba(255,255,255,0.2);
  color: white;
  border-radius: 10px;
  cursor: pointer;
  font-weight: 600;
  font-size: 12px;
}
.start-wrap {
  text-align: center;
  margin: 32px auto;
  max-width: 1000px;
}
.start-fight-btn {
  padding: 16px 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 14px;
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
  letter-spacing: 2px;
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.45);
}
.start-fight-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.top-strip {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 150;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 100%);
}
.player-col {
  display: flex;
  align-items: center;
  gap: 12px;
  color: white;
}
.player-col .flag {
  font-size: 34px;
  filter: drop-shadow(0 2px 6px rgba(0,0,0,0.4));
}
.player-col .meta { display: flex; flex-direction: column; gap: 2px; }
.player-col .pname { font-weight: 800; font-size: 15px; letter-spacing: 1px; }
.player-col.you .pname { color: #69F0AE; }
.player-col.cpu .pname { color: #EF9A9A; }
.player-col .pres {
  font-size: 18px;
  font-weight: 700;
  color: #FFD700;
}
.player-col .pres.pending { color: rgba(255,255,255,0.5); font-size: 12px; }
.vs {
  font-size: 22px;
  font-weight: 900;
  color: #FFD700;
  letter-spacing: 3px;
  padding: 6px 16px;
  background: rgba(0,0,0,0.5);
  border-radius: 10px;
}
.game-area {
  width: 100%;
  height: 100%;
  position: relative;
  padding-top: 70px;
  box-sizing: border-box;
}
.result-panel {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 40px;
}
.winner-banner {
  font-size: 52px;
  font-weight: 900;
  letter-spacing: 4px;
  padding: 20px 60px;
  border-radius: 24px;
  backdrop-filter: blur(20px);
}
.winner-banner.win {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.25), rgba(255, 152, 0, 0.25));
  color: #FFD700;
  border: 2px solid rgba(255, 215, 0, 0.5);
  animation: glow 1.2s ease-in-out infinite alternate;
}
.winner-banner.lose {
  background: rgba(200, 50, 50, 0.25);
  color: #EF9A9A;
  border: 2px solid rgba(200, 50, 50, 0.5);
}
@keyframes glow {
  from { text-shadow: 0 0 10px #FFD700; box-shadow: 0 0 30px rgba(255, 215, 0, 0.3); }
  to { text-shadow: 0 0 30px #FFD700, 0 0 50px #FFA500; box-shadow: 0 0 50px rgba(255, 215, 0, 0.5); }
}
.score-grid {
  display: flex;
  align-items: center;
  gap: 40px;
  padding: 30px 50px;
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  border: 1px solid rgba(255,255,255,0.1);
}
.score {
  text-align: center;
  min-width: 180px;
}
.score .lbl {
  font-size: 14px;
  letter-spacing: 2px;
  color: rgba(255,255,255,0.6);
  margin-bottom: 10px;
}
.score .dist {
  font-size: 48px;
  font-weight: 900;
  color: #69F0AE;
}
.score.cpu .dist { color: #EF9A9A; }
.score .dist.foul {
  color: #F44336 !important;
  font-size: 32px;
  line-height: 48px;
  letter-spacing: 3px;
}
.score .wind {
  font-size: 12px;
  color: rgba(255,255,255,0.55);
  margin-top: 6px;
  letter-spacing: 0.5px;
}
.vs-big {
  font-size: 28px;
  font-weight: 900;
  color: #FFD700;
}
.actions {
  display: flex;
  gap: 16px;
}
.btn {
  padding: 13px 32px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: white;
  border-radius: 12px;
  font-weight: 700;
  cursor: pointer;
  letter-spacing: 1px;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}
.btn.alt {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.2);
  box-shadow: none;
}
</style>
