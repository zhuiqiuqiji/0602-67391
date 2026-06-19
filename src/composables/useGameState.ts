import { ref, computed } from 'vue'
import type { GameState } from '@/utils/constants'
import { STORAGE_KEY } from '@/utils/constants'

export function useGameState() {
  const gameState = ref<GameState>('idle')
  const currentDistance = ref(0)
  const bestRecord = ref<number>(0)
  const foulReason = ref('')

  const loadBestRecord = () => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      bestRecord.value = parseFloat(saved) || 0
    }
  }

  const saveBestRecord = (distance: number) => {
    if (distance > bestRecord.value) {
      bestRecord.value = distance
      localStorage.setItem(STORAGE_KEY, distance.toString())
    }
  }

  const resetGame = () => {
    gameState.value = 'idle'
    currentDistance.value = 0
    foulReason.value = ''
  }

  const startRunning = () => {
    if (gameState.value === 'idle') {
      gameState.value = 'running'
    }
  }

  const startJumping = () => {
    if (gameState.value === 'running') {
      gameState.value = 'jumping'
    }
  }

  const land = (distance: number) => {
    gameState.value = 'landed'
    currentDistance.value = distance
    saveBestRecord(distance)
  }

  const foul = (reason: string) => {
    gameState.value = 'fouled'
    foulReason.value = reason
    currentDistance.value = 0
  }

  const isIdle = computed(() => gameState.value === 'idle')
  const isRunning = computed(() => gameState.value === 'running')
  const isJumping = computed(() => gameState.value === 'jumping')
  const isLanded = computed(() => gameState.value === 'landed')
  const isFouled = computed(() => gameState.value === 'fouled')
  const isFinished = computed(() => isLanded.value || isFouled.value)

  loadBestRecord()

  return {
    gameState,
    currentDistance,
    bestRecord,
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
  }
}
