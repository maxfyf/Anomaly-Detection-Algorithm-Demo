<template>
  <div class="zscore-demo">
    <div class="header">
      <h1>📊 滚动Z-Score异常检测算法</h1>
      <p class="subtitle">基于滑动窗口统计的异常检测算法</p>
    </div>

    <div class="main-content">
      <div class="left-section">
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <h3>数据-时间序列图</h3>
              <div class="chart-stats">
                <el-tag size="small" :type="currentIsAnomaly ? 'danger' : 'success'">
                  {{ currentIsAnomaly ? '异常' : '正常' }}
                </el-tag>
                <span class="step-count">时间: {{ Math.max(0, currentStep) + 1 }}/100</span>
              </div>
            </div>
          </template>

          <div ref="chartRef" class="chart-container"></div>

          <div class="window-info">
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="检测状态">
                <span :style="{ color: canDetect ? '#409EFF' : '#909399' }">
                  {{ canDetect ? '检测中' : '未开始检测' }}
                </span>
              </el-descriptions-item>
              <el-descriptions-item label="窗口区间">
                {{ windowRangeDisplay }}
              </el-descriptions-item>
              <el-descriptions-item label="当前Z-Score">
                <span :style="{ color: Math.abs(currentZScore) > threshold ? '#f56c6c' : '#67c23a' }">
                  {{ canDetect ? currentZScore.toFixed(2) : '-' }}
                </span>
              </el-descriptions-item>
              <el-descriptions-item label="窗口均值">
                {{ canDetect ? windowMean.toFixed(2) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="窗口标准差">
                {{ canDetect ? windowStd.toFixed(2) : '-' }}
              </el-descriptions-item>
              <el-descriptions-item label="异常阈值">
                ±{{ threshold }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
        </el-card>
      </div>

      <div class="right-section">
        <el-card class="data-card" shadow="hover">
          <template #header>
            <div class="data-header">
              <h3>📋 数据记录 ({{ dataRecords.length }}/100)</h3>
              <div class="data-stats">
                <el-tag size="small" type="success">正常: {{ normalCount }}</el-tag>
                <el-tag size="small" type="danger">异常: {{ anomalyCount }}</el-tag>
              </div>
            </div>
          </template>

          <div class="data-table-container">
            <el-table
                :data="dataRecords"
                height="500"
                stripe
                border
                highlight-current-row
                :current-row-key="currentStep"
                style="width: 100%"
            >
              <el-table-column prop="timestamp" label="时间" width="70" align="center" fixed="left">
                <template #default="scope">
                  <div class="table-cell">
                    <span :class="{ 'current-step': scope.row.step === currentStep + 1 }">
                      {{ scope.row.step }}
                    </span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column prop="value" label="数据值" width="90" align="center">
                <template #default="scope">
                  <div class="table-cell">
                    <span class="data-value">
                      {{ scope.row.value.toFixed(2) }}
                    </span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column prop="zScore" label="Z-Score" width="90" align="center">
                <template #default="scope">
                  <div class="table-cell">
                    <span v-if="scope.row.zScore !== undefined"
                          :style="{ color: Math.abs(scope.row.zScore) > threshold ? '#f56c6c' : '#67c23a' }"
                          class="zscore-display">
                      {{ scope.row.zScore.toFixed(2) }}
                    </span>
                    <span v-else class="no-data">-</span>
                  </div>
                </template>
              </el-table-column>

              <el-table-column prop="isAnomaly" label="异常判定" width="80" align="center">
                <template #default="scope">
                  <div class="table-cell">
                    <div v-if="scope.row.isAnomaly !== undefined">
                      <el-tag
                          :type="scope.row.isAnomaly ? 'danger' : 'success'"
                          size="small"
                          :effect="scope.row.isAnomaly ? 'dark' : 'light'"
                      >
                        {{ scope.row.isAnomaly ? '异常' : '正常' }}
                      </el-tag>
                    </div>
                    <div v-else>
                      <el-tag type="info" size="small" effect="plain">
                        未检测
                      </el-tag>
                    </div>
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>

          <div class="reset-area" v-if="state === 4">
            <div class="reset-button-wrapper">
              <el-button
                  type="primary"
                  @click="handleReset"
                  icon="Refresh"
                  class="reset-btn"
              >
                重置
              </el-button>
            </div>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref(null)
let chartInstance = null

const currentStep = ref(-1)
const state = ref(0) // 0-4的有限状态机状态
const windowSize = ref(30)
const threshold = ref(2.5)
let isRunning = false
let animationTimer = null

const timeSeries = ref([])
const dataRecords = ref([])
const anomalyIndices = ref(new Set())

function generateTimeSeries() {
  const data = []
  const mean = 100
  const stdDev = 20

  for (let i = 0; i < 100; i++) {
    let value = mean + stdDev * (Math.random() * 2 - 1)

    const presetAnomalyPositions = [15, 25, 35, 45, 55, 65, 75, 85, 95]
    if (presetAnomalyPositions.includes(i)) {
      value = mean + (Math.random() > 0.5 ? 1 : -1) * (3.5 * stdDev + Math.random() * stdDev)
    }

    data.push(parseFloat(value.toFixed(2)))
  }

  return data
}

const windowStart = computed(() => {
  if (state.value === 0 || state.value === 1) {
    return 0
  } else if (state.value === 2 || state.value === 3) {
    return Math.max(0, currentStep.value - windowSize.value + 1)
  }
  return 0
})

const windowEnd = computed(() => {
  return currentStep.value
})

const windowRangeDisplay = computed(() => {
  if (currentStep.value < 0 || state.value === 4) {
    return '-'
  }

  if (windowStart.value > windowEnd.value) {
    return '-'
  }

  return `[${windowStart.value + 1}, ${windowEnd.value + 1}]`
})

const windowDataCount = computed(() => {
  return windowEnd.value - windowStart.value + 1
})

const currentValue = computed(() => {
  return timeSeries.value[currentStep.value] || 0
})

const windowData = computed(() => {
  const start = windowStart.value
  const end = windowEnd.value
  return timeSeries.value.slice(start, end + 1)
})

const windowMean = computed(() => {
  if (windowData.value.length === 0) return 0
  const sum = windowData.value.reduce((a, b) => a + b, 0)
  return sum / windowData.value.length
})

const windowStd = computed(() => {
  if (windowData.value.length <= 1) return 0
  const mean = windowMean.value
  const squareDiffs = windowData.value.map(value => Math.pow(value - mean, 2))
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / windowData.value.length
  return Math.sqrt(avgSquareDiff)
})

const currentZScore = computed(() => {
  if (windowStd.value === 0) return 0
  return (currentValue.value - windowMean.value) / windowStd.value
})

const canDetect = computed(() => {
  return state.value === 1 || state.value === 2 || state.value === 3
})

const currentIsAnomaly = computed(() => {
  return canDetect.value && Math.abs(currentZScore.value) > threshold.value
})

const normalCount = computed(() => {
  return dataRecords.value.filter(record => record.isAnomaly === false).length
})

const anomalyCount = computed(() => {
  return dataRecords.value.filter(record => record.isAnomaly === true).length
})

function initChart() {
  if (!chartRef.value) return

  chartRef.value.style.width = '100%'
  chartRef.value.style.height = '400px'

  if (chartInstance) {
    chartInstance.dispose()
  }

  chartInstance = echarts.init(chartRef.value)

  const option = {
    backgroundColor: 'transparent',
    grid: {
      left: '3%',
      right: '3%',
      bottom: '10%',
      top: '10%',
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const point = params[0]
        const index = point.dataIndex
        const record = dataRecords.value[index]

        if (!record) return ''

        let html = `
          <div style="font-weight: bold; margin-bottom: 5px;">时间: t = ${record.step}</div>
          <div>数据值: <b>${record.value.toFixed(2)}</b></div>
        `

        if (record.zScore !== undefined) {
          html += `
            <div>Z-Score: <b style="color: ${Math.abs(record.zScore) > threshold.value ? '#F56C6C' : '#67C23A'}">${record.zScore.toFixed(2)}</b></div>
            <div>检测结果: <b style="color: ${record.isAnomaly ? '#F56C6C' : '#67C23A'}">${record.isAnomaly ? '异常' : '正常'}</b></div>
          `
        } else {
          html += '<div>检测状态: <b style="color: #909399">未检测</b></div>'
        }

        return html
      },
      backgroundColor: 'rgba(0,0,0,0.8)',
      borderColor: '#409EFF',
      textStyle: { color: '#fff' }
    },
    xAxis: {
      type: 'category',
      data: Array.from({ length: 100 }, (_, i) => `t${i + 1}`),
      name: '时间',
      nameLocation: 'middle',
      nameGap: 30,
      axisLine: { lineStyle: { color: '#999' } },
      axisLabel: {
        color: '#666',
        interval: 9,
        formatter: function(value, index) {
          if (index % 10 === 0) return value
          return ''
        }
      },
      splitLine: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '数据值',
      axisLine: { lineStyle: { color: '#999' } },
      axisLabel: { color: '#666' },
      splitLine: {
        lineStyle: {
          color: '#eee',
          type: 'dashed'
        }
      }
    },
    series: [
      {
        name: '时间序列',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          width: 2,
          color: '#409EFF'
        },
        itemStyle: {
          color: function(params) {
            const index = params.dataIndex
            const record = dataRecords.value[index]

            if (record?.isAnomaly === true) {
              return '#F56C6C'
            } else if (record?.isAnomaly === false) {
              return '#67C23A'
            } else if (record?.isAnomaly === undefined && record !== undefined) {
              return '#A0CFFF'
            }
            return '#409EFF'
          }
        },
        data: []
      },
      {
        name: '异常标记',
        type: 'scatter',
        symbol: 'circle',
        symbolSize: 12,
        itemStyle: {
          color: '#F56C6C',
          borderColor: '#fff',
          borderWidth: 2,
          shadowBlur: 10,
          shadowColor: 'rgba(245, 108, 108, 0.5)'
        },
        data: []
      },
      {
        name: '当前点',
        type: 'scatter',
        symbol: 'circle',
        symbolSize: 18,
        itemStyle: {
          color: '#E6A23C',
          borderColor: '#fff',
          borderWidth: 3,
          shadowBlur: 15,
          shadowColor: 'rgba(230, 162, 60, 0.5)'
        },
        data: []
      }
    ]
  }

  chartInstance.setOption(option, true)

  setTimeout(() => {
    if (chartInstance) {
      chartInstance.resize()
    }
  }, 100)
}

function updateChart() {
  if (!chartInstance) return

  const lineData = []
  const anomalyMarkers = []

  for (let i = 0; i <= currentStep.value; i++) {
    const xValue = `t${i + 1}`
    const yValue = timeSeries.value[i]

    lineData.push([xValue, yValue])

    const record = dataRecords.value[i]
    if (record?.isAnomaly === true) {
      anomalyMarkers.push([xValue, yValue])
    }
  }

  const currentData = currentStep.value >= 0 ? [[`t${currentStep.value + 1}`, currentValue.value]] : []

  chartInstance.setOption({
    series: [
      {
        name: '时间序列',
        data: lineData
      },
      {
        name: '异常标记',
        data: anomalyMarkers
      },
      {
        name: '当前点',
        data: currentData
      }
    ]
  }, false)

  updateWindowGraphics()
}

function updateWindowGraphics() {
  if (!chartInstance || currentStep.value < 0) return

  chartInstance.setOption({
    graphic: []
  }, false)

  if (currentStep.value >= 0 && state.value !== 4) {
    const startX = windowStart.value
    const endX = windowEnd.value

    if (startX <= endX) {
      const xAxisData = Array.from({ length: 100 }, (_, i) => `t${i + 1}`)

      const coordSys = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [xAxisData[startX], 0])
      const coordSysEnd = chartInstance.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, [xAxisData[endX], 0])

      if (coordSys && coordSysEnd) {
        const graphics = []

        const windowColor = canDetect.value ? 'rgba(64, 158, 255, 0.15)' : 'rgba(245, 108, 108, 0.15)'
        const borderColor = canDetect.value ? '#409EFF' : '#f56c6c'

        const chartArea = chartInstance._model.getComponent('grid').coordinateSystem.getRect()

        const pixelStart = chartInstance.convertToPixel({ xAxisIndex: 0 }, startX)
        const pixelEnd = chartInstance.convertToPixel({ xAxisIndex: 0 }, endX + 0.5)

        if (pixelStart !== null && pixelEnd !== null) {
          graphics.push({
            type: 'rect',
            left: pixelStart,
            top: chartArea.y,
            shape: {
              width: pixelEnd - pixelStart,
              height: chartArea.height
            },
            style: {
              fill: windowColor,
              stroke: 'transparent'
            },
            z: -1
          })

          graphics.push({
            type: 'line',
            shape: {
              x1: pixelStart,
              y1: chartArea.y,
              x2: pixelStart,
              y2: chartArea.y + chartArea.height
            },
            style: {
              stroke: borderColor,
              lineWidth: 1,
              lineDash: [3, 3]
            },
            z: 100
          })

          graphics.push({
            type: 'line',
            shape: {
              x1: pixelEnd,
              y1: chartArea.y,
              x2: pixelEnd,
              y2: chartArea.y + chartArea.height
            },
            style: {
              stroke: borderColor,
              lineWidth: 1,
              lineDash: [3, 3]
            },
            z: 100
          })

          chartInstance.setOption({
            graphic: graphics
          }, false)
        }
      }
    }
  }
}

