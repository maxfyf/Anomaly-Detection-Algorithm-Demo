<template>
  <div id="app">
    <el-container>
      <el-header height="58px">
        <el-menu
            :default-active="activeIndex"
            mode="horizontal"
            router
            @select="handleSelect"
            class="main-menu"
        >
          <div class="logo">
            <h1>🔍 异常检测算法可视化</h1>
            <span class="subtitle">&nbsp;&nbsp;&nbsp;滚动Z-Score算法 & 孤立森林算法</span>
          </div>

          <div class="nav-items">
            <el-menu-item index="/">🏠 首页</el-menu-item>
            <el-menu-item index="/zscore">📊 滚动Z-Score算法</el-menu-item>
            <el-menu-item index="/iforest">🌲 孤立森林算法</el-menu-item>
          </div>
        </el-menu>
      </el-header>

      <el-main>
        <router-view />
      </el-main>

      <el-footer height="60px">
        <div class="footer">
          <span>异常检测算法可视化系统 © 2025</span>
          <el-divider direction="vertical" />
          <span>Powered by Vue 3 + Element Plus + ECharts</span>
        </div>
      </el-footer>
    </el-container>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeIndex = ref('/')

watch(route, (newRoute) => {
  activeIndex.value = newRoute.path
}, { immediate: true })

const handleSelect = (key) => {
  console.log('导航到:', key)
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

#app {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
  'Microsoft YaHei', '微软雅黑', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: #2c3e50;
  min-height: 100vh;
}

.el-header {
  padding: 0 !important;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.main-menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
  background: transparent !important;
  border-bottom: none !important;
}

.logo {
  display: flex;
  flex-direction: column;
  margin-left: 20px;
}

.logo h1 {
  color: white;
  font-size: 24px;
  margin: 0;
}

.logo .subtitle {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  margin-top: 4px;
}

.nav-items {
  display: flex;
  margin-right: 20px;
}

.el-menu-item {
  font-size: 16px;
  color: white !important;
  transition: all 0.3s;
}

.el-menu-item:hover {
  background: rgba(255, 255, 255, 0.1) !important;
}

.el-menu-item.is-active {
  background: rgba(255, 255, 255, 0.2) !important;
  border-bottom: 3px solid white !important;
}

.el-main {
  padding: 20px;
  min-height: calc(100vh - 140px);
  background: #f5f7fa;
}

.el-footer {
  background: white;
  display: flex;
  justify-content: center;
  align-items: center;
  border-top: 1px solid #dcdfe6;
}

.footer {
  display: flex;
  align-items: center;
  color: #909399;
  font-size: 14px;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>