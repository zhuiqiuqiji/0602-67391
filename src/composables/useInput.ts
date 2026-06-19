import { onMounted, onBeforeUnmount, ref } from 'vue'
import type { AirAction } from '@/utils/constants'

export function useInput() {
  const isSpacePressed = ref(false)
  const spaceJustReleased = ref(false)
  const pendingAirAction = ref<AirAction | null>(null)

  const keyDownHandler = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      e.preventDefault()
      if (!isSpacePressed.value) {
        isSpacePressed.value = true
        spaceJustReleased.value = false
      }
    }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      pendingAirAction.value = 'tuck'
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault()
      pendingAirAction.value = 'stride'
    }
  }

  const keyUpHandler = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      e.preventDefault()
      if (isSpacePressed.value) {
        isSpacePressed.value = false
        spaceJustReleased.value = true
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
      isTouching.value = false
      isSpacePressed.value = false
      spaceJustReleased.value = true
    }
  }

  const touchMoveHandler = (e: TouchEvent) => {
    e.preventDefault()
    if (!isTouching.value || e.touches.length === 0) return
    const dx = e.touches[0].clientX - touchStartX.value
    const dy = e.touches[0].clientY - touchStartY.value
    if (Math.abs(dy) > 50 && dy < 0) {
      pendingAirAction.value = 'tuck'
    } else if (Math.abs(dx) > 50 && dx > 0) {
      pendingAirAction.value = 'stride'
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
  }

  return {
    isSpacePressed,
    spaceJustReleased,
    pendingAirAction,
    consumeSpaceRelease,
    consumeAirAction,
    resetInput,
  }
}
