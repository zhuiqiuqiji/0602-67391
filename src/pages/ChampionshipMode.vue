<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import LongJumpGame from '@/components/LongJumpGame.vue'
import { useMatch } from '@/composables/useMatch'
import { CHAMPIONSHIP, PHYSICS, PLAYER_ATHLETE, WIND } from '@/utils/constants'
import type { AirAction, ATHLETE } from '@/utils/constants'

const router = useRouter()
const gameRef = ref<InstanceType<typeof LongJumpGame> | null>(null)
const {
  stage,
  currentRound,
  currentAthleteIndex,
  participants,
  results,
  hostEvent,
  totalRoundsForStage,
  currentStageAthletes,
  currentAthlete,
  rankedAll,
  podium,
  initChampionship,
  recordJump,
  advanceAthlete,
  runAIAthlete,
  playerRoundDone,
} = useMatch()

const phase = ref<'intro' | 'player-jump' | 'ai-progress' | 'award'>('intro')
const aiProcessingMessage = ref('')
const pendingPlayerDistance = ref(0)
const pendingPlayerFoul = ref(false)
const pendingPlayerWind = ref(0)

const stageLabel = computed(() => {
  if (stage.value === 'qualifying') return '资格赛'
  if (stage.value === 'final') return '决赛'
  return '已结束'
})

const roundLabel = computed(() => {
  if (stage.value === 'finished') return ''
  return `第 ${currentRound.value + 1} / ${totalRoundsForStage.value} 轮`
})

const stageRoundsCount = computed(() =>
  stage.value === 'qualifying' ? CHAMPIONSHIP.QUALIFYING_ROUNDS : CHAMPIONSHIP.FINAL_ROUNDS
)

const sortedAthletes = computed(() =>
  [...currentStageAthletes.value]
    .map((a) => ({ athlete: a, result: results.value[a.id] }))
    .sort((a, b) => (b.result?.best ?? -1) - (a.result?.best ?? -1))
)

const startTournament = () => {
  initChampionship()
  phase.value = 'intro'
  setTimeout(() => beginRound(), 2200)
}

const generateWind = (): number => {
  return +(WIND.MIN + Math.random() * (WIND.MAX - WIND.MIN)).toFixed(1)
}

const beginRound = () => {
  const firstIsPlayer = currentAthlete.value?.id === PLAYER_ATHLETE.id
  if (firstIsPlayer) {
    phase.value = 'player-jump'
    nextTick(() => gameRef.value?.reset())
  } else {
    phase.value = 'ai-progress'
    runAIQueue()
  }
}

const runAIQueue = () => {
  if (stage.value === 'finished') {
    phase.value = 'award'
    return
  }
  const cur = currentAthlete.value
  if (!cur) return
  if (cur.id === PLAYER_ATHLETE.id) {
    phase.value = 'player-jump'
    nextTick(() => gameRef.value?.reset())
    return
  }
  aiProcessingMessage.value = `${cur.flag} ${cur.name} 正在比赛…`
  const windReading = generateWind()
  setTimeout(() => {
    runAIAthlete('pro', windReading)
    advanceAthlete()
    setTimeout(() => {
      const nxt = currentAthlete.value
      if (stage.value === 'finished') {
        phase.value = 'award'
      } else if (nxt && nxt.id !== PLAYER_ATHLETE.id) {
        runAIQueue()
      } else {
        if (nxt?.id === PLAYER_ATHLETE.id) {
          phase.value = 'player-jump'
          nextTick(() => gameRef.value?.reset())
        } else if (!nxt) {
          phase.value = 'award'
        } else {
          runAIQueue()
        }
      }
    }, 450)
  }, 1000)
}

const onPlayerFinish = (res: { distance: number | null; isFoul: boolean; wind: number; action: AirAction }) => {
  pendingPlayerDistance.value = res.distance ?? 0
  pendingPlayerFoul.value = res.isFoul
  pendingPlayerWind.value = res.wind
  setTimeout(() => {
    recordJump(
      PLAYER_ATHLETE.id,
      currentRound.value,
      res.distance,
      res.wind,
      res.isFoul
    )
    playerRoundDone()
    phase.value = 'ai-progress'
    setTimeout(() => runAIQueue(), 400)
  }, 1500)
}

