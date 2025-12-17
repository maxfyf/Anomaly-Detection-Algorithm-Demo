<template>
  <div class="home-container">
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card class="welcome-card" shadow="hover">
          <div class="welcome-content">
            <h1>🎯 异常检测算法可视化平台</h1>
            <p class="subtitle">通过动画深入理解滚动Z-Score算法和孤立森林算法的原理</p>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="algorithm-cards">
      <el-col :xs="24" :sm="12">
        <el-card class="algorithm-card zscore-card" shadow="hover" @click="goToZScore">
          <div class="card-content">
            <div class="card-icon">
              <i class="el-icon-data-analysis"></i>
            </div>
            <h3>滚动Z-Score算法(Rolling Z-Score Algorithm)</h3>
            <p class="card-desc">基于滑动窗口统计的异常检测算法</p>
            <ul class="feature-list">
              <li>📈 实时计算均值和标准差</li>
              <li>🎯 动态阈值调整</li>
              <li>🔍 异常点可视化高亮</li>
              <li>📊 统计信息实时更新</li>
            </ul>
            <el-button type="primary" round class="start-btn">
              开始探索
            </el-button>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12">
        <el-card class="algorithm-card iforest-card" shadow="hover" @click="goToIForest">
          <div class="card-content">
            <div class="card-icon">
              <i class="el-icon-s-management"></i>
            </div>
            <h3>孤立森林算法(Isolation Forest Algorithm)</h3>
            <p class="card-desc">基于随机树隔离的异常检测算法</p>
            <ul class="feature-list">
              <li>🌲 决策树构建过程可视化</li>
              <li>🎲 随机特征选择展示</li>
              <li>📏 路径长度计算动画</li>
              <li>🎯 异常分数实时计算</li>
            </ul>
            <el-button type="success" round class="start-btn">
              开始探索
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const goToZScore = () => {
  router.push('/zscore')
}

const goToIForest = () => {
  router.push('/iforest')
}
</script>

<style scoped>
.home-container {
  padding: 20px;
}

.welcome-card {
  margin-bottom: 30px;
  border: none;
  border-radius: 15px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.welcome-content {
  text-align: center;
  padding: 40px 20px;
}

.welcome-content h1 {
  color: white;
  font-size: 36px;
  margin-bottom: 15px;
}

.welcome-content .subtitle {
  color: rgba(255, 255, 255, 0.9);
  font-size: 18px;
  max-width: 800px;
  margin: 0 auto;
}

.algorithm-cards {
  margin-bottom: 30px;
}

.algorithm-card {
  height: 100%;
  cursor: pointer;
  transition: transform 0.3s, box-shadow 0.3s;
  border: none;
  border-radius: 15px;
}

.algorithm-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
}

.zscore-card {
  border-top: 4px solid #409EFF;
}

.iforest-card {
  border-top: 4px solid #67C23A;
}

.card-content {
  text-align: center;
  padding: 30px 20px;
}

.card-icon {
  font-size: 60px;
  color: #409EFF;
  margin-bottom: 20px;
}

.iforest-card .card-icon {
  color: #67C23A;
}

.card-content h3 {
  font-size: 24px;
  margin-bottom: 10px;
  color: #303133;
}

.card-desc {
  color: #606266;
  margin-bottom: 25px;
  font-size: 16px;
}

.feature-list {
  text-align: left;
  margin: 25px 0;
  padding-left: 20px;
}

.feature-list li {
  margin-bottom: 12px;
  color: #606266;
  list-style-type: none;
  position: relative;
  padding-left: 25px;
}

.feature-list li:before {
  content: "✓";
  position: absolute;
  left: 0;
  color: #67C23A;
  font-weight: bold;
}

.start-btn {
  margin-top: 20px;
  padding: 12px 30px;
  font-size: 16px;
}

.features-section {
  margin-top: 40px;
}

.features-card {
  border: none;
  border-radius: 15px;
}

.feature-item {
  text-align: center;
  padding: 30px 20px;
}

.feature-item i {
  font-size: 48px;
  color: #409EFF;
  margin-bottom: 20px;
}

.feature-item h4 {
  font-size: 20px;
  margin-bottom: 10px;
  color: #303133;
}

.feature-item p {
  color: #606266;
  line-height: 1.6;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .welcome-content h1 {
    font-size: 28px;
  }

  .welcome-content .subtitle {
    font-size: 16px;
  }

  .card-icon {
    font-size: 48px;
  }

  .feature-item {
    padding: 20px 10px;
  }
}
</style>