import { ref, computed } from 'vue'
import { WIND, PHYSICS } from '@/utils/constants'

export function useWind() {
  const windSpeed = ref(0)
  const fixedForRound = ref(false)

  const generateWind = (options?: { forceValue?: number; fix?: boolean }) => {
    if (options?.forceValue !== undefined) {
      windSpeed.value = options.forceValue
    } else {
      const range = WIND.MAX - WIND.MIN
      const gaussLike = (Math.random() + Math.random() + Math.random() - 1.5) * 1.5
      windSpeed.value = Math.max(WIND.MIN, Math.min(WIND.MAX, gaussLike * 2.2))
    }
    if (options?.fix) fixedForRound.value = true
  }

  const reset = () => {
    windSpeed.value = 0
    fixedForRound.value = false
  }

  const isLegal = computed(() => Math.abs(windSpeed.value) <= PHYSICS.WIND_AID_LEGAL_LIMIT)
  const isTailwind = computed(() => windSpeed.value > 0)
  const isHeadwind = computed(() => windSpeed.value < 0)
  const directionLabel = computed(() => {
    if (windSpeed.value > 0.1) return '顺风'
    if (windSpeed.value < -0.1) return '逆风'
    return '无风'
  })
  const displayValue = computed(() => `${windSpeed.value >= 0 ? '+' : ''}${windSpeed.value.toFixed(1)} m/s`)

  return {
    windSpeed,
    fixedForRound,
    generateWind,
    reset,
    isLegal,
    isTailwind,
    isHeadwind,
    directionLabel,
    displayValue,
  }
}