async function runOneStep() {
  try {
    currentStep.value++

    updateState()

    processCurrentPoint()

    await nextTick()

    updateChart()

  } catch (error) {
    console.error('运行一步时出错:', error)
  }
}

function updateState() {
  if (currentStep.value <= 13) {
    state.value = 0
  } else if (currentStep.value === 14) {
    state.value = 1
  } else if (currentStep.value >= 15 && currentStep.value <= 98) {
    state.value = 2
  } else if (currentStep.value === 99) {
    state.value = 3
    setTimeout(() => {
      state.value = 4
      isRunning = false
      if (animationTimer) {
        clearTimeout(animationTimer)
        animationTimer = null
      }
    }, 500)
  }
}

function processCurrentPoint() {
  if (currentStep.value < 0 || currentStep.value >= 100) return

  const mean = windowMean.value
  const std = windowStd.value
  const zScore = currentZScore.value

  let currentIsAnomalyNow = false
  let zScoreValue = undefined
  let isAnomalyValue = undefined

  if (canDetect.value && std > 0) {
    zScoreValue = zScore
    currentIsAnomalyNow = Math.abs(zScore) > threshold.value
    isAnomalyValue = currentIsAnomalyNow

    if (currentIsAnomalyNow) {
      anomalyIndices.value.add(currentStep.value)
    }
  }

  if (state.value === 1) {
    recheckFirst15Points()
  }

  const currentRecord = {
    step: currentStep.value + 1,
    value: currentValue.value,
    timestamp: `t${currentStep.value + 1}`,
    mean: mean,
    std: std,
    zScore: zScoreValue,
    isAnomaly: isAnomalyValue
  }

  dataRecords.value[currentStep.value] = currentRecord
}

