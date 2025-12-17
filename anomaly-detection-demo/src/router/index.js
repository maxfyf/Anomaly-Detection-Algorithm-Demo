import { createRouter, createWebHistory } from 'vue-router'

const routes = [
    {
        path: '/',
        name: 'home',
        component: () => import('@/views/HomeView.vue')
    },
    {
        path: '/zscore',
        name: 'zscore',
        component: () => import('@/components/RollingZScore.vue')
    },
    {
        path: '/iforest',
        name: 'iforest',
        component: () => import('@/components/IsolationForest.vue')
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

export default router