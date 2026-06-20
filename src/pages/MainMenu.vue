<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { STORAGE_KEY, PHYSICS } from '@/utils/constants'

const router = useRouter()

const bestRecord = computed(() => {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? parseFloat(saved) : 0
})

const modes = [
  {
    id: 'solo',
    icon: '🏃',
    title: '单人挑战',
    desc: '体验完整的跳远流程，挑战个人最佳',
    gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
  {
    id: 'training',
    icon: '🎯',
    title: '专项训练',
    desc: '助跑节奏 / 起跳力量 / 落地技巧 分模块训练',
    gradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
  },
  {
    id: 'versus',
    icon: '🤖',
    title: 'AI 对战',
    desc: '与不同难度 AI 选手一较高下',
    gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  },
  {
    id: 'championship',
    icon: '🏆',
    title: '世界锦标赛',
    desc: '资格赛 → 决赛，与世界名将争夺金牌',
    gradient: 'linear-gradient(135deg, #F7971E 0%, #FFD200 100%)',
  },
  {
    id: 'online',
    icon: '🌐',
    title: '在线对战',
    desc: '创建房间 / 加入房间，本地双人轮流赛',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  },
]

const goTo = (id: string) => {
  router.push(`/${id}`)
}
</script>

<template>
  <div class="menu-container">
    <div class="bg-effects">
      <div class="bg-circle c1" />
      <div class="bg-circle c2" />
      <div class="bg-circle c3" />
      <div class="bg-stripes" />
    </div>

    <header class="header">
      <div class="logo">
        <span class="logo-icon">🏅</span>
        <div class="logo-text">
          <h1>ULTIMATE LONG JUMP</h1>
          <p>世界跳远挑战赛</p>
        </div>
      </div>
      <div class="pb-badge" v-if="bestRecord > 0">
        <span class="pb-label">个人最佳</span>
        <span class="pb-value">{{ bestRecord.toFixed(2) }}m</span>
      </div>
    </header>

    <main class="main">
      <section class="hero">
        <div class="hero-content">
          <h2 class="hero-title">
            <span>超越极限 · 飞越沙坑</span>
          </h2>
          <p class="hero-desc">
            操控你的运动员，完成助跑、踏板、空中姿态和完美落地，
            <br />
            打破 Mike Powell 保持了30年的世界纪录
            <strong class="wr">{{ PHYSICS.WORLD_RECORD_MEN }}m</strong>
          </p>
          <div class="hero-meta">
            <div class="meta-item">
              <span class="meta-icon">🌬️</span>
              <span>风速系统</span>
            </div>
            <div class="meta-item">
              <span class="meta-icon">🦸</span>
              <span>3种空中姿态</span>
            </div>
            <div class="meta-item">
              <span class="meta-icon">🏟️</span>
              <span>世锦赛模式</span>
            </div>
            <div class="meta-item">
              <span class="meta-icon">👥</span>
              <span>本地双人</span>
            </div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="athlete-preview">
            <div class="track-strip" />
            <div class="athlete-silhouette">🏃‍♂️</div>
            <div class="distance-line">
              <div class="distance-label">WORLD RECORD</div>
              <div class="distance-value">8.95m</div>
            </div>
          </div>
        </div>
      </section>

      <section class="mode-grid">
        <div
          v-for="mode in modes"
          :key="mode.id"
          class="mode-card"
          @click="goTo(mode.id)"
        >
          <div class="card-glow" :style="{ background: mode.gradient }" />
          <div class="card-content">
            <div class="card-icon" :style="{ background: mode.gradient }">
              {{ mode.icon }}
            </div>
            <div class="card-text">
              <h3>{{ mode.title }}</h3>
              <p>{{ mode.desc }}</p>
            </div>
            <div class="card-arrow">→</div>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <p>键盘操作：<kbd>空格</kbd> 助跑起跳 · 方向键/WASD 空中动作 + 落地前倾</p>
      <p class="copyright">© 2025 ULTIMATE LONG JUMP · Made for Athletes</p>
    </footer>
  </div>
</template>

<style scoped>
.menu-container {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(160deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
  color: white;
  overflow-x: hidden;
  position: relative;
  padding: 24px 36px 32px;
}

.bg-effects {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.bg-circle {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.22;
}
.bg-circle.c1 {
  width: 520px;
  height: 520px;
  background: #667eea;
  top: -120px;
  left: -120px;
}
.bg-circle.c2 {
  width: 480px;
  height: 480px;
  background: #f5576c;
  top: 40%;
  right: -160px;
}
.bg-circle.c3 {
  width: 420px;
  height: 420px;
  background: #43cea2;
  bottom: -100px;
  left: 30%;
}

.bg-stripes {
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
    45deg,
    rgba(255, 255, 255, 0.015) 0,
    rgba(255, 255, 255, 0.015) 2px,
    transparent 2px,
    transparent 34px
  );
}

.header {
  position: relative;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  font-size: 46px;
  filter: drop-shadow(0 0 18px rgba(255, 210, 0, 0.45));
}

.logo-text h1 {
  font-size: 26px;
  letter-spacing: 4px;
  font-weight: 900;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 60%, #FF6347 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.logo-text p {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 3px;
  margin-top: 2px;
}

.pb-badge {
  background: rgba(255, 215, 0, 0.1);
  border: 1px solid rgba(255, 215, 0, 0.4);
  padding: 10px 18px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  backdrop-filter: blur(10px);
}

.pb-label {
  font-size: 11px;
  color: rgba(255, 215, 0, 0.8);
  letter-spacing: 2px;
}

.pb-value {
  font-size: 22px;
  font-weight: 800;
  color: #FFD700;
}

.main {
  position: relative;
  z-index: 5;
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 42px;
}

.hero {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 40px;
  padding: 30px 0 10px;
}

.hero-title {
  font-size: 46px;
  font-weight: 900;
  line-height: 1.15;
  margin-bottom: 18px;
  background: linear-gradient(135deg, #ffffff 0%, #e0e7ff 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.hero-desc {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.72);
  line-height: 1.7;
  margin-bottom: 22px;
}

.hero-desc .wr {
  color: #FFD700;
  font-size: 18px;
  padding: 2px 10px;
  background: rgba(255, 215, 0, 0.1);
  border-radius: 6px;
  margin: 0 4px;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
}

.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
}

.meta-icon {
  font-size: 18px;
}

.hero-visual {
  display: flex;
  align-items: center;
  justify-content: center;
}

.athlete-preview {
  position: relative;
  width: 100%;
  max-width: 360px;
  aspect-ratio: 4 / 3;
  background: linear-gradient(180deg, rgba(79, 195, 247, 0.2) 0%, rgba(255, 183, 77, 0.2) 100%);
  border-radius: 24px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4), inset 0 0 60px rgba(255, 255, 255, 0.05);
}

.track-strip {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 22%;
  height: 40px;
  background: linear-gradient(180deg, #E53935 0%, #B71C1C 100%);
  transform: perspective(600px) rotateX(55deg);
  transform-origin: bottom;
}
.track-strip::after {
  content: '';
  position: absolute;
  inset: 50% 0 auto 0;
  height: 2px;
  background: repeating-linear-gradient(
    90deg,
    white 0,
    white 20px,
    transparent 20px,
    transparent 35px
  );
}

.athlete-silhouette {
  position: absolute;
  left: 35%;
  top: 38%;
  font-size: 92px;
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.5));
  animation: sprint 2.4s ease-in-out infinite;
}

