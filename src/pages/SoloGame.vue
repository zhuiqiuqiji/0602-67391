<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import LongJumpGame from '@/components/LongJumpGame.vue'

const router = useRouter()
const gameRef = ref<InstanceType<typeof LongJumpGame> | null>(null)

const handleBack = () => router.push('/')
</script>

<template>
  <div class="page-wrap">
    <button class="back-btn" @click="handleBack">← 返回菜单</button>
    <div class="title-bar">
      <h1>🏃 单人挑战</h1>
      <p>风速系统开启 · 3种空中姿态 · 精确起跳判定</p>
    </div>
    <div class="game-area">
      <LongJumpGame ref="gameRef" :wind-enabled="true" :show-controls-help="true" />
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #0f0c29;
}
.back-btn {
  position: absolute;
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
  transition: all 0.2s;
}
.back-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateX(-2px);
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
  color: rgba(255, 255, 255, 0.6);
  margin-top: 2px;
  letter-spacing: 0.6px;
}
.game-area {
  width: 100%;
  height: 100%;
}
</style>
