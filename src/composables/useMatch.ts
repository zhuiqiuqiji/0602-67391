import { ref, computed } from 'vue'
import { ATHLETES_POOL, CHAMPIONSHIP, PHYSICS, PLAYER_ATHLETE } from '@/utils/constants'
import type { ATHLETE, MatchResult, ChampionshipStage, AIDifficulty } from '@/utils/constants'
import { simulateAIJump } from './useAIOpponent'

export interface RankedAthlete {
  athlete: ATHLETE
  result: MatchResult
  rank: number
}

const createEmptyResult = (athleteId: string, totalRounds: number): MatchResult => ({
  athleteId,
  distances: Array(totalRounds).fill(null),
  foulFlags: Array(totalRounds).fill(false),
  windReadings: Array(totalRounds).fill(0),
  best: null,
  validBest: null,
})

const computeBest = (result: MatchResult) => {
  const valid = result.distances.filter((d): d is number => d !== null)
  const best = valid.length > 0 ? Math.max(...valid) : null
  return best
}

const computeValidBest = (result: MatchResult) => {
  const legal = result.distances.filter((d, i): d is number => {
    if (d === null) return false
    return Math.abs(result.windReadings[i]) <= PHYSICS.WIND_AID_LEGAL_LIMIT
  })
  return legal.length > 0 ? Math.max(...legal) : null
}

const sortRanked = (athletes: RankedAthlete[]): RankedAthlete[] => {
  return [...athletes]
    .sort((a, b) => (b.result.best ?? -1) - (a.result.best ?? -1))
    .map((item, idx) => ({ ...item, rank: idx + 1 }))
}

export function useMatch() {
  const stage = ref<ChampionshipStage>('qualifying')
  const currentRound = ref(0)
  const currentAthleteIndex = ref(0)
  const participants = ref<ATHLETE[]>([])
  const finalists = ref<ATHLETE[]>([])
  const results = ref<Record<string, MatchResult>>({})
  const hostEvent = ref(CHAMPIONSHIP.HOST)

  const totalRoundsForStage = computed(() =>
    stage.value === 'qualifying' ? CHAMPIONSHIP.QUALIFYING_ROUNDS : CHAMPIONSHIP.FINAL_ROUNDS
  )

  const currentStageAthletes = computed(() =>
    stage.value === 'qualifying' ? participants.value : finalists.value
  )

  const currentAthlete = computed(() => currentStageAthletes.value[currentAthleteIndex.value] ?? null)

  const isPlayerTurn = computed(() => currentAthlete.value?.id === PLAYER_ATHLETE.id)

  const currentResultsForStage = computed<RankedAthlete[]>(() => {
    const list = currentStageAthletes.value.map((a) => ({
      athlete: a,
      result: results.value[a.id],
      rank: 0,
    }))
    return sortRanked(list)
  })

  const rankedAll = computed<RankedAthlete[]>(() => {
    const list = participants.value.map((a) => ({
      athlete: a,
      result: results.value[a.id],
      rank: 0,
    }))
    return sortRanked(list)
  })

  const podium = computed(() => rankedAll.value.slice(0, 3))

  const initChampionship = () => {
    const shuffled = [...ATHLETES_POOL].sort(() => Math.random() - 0.5)
    const others = shuffled.slice(0, CHAMPIONSHIP.PARTICIPANTS - 1)
    participants.value = [PLAYER_ATHLETE, ...others].sort(() => Math.random() - 0.5)
    stage.value = 'qualifying'
    currentRound.value = 0
    currentAthleteIndex.value = 0
    results.value = {}
    finalists.value = []

    participants.value.forEach((p) => {
      results.value[p.id] = createEmptyResult(p.id, CHAMPIONSHIP.QUALIFYING_ROUNDS)
    })
  }

  const recordJump = (
    athleteId: string,
    round: number,
    distance: number | null,
    wind: number,
    isFoul: boolean
  ) => {
    const res = results.value[athleteId]
    if (!res) return
    res.distances[round] = isFoul ? null : distance
    res.foulFlags[round] = isFoul
    res.windReadings[round] = wind
    res.best = computeBest(res)
    res.validBest = computeValidBest(res)
  }

  const advanceAthlete = () => {
    const total = currentStageAthletes.value.length
    if (currentAthleteIndex.value < total - 1) {
      currentAthleteIndex.value++
    } else {
      currentAthleteIndex.value = 0
      advanceRound()
    }
  }

  const runAIAthlete = (difficulty: AIDifficulty, wind: number) => {
    const athlete = currentAthlete.value
    if (!athlete || athlete.id === PLAYER_ATHLETE.id) return null
    const res = simulateAIJump(athlete, difficulty, wind)
    recordJump(athlete.id, currentRound.value, res.distance, wind, res.isFoul)
    return res
  }

  const advanceRound = () => {
    const total = totalRoundsForStage.value
    if (currentRound.value < total - 1) {
      currentRound.value++
    } else {
      endStage()
    }
  }

  const endStage = () => {
    if (stage.value === 'qualifying') {
      const qualified: ATHLETE[] = []
      const ranked = [...currentStageAthletes.value].sort((a, b) => {
        const ba = results.value[a.id]?.best ?? -1
        const bb = results.value[b.id]?.best ?? -1
        return bb - ba
      })

      ranked.forEach((a) => {
        const best = results.value[a.id]?.best ?? 0
        if (qualified.length < CHAMPIONSHIP.QUALIFYING_TOP) {
          if (best >= CHAMPIONSHIP.QUALIFYING_STANDARD || qualified.length < 8) {
            qualified.push(a)
          }
        }
      })

      finalists.value = qualified
      qualified.forEach((q) => {
        if (!results.value[q.id]) return
        const preserved = results.value[q.id]
        const newRes = createEmptyResult(q.id, CHAMPIONSHIP.FINAL_ROUNDS)
        if (preserved.best !== null && (newRes.best ?? 0) < preserved.best) {
          newRes.best = preserved.best
        }
        results.value[q.id] = { ...newRes }
      })

      stage.value = 'final'
      currentRound.value = 0
      currentAthleteIndex.value = 0
    } else if (stage.value === 'final') {
      stage.value = 'finished'
    }
  }

  const playerRoundDone = () => {
    advanceAthlete()
  }

  return {
    stage,
    currentRound,
    currentAthleteIndex,
    participants,
    finalists,
    results,
    hostEvent,
    totalRoundsForStage,
    currentStageAthletes,
    currentAthlete,
    isPlayerTurn,
    currentResultsForStage,
    rankedAll,
    podium,
    initChampionship,
    recordJump,
    advanceAthlete,
    advanceRound,
    runAIAthlete,
    playerRoundDone,
  }
}
