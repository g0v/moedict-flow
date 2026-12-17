import { createRouter, createWebHistory } from 'vue-router'
import FlowPage from '../pages/FlowPage.vue'
import FavoritesPage from '../pages/FavoritesPage.vue'
import AboutPage from '../pages/AboutPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', component: FlowPage },
    { path: '/favorites', component: FavoritesPage },
    { path: '/about', component: AboutPage },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

export default router