function recheckFirst15Points() {
  for (let i = 0; i < 15; i++) {
    const windowStartIdx = 0
    const windowDataSlice = timeSeries.value.slice(windowStartIdx, i + 1)

    const mean = windowDataSlice.reduce((a, b) => a + b, 0) / windowDataSlice.length
    const std = windowDataSlice.length > 1
        ? Math.sqrt(windowDataSlice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / windowDataSlice.length)
        : 0
    const zScore = std > 0 ? (timeSeries.value[i] - mean) / std : 0

    const isAnomaly = Math.abs(zScore) > threshold.value

    let record = dataRecords.value[i]
    if (!record) {
      record = {
        step: i + 1,
        value: timeSeries.value[i],
        timestamp: `t${i + 1}`,
        mean: mean,
        std: std,
        zScore: zScore,
        isAnomaly: isAnomaly
      }
      dataRecords.value[i] = record
    } else {
      record.mean = mean
      record.std = std
      record.zScore = zScore
      record.isAnomaly = isAnomaly
    }

    if (isAnomaly) {
      anomalyIndices.value.add(i)
    } else {
      anomalyIndices.value.delete(i)
    }
  }
}

function autoRun() {
  if (isRunning || currentStep.value >= 99) return

  isRunning = true

  const runStep = () => {
    if (currentStep.value < 99 && isRunning) {
      runOneStep()
      animationTimer = setTimeout(runStep, 500) // 0.5秒间隔
    } else {
      isRunning = false
      if (animationTimer) {
        clearTimeout(animationTimer)
        animationTimer = null
      }
    }
  }

  runStep()
}