@keyframes sprint {
  0%, 100% { transform: translate(0, 0) rotate(-3deg); }
  50% { transform: translate(10px, -8px) rotate(4deg); }
}

.distance-line {
  position: absolute;
  right: 8%;
  top: 35%;
  transform: translateY(-50%);
  text-align: center;
  padding: 8px 14px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 10px;
  border: 1px solid rgba(255, 215, 0, 0.5);
}
.distance-label {
  font-size: 9px;
  letter-spacing: 2px;
  color: #FFD700;
}
.distance-value {
  font-size: 18px;
  font-weight: 800;
  color: white;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 20px;
}

.mode-card {
  position: relative;
  border-radius: 22px;
  padding: 2px;
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.3s;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.mode-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
}

.card-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.4s;
  filter: blur(24px);
  transform: scale(1.1);
}

.mode-card:hover .card-glow {
  opacity: 0.4;
}

.card-content {
  position: relative;
  padding: 24px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  background: rgba(20, 18, 40, 0.8);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  height: 100%;
}

.card-icon {
  width: 60px;
  height: 60px;
  min-width: 60px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}

.card-text {
  flex: 1;
  min-width: 0;
}

.card-text h3 {
  font-size: 18px;
  font-weight: 800;
  margin-bottom: 5px;
  letter-spacing: 0.5px;
}

.card-text p {
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.6);
  line-height: 1.5;
}

.card-arrow {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.3s;
}

.mode-card:hover .card-arrow {
  background: rgba(255, 255, 255, 0.15);
  transform: translateX(4px);
}

.footer {
  position: relative;
  z-index: 5;
  margin-top: 52px;
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.footer p {
  font-size: 12.5px;
  color: rgba(255, 255, 255, 0.55);
  letter-spacing: 0.4px;
  margin-bottom: 6px;
}

.copyright {
  opacity: 0.6;
  letter-spacing: 1px !important;
}

.footer kbd {
  display: inline-block;
  padding: 2px 8px;
  margin: 0 3px;
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border-radius: 5px;
  font-size: 11px;
  font-family: monospace;
  font-weight: 700;
  border: 1px solid rgba(255, 255, 255, 0.15);
}
</style>
