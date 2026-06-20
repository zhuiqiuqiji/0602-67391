<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import LongJumpGame from '@/components/LongJumpGame.vue'
import type { AirAction } from '@/utils/constants'

const router = useRouter()
const phase = ref<'lobby' | 'create' | 'waiting' | 'play' | 'result'>('lobby')
const matchMode = ref<'online' | 'local'>('online')
const gameRef = ref<InstanceType<typeof LongJumpGame> | null>(null)

// 在线房间模拟
const roomId = ref('')
const isHost = ref(false)
const players = ref<Array<{ id: string; name: string; ready: boolean; isSelf: boolean }>>([])

// 本地双人 & 比赛通用
const totalRounds = 6
const currentRound = ref(0)
const currentPlayerIdx = ref(0)
interface PlayerResult {
  name: string
  flag: string
  color: string
  rounds: Array<{ distance: number | null; foul: boolean; wind: number }>
  best: number | null
}
const playerResults = ref<PlayerResult[]>([])
const lastJumpResult = ref<{ player: string; distance: number | null; foul: boolean; wind: number } | null>(null)

const generateRoomId = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

const createRoom = () => {
  roomId.value = generateRoomId()
  isHost.value = true
  matchMode.value = 'online'
  players.value = [
    { id: 'p1', name: '你（房主）', ready: true, isSelf: true },
  ]
  setTimeout(() => {
    players.value.push({ id: 'p2', name: '随机匹配用户 #' + Math.floor(Math.random() * 9999), ready: false, isSelf: false })
    phase.value = 'waiting'
    setTimeout(() => {
      if (players.value[1]) players.value[1].ready = true
      setTimeout(() => startMatch(['你', players.value[1]?.name.replace('随机匹配用户', '对手') || '对手'], 'online'), 700)
    }, 2200)
  }, 300)
  phase.value = 'create'
}

const joinRoom = () => {
  roomId.value = generateRoomId()
  isHost.value = false
  matchMode.value = 'online'
  players.value = [
    { id: 'p1', name: '房主', ready: true, isSelf: false },
    { id: 'p2', name: '你', ready: false, isSelf: true },
  ]
  phase.value = 'waiting'
  setTimeout(() => {
    if (players.value[1]) players.value[1].ready = true
    setTimeout(() => startMatch(['房主', '你'], 'online'), 700)
  }, 1800)
}

const startLocal = () => {
  matchMode.value = 'local'
  startMatch(['玩家 1', '玩家 2'], 'local')
}

const startMatch = (names: string[], mode: 'online' | 'local') => {
  currentRound.value = 0
  currentPlayerIdx.value = 0
  lastJumpResult.value = null
  const flags = mode === 'local' ? ['🇨🇳', '🇺🇸'] : ['🇨🇳', '🇯🇵']
  const colors = ['#38ef7d', '#f7971e']
  playerResults.value = names.map((n, i) => ({
    name: n,
    flag: flags[i],
    color: colors[i],
    rounds: Array.from({ length: totalRounds }, () => ({ distance: null, foul: false, wind: 0 })),
    best: null,
  }))
  phase.value = 'play'
  nextTick(() => gameRef.value?.reset())
}

const finishRound = (res: { distance: number | null; isFoul: boolean; wind: number; action: AirAction }) => {
  const player = playerResults.value[currentPlayerIdx.value]
  player.rounds[currentRound.value] = {
    distance: res.isFoul ? null : res.distance,
    foul: res.isFoul,
    wind: res.wind,
  }
  const valid = player.rounds.filter((r) => r.distance !== null).map((r) => r.distance!)
  player.best = valid.length ? Math.max(...valid) : null

  lastJumpResult.value = {
    player: player.name,
    distance: res.isFoul ? null : res.distance,
    foul: res.isFoul,
    wind: res.wind,
  }

  setTimeout(() => {
    if (currentPlayerIdx.value < playerResults.value.length - 1) {
      currentPlayerIdx.value++
      if (isCurrentSelfPlayerForIdx(currentPlayerIdx.value)) {
        nextTick(() => gameRef.value?.reset())
      }
    } else {
      if (currentRound.value < totalRounds - 1) {
        currentRound.value++
        currentPlayerIdx.value = 0
        if (isCurrentSelfPlayerForIdx(0)) {
          nextTick(() => gameRef.value?.reset())
        }
      } else {
        phase.value = 'result'
      }
    }
  }, 1600)
}