watch(stage, (s) => {
  if (s === 'finished') phase.value = 'award'
})

const getMedalColor = (rank: number) => {
  if (rank === 1) return '#FFD700'
  if (rank === 2) return '#C0C0C0'
  if (rank === 3) return '#CD7F32'
  return '#555'
}

const backHome = () => router.push('/')
const restart = () => {
  phase.value = 'intro'
  startTournament()
}

const formatCell = (row: { athlete: ATHLETE }, roundIdx: number) => {
  const r = results.value[row.athlete.id]
  if (!r) return { text: '—', cls: '' }
  const foul = r.foulFlags[roundIdx]
  const v = r.distances[roundIdx]
  const wind = r.windReadings[roundIdx]
  if (foul) return { text: 'X', cls: 'foul' }
  if (v === null) return { text: '—', cls: '' }
  const illegal = Math.abs(wind) > PHYSICS.WIND_AID_LEGAL_LIMIT
  return { text: v.toFixed(2), cls: illegal ? 'illegal' : '' }
}

const bestDisplay = (row: { athlete: ATHLETE }) => {
  const r = results.value[row.athlete.id]
  if (!r || r.best === null) return { text: '—', illegal: false }
  const illegal = r.validBest === null && r.best !== null
  return { text: r.best.toFixed(2) + 'm', illegal }
}

startTournament()
</script>

