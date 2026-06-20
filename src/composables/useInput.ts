import { onMounted, onBeforeUnmount, ref } from 'vue'
import type { AirAction } from '@/utils/constants'

export function useInput() {
  const isSpacePressed = ref(false)
  const spaceJustReleased = ref(false)
  const pendingAirAction = ref<AirAction | null>(null)
  const landingInputValue = ref(0)
  const keyDownTimestamps: Record<string, number> = {}

  const keyDownHandler = (e: KeyboardEvent) => {
    if (e.repeat) return
    keyDownTimestamps[e.code] = Date.now()

    if (e.code === 'Space') {
      e.preventDefault()
      if (!isSpacePressed.value) {
        isSpacePressed.value = true
        spaceJustReleased.value = false
      }
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      pendingAirAction.value = 'hang'
    }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault()
      pendingAirAction.value = 'tuck'
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault()
      pendingAirAction.value = 'stride'
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault()
      landingInputValue.value = Math.max(-1, landingInputValue.value - 0.6)
    }
    if (e.code === 'Space') {
      e.preventDefault()
      landingInputValue.value = Math.min(1, landingInputValue.value + 0.5)
    }
  }

  const keyUpHandler = (e: KeyboardEvent) => {
    const held = Date.now() - (keyDownTimestamps[e.code] ?? Date.now())
    delete keyDownTimestamps[e.code]

    if (e.code === 'Space') {
      e.preventDefault()
      if (isSpacePressed.value) {
        isSpacePressed.value = false
        spaceJustReleased.value = true
      }
      if (held < 120) {
        landingInputValue.value = Math.min(1, landingInputValue.value + 0.9)
      }
    }
  }

  const consumeSpaceRelease = () => {
    const value = spaceJustReleased.value
    spaceJustReleased.value = false
    return value
  }

  const consumeAirAction = (): AirAction | null => {
    const action = pendingAirAction.value
    pendingAirAction.value = null
    return action
  }

  const consumeLandingInput = (): number => {
    const val = landingInputValue.value
    landingInputValue.value = 0
    return val
  }

  const touchStartTime = ref(0)
  const touchStartX = ref(0)
  const touchStartY = ref(0)
  const isTouching = ref(false)

  const touchStartHandler = (e: TouchEvent) => {
    e.preventDefault()
    if (e.touches.length > 0) {
      touchStartTime.value = Date.now()
      touchStartX.value = e.touches[0].clientX
      touchStartY.value = e.touches[0].clientY
      isTouching.value = true
      isSpacePressed.value = true
      spaceJustReleased.value = false
    }
  }

  const touchEndHandler = (e: TouchEvent) => {
    e.preventDefault()
    if (isTouching.value) {
      const held = Date.now() - touchStartTime.value
      isTouching.value = false
      isSpacePressed.value = false
      spaceJustReleased.value = true
      if (held < 150) {
        landingInputValue.value = Math.min(1, landingInputValue.value + 0.8)
      }
    }
  }

  const touchMoveHandler = (e: TouchEvent) => {
    e.preventDefault()
    if (!isTouching.value || e.touches.length === 0) return
    const dx = e.touches[0].clientX - touchStartX.value
    const dy = e.touches[0].clientY - touchStartY.value
    if (Math.abs(dy) > 50 && dy < 0) {
      pendingAirAction.value = 'hang'
    } else if (Math.abs(dx) > 60 && dx > 0) {
      pendingAirAction.value = 'stride'
    } else if (Math.abs(dy) > 60 && dy > 0) {
      pendingAirAction.value = 'tuck'
    } else if (Math.abs(dx) > 50 && dx < 0) {
      landingInputValue.value = Math.min(1, landingInputValue.value + 0.5)
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', keyDownHandler)
    window.addEventListener('keyup', keyUpHandler)
    window.addEventListener('touchstart', touchStartHandler, { passive: false })
    window.addEventListener('touchend', touchEndHandler, { passive: false })
    window.addEventListener('touchmove', touchMoveHandler, { passive: false })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', keyDownHandler)
    window.removeEventListener('keyup', keyUpHandler)
    window.removeEventListener('touchstart', touchStartHandler)
    window.removeEventListener('touchend', touchEndHandler)
    window.removeEventListener('touchmove', touchMoveHandler)
  })

  const resetInput = () => {
    isSpacePressed.value = false
    spaceJustReleased.value = false
    pendingAirAction.value = null
    landingInputValue.value = 0
  }

  return {
    isSpacePressed,
    spaceJustReleased,
    pendingAirAction,
    landingInputValue,
    consumeSpaceRelease,
    consumeAirAction,
    consumeLandingInput,
    resetInput,
  }
}