// 在线模拟：对手（非自己）的回合自动完成
const isCurrentSelfPlayer = computed(() => isCurrentSelfPlayerForIdx(currentPlayerIdx.value))

const isCurrentSelfPlayerForIdx = (idx: number): boolean => {
  if (matchMode.value === 'local') return true
  const currentName = playerResults.value[idx]?.name
  return !!currentName?.includes('你')
}

// 在线模式下对手回合自动跳
let opponentAutoTimer: number | null = null
watch(
  [() => phase.value, isCurrentSelfPlayer, currentPlayerIdx],
  () => {
    if (phase.value !== 'play' || matchMode.value !== 'online') return
    if (isCurrentSelfPlayer.value) return
    if (opponentAutoTimer) window.clearTimeout(opponentAutoTimer)
    opponentAutoTimer = window.setTimeout(() => {
      if (phase.value !== 'play') return
      // 模拟一个距离
      const wind = +(Math.random() * 7 - 3.5).toFixed(1)
      const foul = Math.random() < 0.1
      const base = 7 + Math.random() * 1.6
      const d = foul ? null : +(base + (wind > 0 ? wind * 0.03 : wind * 0.05)).toFixed(2)
      finishRound({ distance: d, isFoul: foul, wind, action: 'stride' })
    }, 1800)
  },
  { immediate: true }
)

const rankedPlayers = computed(() =>
  [...playerResults.value].sort((a, b) => (b.best ?? -1) - (a.best ?? -1))
)

const backHome = () => {
  if (opponentAutoTimer) window.clearTimeout(opponentAutoTimer)
  router.push('/')
}
const backToLobby = () => {
  if (opponentAutoTimer) window.clearTimeout(opponentAutoTimer)
  phase.value = 'lobby'
}
const rematch = () => {
  const names = playerResults.value.map((p) => p.name)
  startMatch(names, matchMode.value)
}
</script>