<template>
  <div class="page-wrap">
    <button class="back-btn" @click="backHome">← 退出比赛</button>

    <div v-if="phase === 'intro'" class="intro">
      <div class="intro-box">
        <div class="event-name">🏟️ {{ hostEvent }}</div>
        <h1>男子跳远 {{ stageLabel }}</h1>
        <div class="participants-count">{{ participants.length }} 位选手参赛</div>
        <div class="rounds-info">
          <div>资格赛 3 轮 → 前 8 名晋级决赛</div>
          <div>决赛 6 轮，取最佳成绩决胜负</div>
        </div>
        <div class="countdown">比赛即将开始…</div>
      </div>
    </div>

    <template v-else-if="phase === 'player-jump'">
      <div class="top-bar">
        <div class="champ-info">
          <div class="stage">{{ stageLabel }}</div>
          <div class="round">{{ roundLabel }}</div>
        </div>
        <div class="order">
          <div class="order-label">
            当前选手 · 第 {{ currentAthleteIndex + 1 }} / {{ currentStageAthletes.length }}
          </div>
          <div class="current-tag you">
            <span class="flag">{{ PLAYER_ATHLETE.flag }}</span>
            <span class="nm">YOU</span>
          </div>
        </div>
      </div>
      <div class="game-area">
        <LongJumpGame
          ref="gameRef"
          :wind-enabled="true"
          :show-controls-help="true"
          :athlete-color="PLAYER_ATHLETE.color"
          :on-finish="onPlayerFinish"
        />
      </div>
      <div class="leaderboard">
        <div class="lb-title">实时成绩榜</div>
        <div class="lb-table">
          <div class="lb-header">
            <div class="col pos">#</div>
            <div class="col name">选手</div>
            <div v-for="i in stageRoundsCount" :key="i" class="col r">R{{ i }}</div>
            <div class="col best">最佳</div>
          </div>
          <div
            v-for="(row, idx) in sortedAthletes"
            :key="row.athlete.id"
            class="lb-row"
            :class="{
              you: row.athlete.id === PLAYER_ATHLETE.id,
              active: row.athlete.id === PLAYER_ATHLETE.id,
            }"
          >
            <div class="col pos">{{ idx + 1 }}</div>
            <div class="col name">
              <span class="fl">{{ row.athlete.flag }}</span>
              <span>{{ row.athlete.name }}</span>
            </div>
            <div
              v-for="i in stageRoundsCount"
              :key="'r' + i"
              class="cell"
              :class="formatCell(row, i - 1).cls"
            >
              {{ formatCell(row, i - 1).text }}
            </div>
            <div
              class="col best"
              :class="{ invalid: bestDisplay(row).illegal }"
            >
              {{ bestDisplay(row).text }}
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else-if="phase === 'ai-progress'" class="ai-phase">
      <div class="top-bar">
        <div class="champ-info">
          <div class="stage">{{ stageLabel }}</div>
          <div class="round">{{ roundLabel }}</div>
        </div>
        <div class="processing">
          {{ aiProcessingMessage || '准备中…' }}
        </div>
      </div>
      <div class="leaderboard wide">
        <div class="lb-title">实时成绩榜</div>
        <div class="lb-table">
          <div class="lb-header">
            <div class="col pos">#</div>
            <div class="col name">选手</div>
            <div v-for="i in stageRoundsCount" :key="i" class="col r">R{{ i }}</div>
            <div class="col best">最佳</div>
          </div>
          <div
            v-for="(row, idx) in sortedAthletes"
            :key="row.athlete.id"
            class="lb-row"
            :class="{
              you: row.athlete.id === PLAYER_ATHLETE.id,
              active: row.athlete.id === currentAthlete?.id,
            }"
          >
            <div class="col pos">{{ idx + 1 }}</div>
            <div class="col name">
              <span class="fl">{{ row.athlete.flag }}</span>
              <span>{{ row.athlete.name }}</span>
            </div>
            <div
              v-for="i in stageRoundsCount"
              :key="'r' + i"
              class="cell"
              :class="formatCell(row, i - 1).cls"
            >
              {{ formatCell(row, i - 1).text }}
            </div>
            <div
              class="col best"
              :class="{ invalid: bestDisplay(row).illegal }"
            >
              {{ bestDisplay(row).text }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="phase === 'award'" class="award">
      <div class="award-header">
        <div class="event-name">{{ hostEvent }}</div>
        <h1>🏆 颁奖仪式</h1>
        <p>男子跳远决赛 · 最终成绩</p>
      </div>

      <div class="podium">
        <div v-for="p in podium" :key="p.athlete.id" class="podium-block" :class="'rank' + p.rank">
          <div class="p-flag">{{ p.athlete.flag }}</div>
          <div class="p-name">{{ p.athlete.name }}</div>
          <div class="p-country">{{ p.athlete.country }}</div>
          <div class="p-dist">
            <span v-if="p.result.best">{{ p.result.best.toFixed(2) }}m</span>
            <span v-else class="nf">无有效成绩</span>
          </div>
          <div class="podium-stand" :style="{ backgroundColor: getMedalColor(p.rank) }">
            <span class="medal">{{ p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : '🥉' }}</span>
          </div>
        </div>
      </div>

      <div class="final-ranks">
        <div class="rank-title">最终排名</div>
        <div
          v-for="p in rankedAll"
          :key="p.athlete.id"
          class="rank-row"
          :class="{ you: p.athlete.id === PLAYER_ATHLETE.id }"
        >
          <div class="r-pos" :style="{ color: getMedalColor(p.rank) }">{{ p.rank }}</div>
          <div class="r-flag">{{ p.athlete.flag }}</div>
          <div class="r-info">
            <div class="nm">{{ p.athlete.name }}</div>
            <div class="ct">{{ p.athlete.country }}</div>
          </div>
          <div class="r-best">
            <span v-if="p.result.best">{{ p.result.best.toFixed(2) }}m</span>
            <span v-else class="nf">—</span>
          </div>
        </div>
      </div>

      <div class="final-actions">
        <button class="btn main" @click="restart">🔁 再来一届</button>
        <button class="btn alt" @click="backHome">返回菜单</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #1a1238 0%, #3d1e5c 60%, #5b2d7d 100%);
  color: white;
  position: relative;
  overflow-x: hidden;
}
.back-btn {
  position: fixed;
  top: 14px;
  left: 16px;
  z-index: 300;
  padding: 7px 14px;
  background: rgba(255,255,255,0.1);
  backdrop-filter: blur(10px);
  color: white;
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 9px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
}
.intro {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.intro-box {
  text-align: center;
  padding: 50px 60px;
  background: rgba(0,0,0,0.45);
  backdrop-filter: blur(20px);
  border-radius: 28px;
  border: 1px solid rgba(255,215,0,0.35);
  box-shadow: 0 20px 80px rgba(0,0,0,0.5);
}
.event-name {
  font-size: 14px;
  color: #FFD700;
  letter-spacing: 3px;
  margin-bottom: 18px;
}
.intro-box h1 {
  font-size: 52px;
  font-weight: 900;
  letter-spacing: 4px;
  background: linear-gradient(135deg, #FFD700, #FFA500, #FF6347);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 22px;
}
.participants-count {
  font-size: 16px;
  color: rgba(255,255,255,0.75);
  margin-bottom: 24px;
}
.rounds-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 32px;
  color: rgba(255,255,255,0.65);
  font-size: 14px;
}
.countdown {
  font-size: 20px;
  font-weight: 700;
  color: #69F0AE;
  letter-spacing: 3px;
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  0%,100% { opacity: 0.5; }
  50% { opacity: 1; }
}
.top-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 150;
  padding: 10px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(180deg, rgba(0,0,0,0.7) 0%, transparent 100%);
  height: 70px;
}
.champ-info {
  display: flex;
  align-items: center;
  gap: 16px;
}
.stage {
  font-size: 18px;
  font-weight: 800;
  color: #FFD700;
  letter-spacing: 2px;
  padding: 6px 16px;
  background: rgba(255,215,0,0.12);
  border: 1px solid rgba(255,215,0,0.35);
  border-radius: 10px;
}
.round {
  font-size: 14px;
  color: rgba(255,255,255,0.7);
  letter-spacing: 1px;
}
.order {
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-end;
}
.order-label {
  font-size: 12px;
  color: rgba(255,255,255,0.6);
}
.current-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(255,255,255,0.1);
  border-radius: 10px;
  font-weight: 700;
  border: 1px solid rgba(255,255,255,0.2);
}
.current-tag.you {
  background: rgba(105, 240, 174, 0.12);
  border-color: rgba(105, 240, 174, 0.5);
  color: #69F0AE;
}
.processing {
  padding: 8px 18px;
  background: rgba(255, 152, 0, 0.2);
  border: 1px solid rgba(255, 152, 0, 0.4);
  border-radius: 10px;
  font-size: 14px;
  animation: pulse 1s infinite;
}
.game-area {
  width: 100%;
  height: 100vh;
  padding-top: 55px;
  box-sizing: border-box;
}
.ai-phase {
  min-height: 100vh;
  padding: 90px 20px 40px;
}
.leaderboard {
  position: absolute;
  right: 20px;
  bottom: 20px;
  width: 620px;
  max-width: calc(100% - 40px);
  background: rgba(0,0,0,0.55);
  backdrop-filter: blur(16px);
  border-radius: 14px;
  padding: 12px 14px 14px;
  border: 1px solid rgba(255,255,255,0.08);
  z-index: 100;
  color: white;
}
.leaderboard.wide {
  position: static;
  width: min(1060px, 100%);
  margin: 0 auto;
}
.lb-title {
  font-size: 12px;
  letter-spacing: 2px;
  color: rgba(255,255,255,0.65);
  margin-bottom: 8px;
  font-weight: 700;
}
.lb-table {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
}
.lb-header, .lb-row {
  display: grid;
  grid-template-columns: 30px 140px repeat(6, 1fr) 72px;
  gap: 4px;
  align-items: center;
}
.lb-header {
  font-size: 10px;
  letter-spacing: 1.2px;
  color: rgba(255,255,255,0.5);
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.col.pos { text-align: center; font-weight: 800; }
.col.best { text-align: right; }
.col.r, .cell { text-align: center; }
.lb-row {
  padding: 5px 4px;
  border-radius: 6px;
}
.lb-row.you { background: rgba(105, 240, 174, 0.12); }
.lb-row.active { background: rgba(255, 152, 0, 0.25); box-shadow: inset 2px 0 0 #FF9800; }
.cell { padding: 2px 0; }
.cell.foul { color: #FF5252; font-weight: 700; }
.cell.illegal { color: #FFD54F; }
.lb-row .col.name .fl { margin-right: 6px; }
.lb-row .col.best {
  font-weight: 800;
  color: #FFD700;
}
.lb-row .col.best.invalid {
  color: #FFD54F;
  text-decoration: line-through rgba(255, 82, 82, 0.6);
}
.award {
  min-height: 100vh;
  padding: 60px 40px 40px;
  text-align: center;
}
.award-header { margin-bottom: 48px; }
.award-header .event-name { color: #FFD700; letter-spacing: 4px; font-size: 13px; margin-bottom: 12px; }
.award-header h1 {
  font-size: 44px; font-weight: 900; letter-spacing: 3px; color: #FFD700; margin-bottom: 10px;
}
.award-header p { color: rgba(255,255,255,0.65); letter-spacing: 1.5px; }
.podium {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 18px;
  margin-bottom: 60px;
  min-height: 280px;
}
.podium-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 180px;
}
.podium-block.rank1 { order: 2; transform: scale(1.08); }
.podium-block.rank2 { order: 1; }
.podium-block.rank3 { order: 3; }
.p-flag { font-size: 50px; margin-bottom: 8px; }
.p-name { font-size: 18px; font-weight: 800; letter-spacing: 0.8px; margin-bottom: 3px; }
.p-country { font-size: 12px; color: rgba(255,255,255,0.65); margin-bottom: 8px; letter-spacing: 1px; }
.p-dist { font-size: 22px; font-weight: 800; color: #69F0AE; margin-bottom: 16px; }
.p-dist .nf { color: rgba(255,255,255,0.4); font-size: 14px; }
.podium-stand {
  width: 100%;
  border-radius: 14px 14px 6px 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 0;
  box-shadow: 0 10px 30px rgba(0,0,0,0.4);
  position: relative;
}
.rank1 .podium-stand { height: 140px; }
.rank2 .podium-stand { height: 100px; }
.rank3 .podium-stand { height: 80px; }
.medal {
  font-size: 40px;
  position: absolute;
  top: -28px;
  filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4));
}
.final-ranks {
  max-width: 700px;
  margin: 0 auto 40px;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(14px);
  border-radius: 18px;
  padding: 20px 24px;
  border: 1px solid rgba(255,255,255,0.08);
}
.rank-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 2px;
  margin-bottom: 14px;
  color: rgba(255,255,255,0.8);
  text-align: left;
}
.rank-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  margin-bottom: 5px;
}
.rank-row.you {
  background: rgba(105, 240, 174, 0.1);
  border: 1px solid rgba(105, 240, 174, 0.35);
}
.r-pos { width: 32px; font-weight: 900; font-size: 18px; }
.r-flag { font-size: 24px; }
.r-info { flex: 1; text-align: left; }
.r-info .nm { font-weight: 700; font-size: 15px; }
.r-info .ct { font-size: 11px; color: rgba(255,255,255,0.55); }
.r-best { font-size: 17px; font-weight: 800; color: #FFD700; }
.r-best .nf { color: rgba(255,255,255,0.4); font-weight: 500; }
.final-actions {
  display: flex;
  justify-content: center;
  gap: 16px;
}
.btn {
  padding: 13px 32px;
  border-radius: 12px;
  border: none;
  color: white;
  font-weight: 700;
  letter-spacing: 1px;
  cursor: pointer;
  font-size: 15px;
}
.btn.main {
  background: linear-gradient(135deg, #F7971E, #FFD200);
  color: #3a2500;
  box-shadow: 0 6px 20px rgba(255, 170, 0, 0.4);
}
.btn.alt {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.2);
}
</style>