function handleReset() {
  isRunning = false
  if (animationTimer) {
    clearTimeout(animationTimer)
    animationTimer = null
  }

  state.value = 4
  currentStep.value = -1
  anomalyIndices.value.clear()
  dataRecords.value = []

  timeSeries.value = generateTimeSeries()

  if (chartInstance) {
    chartInstance.dispose()

    nextTick(() => {
      initChart()

      setTimeout(() => {
        state.value = 0
        autoRun()
      }, 300)
    })
  }
}

function handleResize() {
  if (chartInstance) {
    chartInstance.resize()
    updateWindowGraphics()
  }
}

onMounted(() => {
  timeSeries.value = generateTimeSeries()

  nextTick(() => {
    initChart()

    setTimeout(() => {
      autoRun()
    }, 1000)
  })

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  isRunning = false
  if (animationTimer) {
    clearTimeout(animationTimer)
    animationTimer = null
  }
  if (chartInstance) {
    chartInstance.dispose()
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.zscore-demo {
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e8f0 100%);
  min-height: 100vh;
  box-sizing: border-box;
}

.header {
  text-align: center;
  margin-bottom: 30px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  box-sizing: border-box;
}

.header h1 {
  margin: 0;
  font-size: 32px;
  color: #303133;
}

.subtitle {
  margin: 10px 0 0;
  font-size: 16px;
  color: #909399;
}

.main-content {
  display: flex;
  gap: 20px;
  min-height: calc(100vh - 150px);
  box-sizing: border-box;
  width: 100%;
  overflow: hidden;
}

.left-section {
  flex: 2;
  min-width: 0;
}

.right-section {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.chart-card,
.data-card {
  height: 100%;
  border-radius: 12px;
  box-sizing: border-box;
  overflow: hidden;
}

.data-card {
  width: 100%;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.chart-stats {
  display: flex;
  align-items: center;
  gap: 15px;
  flex-wrap: wrap;
}

.step-count {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.chart-container {
  width: 100%;
  height: 400px;
  min-height: 400px;
  box-sizing: border-box;
}

.window-info {
  margin-top: 20px;
}

:deep(.el-descriptions__label) {
  font-weight: 600;
  color: #606266;
}

:deep(.el-descriptions__content) {
  color: #303133;
}

.data-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  flex-wrap: wrap;
  gap: 10px;
}

.data-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.data-table-container {
  flex: 1;
  margin-top: 10px;
  width: 100%;
  overflow: hidden;
}

:deep(.el-table) {
  width: 100% !important;
  table-layout: fixed !important;
}

:deep(.el-table th.el-table__cell) {
  background-color: #f8f9fa !important;
  font-weight: 600 !important;
  color: #606266 !important;
  text-align: center !important;
  vertical-align: middle !important;
  height: 48px !important;
  line-height: 48px !important;
}

:deep(.el-table td.el-table__cell) {
  text-align: center !important;
  vertical-align: middle !important;
  height: 40px !important;
  line-height: 40px !important;
  padding: 0 !important;
}

.table-cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 100% !important;
  width: 100% !important;
  padding: 0 !important;
  margin: 0 !important;
}

.current-step {
  font-weight: bold;
  color: #409EFF;
  background-color: #f0f8ff;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
}

.data-value {
  font-weight: bold;
  color: #303133;
  font-size: 14px;
  display: inline-block;
}

.zscore-display {
  font-weight: bold;
  font-size: 14px;
  display: inline-block;
}

.no-data {
  color: #909399;
  font-style: italic;
  font-size: 12px;
  display: inline-block;
}

.reset-area {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  padding: 10px 0;
}

.reset-button-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

.reset-btn {
  width: 200px;
  height: 40px;
  font-size: 16px;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

:deep(.reset-btn > span) {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100%;
}

:deep(.el-button .el-icon) {
  margin-right: 8px;
}

@media (max-width: 1200px) {
  .main-content {
    flex-direction: column;
  }

  .left-section,
  .right-section {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .header h1 {
    font-size: 24px;
  }

  .header .subtitle {
    font-size: 14px;
  }

  .chart-container {
    height: 300px;
    min-height: 300px;
  }

  .data-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .data-stats {
    width: 100%;
    justify-content: space-between;
  }

  .chart-stats {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .reset-btn {
    width: 180px;
  }
}

:deep(.el-table tr:hover) {
  background-color: #f5f7fa;
}

:deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background-color: #fafafa;
}

:deep(.el-table--border) {
  border: 1px solid #ebeef5;
  border-right: 0;
  border-bottom: 0;
}

:deep(.el-table--border td, .el-table--border th) {
  border-right: 1px solid #ebeef5;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>