<template>
  <div class="page-wrap">
    <button class="back-btn" @click="phase === 'lobby' ? backHome() : backToLobby()">← 返回</button>

    <!-- 大厅 -->
    <div v-if="phase === 'lobby'" class="lobby">
      <header class="title">
        <h1>🌐 在线对战 / 本地双人</h1>
        <p>选择模式，开始激烈的双人比拼（6 轮最佳）</p>
      </header>

      <div class="lobby-cards">
        <div class="lobby-card online" @click="createRoom">
          <div class="icon">🏠</div>
          <h2>创建房间</h2>
          <p>成为房主，等好友加入，然后开跳</p>
          <div class="hint">· 支持4人 · 语音聊天</div>
          <button class="action-btn">创建房间 →</button>
        </div>
        <div class="lobby-card online" @click="joinRoom">
          <div class="icon">🚪</div>
          <h2>快速匹配</h2>
          <p>全球匹配一位在线选手，一决高下</p>
          <div class="hint">· 平均等待 3 秒</div>
          <button class="action-btn alt">开始匹配 →</button>
        </div>
        <div class="lobby-card local" @click="startLocal">
          <div class="icon">👯</div>
          <h2>本地双人轮流</h2>
          <p>一台设备，两位玩家，各自轮流操作</p>
          <div class="hint">· 适合聚会 · 6 轮决战</div>
          <button class="action-btn local-btn">开始双人对局 →</button>
        </div>
      </div>
    </div>

    <!-- 等待 -->
    <div v-else-if="phase === 'create' || phase === 'waiting'" class="waiting">
      <div class="waiting-box">
        <div class="waiting-title">
          <span v-if="isHost">🏠 房间已创建</span>
          <span v-else>🚪 正在加入房间…</span>
        </div>
        <div v-if="roomId" class="room-id">
          <div class="lbl">房间号</div>
          <div class="id">{{ roomId }}</div>
          <div class="sub">分享给朋友加入比赛</div>
        </div>
        <div class="players-list">
          <div v-for="p in players" :key="p.id" class="player-row" :class="{ ready: p.ready }">
            <div class="avatar">{{ p.isSelf ? '🙋' : '🤖' }}</div>
            <div class="nm">{{ p.name }}</div>
            <div class="status" :class="{ ok: p.ready }">
              {{ p.ready ? '✓ 已准备' : '准备中…' }}
            </div>
          </div>
          <div v-if="players.length < 4" class="player-row empty">
            <div class="avatar">➕</div>
            <div class="nm">等待玩家加入…</div>
            <div class="status">—</div>
          </div>
        </div>
        <div class="starting-hint" v-if="players.filter(p => p.ready).length >= 2">
          <span class="pulse-dot"></span> 人齐了，比赛即将开始…
        </div>
      </div>
    </div>

    <!-- 比赛中 -->
    <div v-else-if="phase === 'play'" class="playing">
      <div class="play-top">
        <div class="round-info">
          <div class="stage">🏟️ {{ matchMode === 'local' ? '本地双人' : '在线对战' }}</div>
          <div class="round">第 {{ currentRound + 1 }} / {{ totalRounds }} 轮</div>
        </div>
        <div class="turn-player" :style="{ borderColor: playerResults[currentPlayerIdx]?.color }">
          <span class="flag">{{ playerResults[currentPlayerIdx]?.flag }}</span>
          <span class="nm">
            {{ playerResults[currentPlayerIdx]?.name }}
            <span v-if="!isCurrentSelfPlayer" class="auto-label">（对手回合·自动进行）</span>
          </span>
        </div>
      </div>

      <div class="game-area">
        <LongJumpGame
          v-if="isCurrentSelfPlayer"
          ref="gameRef"
          :wind-enabled="true"
          :show-controls-help="true"
          :athlete-color="playerResults[currentPlayerIdx]?.color"
          :on-finish="finishRound"
        />
        <div v-else class="opponent-waiting">
          <div class="opp-box">
            <div class="big-flag">{{ playerResults[currentPlayerIdx]?.flag }}</div>
            <div class="big-nm">{{ playerResults[currentPlayerIdx]?.name }} 正在比赛…</div>
            <div class="loader"></div>
          </div>
        </div>
      </div>

      <!-- 小记分板 -->
      <div class="scoreboard">
        <div class="sb-title">记分板</div>
        <div class="sb-header">
          <div class="col nm">选手</div>
          <div v-for="i in totalRounds" :key="i" class="col r">R{{ i }}</div>
          <div class="col best">最佳</div>
        </div>
        <div
          v-for="(p, idx) in playerResults"
          :key="p.name"
          class="sb-row"
          :class="{ active: idx === currentPlayerIdx }"
        >
          <div class="col nm">
            <span class="fl">{{ p.flag }}</span>{{ p.name }}
          </div>
          <div v-for="i in totalRounds" :key="i" class="col r">
            <span v-if="p.rounds[i - 1].foul" class="foul">X</span>
            <span v-else-if="p.rounds[i - 1].distance !== null">
              {{ (p.rounds[i - 1].distance as number).toFixed(2) }}
            </span>
            <span v-else>—</span>
          </div>
          <div class="col best">{{ p.best !== null ? p.best.toFixed(2) + 'm' : '—' }}</div>
        </div>
      </div>

      <!-- 上一跳提示 -->
      <Transition name="pop">
        <div v-if="lastJumpResult" class="last-jump-toast">
          <div class="lbl">上一跳 · {{ lastJumpResult.player }}</div>
          <div class="dist" :class="{ foul: lastJumpResult.foul }">
            {{ lastJumpResult.foul ? '犯规 X' : (lastJumpResult.distance?.toFixed(2) + 'm') }}
          </div>
          <div class="wind">风速 {{ lastJumpResult.wind.toFixed(1) }} m/s</div>
        </div>
      </Transition>
    </div>

    <!-- 结果 -->
    <div v-else-if="phase === 'result'" class="result-view">
      <div class="result-header">
        <h1>🏁 对局结束</h1>
        <p>{{ matchMode === 'local' ? '本地双人' : '在线对战' }} · 6 轮最终排名</p>
      </div>

      <div class="top-3">
        <div
          v-for="(p, idx) in rankedPlayers"
          :key="p.name"
          class="winner-card"
          :style="{ borderColor: p.color }"
        >
          <div class="medal">{{ ['🥇', '🥈', '🥉'][idx] || '🎖️' }}</div>
          <div class="big-flag">{{ p.flag }}</div>
          <div class="name">{{ p.name }}</div>
          <div class="dist" v-if="p.best">{{ p.best.toFixed(2) }}m</div>
          <div class="dist nf" v-else>无有效成绩</div>
        </div>
      </div>

      <div class="result-actions">
        <button class="btn main" @click="rematch">🔁 再来一局</button>
        <button class="btn alt" @click="backToLobby">返回大厅</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(160deg, #0f2027 0%, #203a43 50%, #2c5364 100%);
  color: white;
  padding: 24px 32px;
  position: relative;
  overflow-x: hidden;
}
.page-wrap:has(.playing) {
  padding: 0;
  height: 100vh;
  overflow: hidden;
}
.back-btn {
  position: fixed;
  top: 18px;
  left: 20px;
  z-index: 200;
  padding: 9px 18px;
  background: rgba(255,255,255,0.12);
  backdrop-filter: blur(10px);
  color: white;
  border: 1px solid rgba(255,255,255,0.2);
  border-radius: 10px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}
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
}
.lobby-cards {
  max-width: 1100px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 22px;
}
.lobby-card {
  background: rgba(0,0,0,0.35);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 22px;
  padding: 28px 24px;
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}
.lobby-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 14px 40px rgba(0,0,0,0.4);
}
.lobby-card.online:hover { border-color: #4FC3F7; }
.lobby-card.local:hover { border-color: #FFD54F; }
.lobby-card::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(79, 195, 247, 0.15) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.3s;
  pointer-events: none;
}
.lobby-card.local::before {
  background: radial-gradient(circle, rgba(255, 213, 79, 0.15) 0%, transparent 70%);
}
.lobby-card:hover::before { opacity: 1; }
.lobby-card .icon { font-size: 44px; margin-bottom: 14px; }
.lobby-card h2 {
  font-size: 24px;
  font-weight: 800;
  margin-bottom: 10px;
}
.lobby-card p {
  font-size: 13px;
  color: rgba(255,255,255,0.7);
  line-height: 1.6;
  margin-bottom: 14px;
  min-height: 44px;
}
.lobby-card .hint {
  font-size: 11px;
  color: rgba(255,255,255,0.45);
  letter-spacing: 0.5px;
  margin-bottom: 16px;
}
.action-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #2193b0 0%, #6dd5ed 100%);
  border: none;
  color: white;
  font-weight: 700;
  border-radius: 12px;
  cursor: pointer;
  letter-spacing: 1px;
  box-shadow: 0 4px 14px rgba(33, 147, 176, 0.35);
}
.action-btn.alt {
  background: linear-gradient(135deg, #614385 0%, #516395 100%);
  box-shadow: 0 4px 14px rgba(97, 67, 133, 0.4);
}
.local-btn {
  background: linear-gradient(135deg, #f7971e 0%, #ffd200 100%) !important;
  color: #3a2500 !important;
  box-shadow: 0 4px 14px rgba(247, 151, 30, 0.4);
}
.waiting {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.waiting-box {
  max-width: 480px;
  width: 100%;
  padding: 40px 32px;
  background: rgba(0,0,0,0.45);
  backdrop-filter: blur(18px);
  border-radius: 24px;
  border: 1px solid rgba(79, 195, 247, 0.25);
  box-shadow: 0 20px 60px rgba(0,0,0,0.5);
}
.waiting-title {
  font-size: 22px;
  font-weight: 800;
  text-align: center;
  margin-bottom: 26px;
  color: #4FC3F7;
  letter-spacing: 1px;
}
.room-id {
  text-align: center;
  padding: 18px;
  background: rgba(79, 195, 247, 0.08);
  border: 1px dashed rgba(79, 195, 247, 0.4);
  border-radius: 14px;
  margin-bottom: 28px;
}
.room-id .lbl {
  font-size: 11px;
  color: rgba(255,255,255,0.55);
  letter-spacing: 2px;
  margin-bottom: 6px;
}
.room-id .id {
  font-size: 36px;
  font-weight: 900;
  letter-spacing: 8px;
  color: #4FC3F7;
}
.room-id .sub {
  font-size: 12px;
  color: rgba(255,255,255,0.5);
  margin-top: 6px;
}
.players-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 22px;
}
.player-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  transition: all 0.3s;
}
.player-row.ready { border-color: rgba(105, 240, 174, 0.4); background: rgba(105, 240, 174, 0.08); }
.player-row.empty { opacity: 0.5; border-style: dashed; }
.avatar { font-size: 28px; }
.nm { flex: 1; font-weight: 700; }
.status { font-size: 12px; color: rgba(255,255,255,0.5); }
.status.ok { color: #69F0AE; font-weight: 700; }
.starting-hint {
  text-align: center;
  padding: 12px;
  background: rgba(105, 240, 174, 0.1);
  border: 1px solid rgba(105, 240, 174, 0.3);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #69F0AE;
  font-weight: 700;
  font-size: 13px;
}
.pulse-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #69F0AE;
  animation: pulse 1s infinite;
}
@keyframes pulse {
  0%,100% { opacity: 0.4; transform: scale(0.9); }
  50% { opacity: 1; transform: scale(1.1); }
}
.play-top {
  position: absolute;
  top: 0; left: 0; right: 0;
  z-index: 150;
  padding: 12px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(180deg, rgba(0,0,0,0.7) 0%, transparent 100%);
  height: 74px;
}
.round-info { display: flex; gap: 14px; align-items: center; }
.stage {
  padding: 6px 14px;
  background: rgba(79, 195, 247, 0.15);
  border: 1px solid rgba(79, 195, 247, 0.4);
  color: #4FC3F7;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  letter-spacing: 1px;
}
.round { font-size: 14px; color: rgba(255,255,255,0.7); }
.turn-player {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 7px 16px;
  background: rgba(0,0,0,0.4);
  border: 2px solid;
  border-radius: 12px;
  font-weight: 800;
}
.turn-player .flag { font-size: 24px; }
.turn-player .auto-label {
  font-weight: 500;
  font-size: 11px;
  color: rgba(255,255,255,0.5);
  margin-left: 4px;
}
.game-area {
  width: 100%;
  height: 100%;
  padding-top: 64px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
}
.opponent-waiting {
  width: 100%; height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.opp-box {
  text-align: center;
  padding: 50px 70px;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(18px);
  border-radius: 24px;
  border: 1px solid rgba(255,255,255,0.08);
}
.big-flag { font-size: 80px; margin-bottom: 18px; }
.big-nm { font-size: 22px; font-weight: 800; letter-spacing: 1px; margin-bottom: 30px; }
.loader {
  width: 48px; height: 48px;
  border: 4px solid rgba(255,255,255,0.1);
  border-top-color: #4FC3F7;
  border-radius: 50%;
  margin: 0 auto;
  animation: spin 0.9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.scoreboard {
  position: absolute;
  right: 20px;
  bottom: 20px;
  width: 540px;
  max-width: calc(100% - 40px);
  background: rgba(0,0,0,0.55);
  backdrop-filter: blur(16px);
  border-radius: 14px;
  padding: 12px 14px 14px;
  border: 1px solid rgba(255,255,255,0.08);
  z-index: 100;
}
.sb-title { font-size: 12px; letter-spacing: 2px; color: rgba(255,255,255,0.65); margin-bottom: 8px; font-weight: 700; }
.sb-header, .sb-row {
  display: grid;
  grid-template-columns: 120px repeat(6, 1fr) 64px;
  gap: 4px;
  font-size: 12px;
  align-items: center;
}
.sb-header {
  color: rgba(255,255,255,0.5);
  font-size: 10px;
  letter-spacing: 1.2px;
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
  margin-bottom: 3px;
}
.sb-row {
  padding: 5px 4px;
  border-radius: 6px;
}
.sb-row.active {
  background: rgba(255, 152, 0, 0.2);
  box-shadow: inset 2px 0 0 #FF9800;
}
.col.nm { display: flex; align-items: center; gap: 6px; }
.col.r { text-align: center; }
.col.best { text-align: right; font-weight: 800; color: #FFD700; }
.foul { color: #FF5252; font-weight: 700; }
.last-jump-toast {
  position: absolute;
  left: 50%;
  top: 100px;
  transform: translateX(-50%);
  z-index: 140;
  padding: 14px 28px;
  background: rgba(0,0,0,0.7);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(255,215,0,0.4);
  border-radius: 16px;
  text-align: center;
  min-width: 220px;
}
.last-jump-toast .lbl {
  font-size: 11px;
  letter-spacing: 1.5px;
  color: rgba(255,255,255,0.6);
  margin-bottom: 4px;
}
.last-jump-toast .dist {
  font-size: 26px;
  font-weight: 900;
  color: #FFD700;
  letter-spacing: 1px;
}
.last-jump-toast .dist.foul { color: #FF5252; }
.last-jump-toast .wind {
  font-size: 11px;
  color: rgba(255,255,255,0.5);
  margin-top: 3px;
}
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translate(-50%, -16px); }
.pop-enter-active, .pop-leave-active { transition: all 0.4s cubic-bezier(0.22, 1, 0.36, 1); }

.result-view {
  min-height: 100vh;
  padding: 80px 40px 40px;
  text-align: center;
}
.result-header { margin-bottom: 50px; }
.result-header h1 {
  font-size: 46px;
  font-weight: 900;
  letter-spacing: 3px;
  color: #FFD700;
  margin-bottom: 8px;
}
.result-header p {
  color: rgba(255,255,255,0.65);
  letter-spacing: 1.5px;
}
.top-3 {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 50px;
}
.winner-card {
  width: 240px;
  padding: 32px 24px;
  background: rgba(0,0,0,0.4);
  backdrop-filter: blur(16px);
  border-radius: 22px;
  border: 2px solid;
  text-align: center;
  box-shadow: 0 10px 40px rgba(0,0,0,0.4);
}
.winner-card:first-child {
  transform: scale(1.06);
  border-color: #FFD700 !important;
  background: linear-gradient(180deg, rgba(255,215,0,0.12), rgba(0,0,0,0.4));
}
.medal { font-size: 38px; margin-bottom: 10px; }
.winner-card .big-flag { font-size: 54px; margin-bottom: 10px; }
.winner-card .name {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.8px;
  margin-bottom: 10px;
}
.winner-card .dist {
  font-size: 30px;
  font-weight: 900;
  color: #69F0AE;
}
.winner-card .dist.nf {
  color: rgba(255,255,255,0.4);
  font-size: 16px;
  font-weight: 600;
}
.result-actions {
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
  background: linear-gradient(135deg, #2193b0 0%, #6dd5ed 100%);
  box-shadow: 0 6px 20px rgba(33, 147, 176, 0.4);
}
.btn.alt {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.2);
}
</style>
