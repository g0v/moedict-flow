import { createRouter, createWebHistory } from 'vue-router'
import FlowPage from '../pages/FlowPage.vue'
import FavoritesPage from '../pages/FavoritesPage.vue'
import AboutPage from '../pages/AboutPage.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'flow', component: FlowPage },
    { path: '/favorites', name: 'favorites', component: FavoritesPage },
    { path: '/about', component: AboutPage },
  ],
  scrollBehavior: (to, from, savedPosition) =>
    savedPosition ?? (to.path !== from.path ? { top: 0 } : false),
})

export default router
