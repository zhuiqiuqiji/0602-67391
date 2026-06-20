import { createRouter, createWebHistory } from 'vue-router'
import MainMenu from '@/pages/MainMenu.vue'
import SoloGame from '@/pages/SoloGame.vue'
import TrainingMode from '@/pages/TrainingMode.vue'
import VersusMode from '@/pages/VersusMode.vue'
import ChampionshipMode from '@/pages/ChampionshipMode.vue'
import OnlineMode from '@/pages/OnlineMode.vue'

const routes = [
  {
    path: '/',
    name: 'menu',
    component: MainMenu,
  },
  {
    path: '/solo',
    name: 'solo',
    component: SoloGame,
  },
  {
    path: '/training',
    name: 'training',
    component: TrainingMode,
  },
  {
    path: '/versus',
    name: 'versus',
    component: VersusMode,
  },
  {
    path: '/championship',
    name: 'championship',
    component: ChampionshipMode,
  },
  {
    path: '/online',
    name: 'online',
    component: OnlineMode,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
