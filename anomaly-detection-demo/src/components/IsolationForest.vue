<template>
  <div class="isolated-forest-demo">
    <div class="header-card">
      <div class="header-content">
        <h1>🌲 孤立森林算法可视化演示</h1>
        <p class="subtitle">基于随机树隔离的异常检测算法</p>
      </div>
    </div>

    <div class="main-layout">
      <div class="left-section">
        <el-card class="coordinate-card" shadow="hover">
          <template #header>
            <h3>二维数据点分布</h3>
          </template>

          <div class="coordinate-container">
            <svg :width="coordinateWidth" :height="coordinateHeight" class="coordinate-svg">
              <g v-for="x in 10" :key="'x' + x">
                <line
                    :x1="x * gridSize"
                    y1="0"
                    :x2="x * gridSize"
                    :y2="coordinateHeight"
                    stroke="#e4e7ed"
                    stroke-width="1"
                />
              </g>

              <g v-for="y in 10" :key="'y' + y">
                <line
                    x1="0"
                    :y1="y * gridSize"
                    :x2="coordinateWidth"
                    :y2="y * gridSize"
                    stroke="#e4e7ed"
                    stroke-width="1"
                />
              </g>

              <line
                  v-for="(line, index) in isolationLines"
                  :key="'line' + index"
                  :x1="line.type === 'vertical' ? (line.value / 200) * coordinateWidth : 0"
                  :y1="line.type === 'horizontal' ? (1 - line.value / 200) * coordinateHeight : 0"
                  :x2="line.type === 'vertical' ? (line.value / 200) * coordinateWidth : coordinateWidth"
                  :y2="line.type === 'horizontal' ? (1 - line.value / 200) * coordinateHeight : coordinateHeight"
                  :stroke="line.color"
                  stroke-width="2"
                  stroke-dasharray="5,5"
                  opacity="0.7"
              />

              <circle
                  v-for="point in dataPoints"
                  :key="point.id"
                  :cx="(point.x / 200) * coordinateWidth"
                  :cy="(1 - point.y / 200) * coordinateHeight"
                  :r="pointRadius"
                  :fill="point.isAnomaly === null ? '#909399' : (point.isAnomaly ? '#f56c6c' : '#409EFF')"
                  stroke="#fff"
                  stroke-width="2"
                  opacity="0.8"
              />
              <text
                  v-for="point in dataPoints"
                  :key="'label' + point.id"
                  :x="(point.x / 200) * coordinateWidth"
                  :y="(1 - point.y / 200) * coordinateHeight - pointRadius - 5"
                  text-anchor="middle"
                  fill="#303133"
                  font-size="12"
                  font-weight="bold"
              >
                P{{ point.id }}
              </text>

              <g v-for="x in 10" :key="'xlabel' + x" class="axis-labels top-layer">
                <text
                    :x="x * gridSize"
                    :y="coordinateHeight + 15"
                    text-anchor="middle"
                    fill="#909399"
                    font-size="12"
                >
                  {{ (x * 20).toFixed(0) }}
                </text>
              </g>

              <g v-for="y in 10" :key="'ylabel' + y" class="axis-labels top-layer">
                <text
                    :x="-15"
                    :y="y * gridSize"
                    text-anchor="end"
                    fill="#909399"
                    font-size="12"
                    dy="4"
                >
                  {{ (200 - y * 20).toFixed(0) }}
                </text>
              </g>
            </svg>
          </div>

          <div class="coordinate-legend">
            <div class="legend-row">
              <div class="legend-item">
                <div class="legend-color normal"></div>
                <span>正常点</span>
              </div>
              <div class="legend-item">
                <div class="legend-color anomaly"></div>
                <span>异常点</span>
              </div>
              <div class="legend-item">
                <div class="legend-color undetected"></div>
                <span>未检测</span>
              </div>
            </div>
            <div class="legend-row">
              <div class="legend-item">
                <div class="legend-line vertical"></div>
                <span>垂直隔离</span>
              </div>
              <div class="legend-item">
                <div class="legend-line horizontal"></div>
                <span>水平隔离</span>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <div class="right-section">
        <el-card class="tree-display-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <h3>孤立树结构展示</h3>
              <div class="tree-controls">
                <el-select
                    v-model="currentTreeIndex"
                    placeholder="选择孤立树"
                    size="small"
                    style="width: 120px;"
                    @change="switchTree"
                    :disabled="isBuildingTree"
                >
                  <el-option
                      v-for="tree in isolationTrees"
                      :key="tree.id"
                      :label="`孤立树 ${tree.id}`"
                      :value="tree.id"
                  />
                </el-select>

                <el-button
                    v-if="showBuildTreeButton"
                    @click="buildIsolationTree"
                    type="primary"
                    icon="CirclePlus"
                    size="small"
                    :loading="isBuildingTree"
                    :disabled="isBuildingTree"
                >
                  {{ isBuildingTree ? '正在构建...' : '新建孤立树' }}
                </el-button>
                <el-tag
                    v-if="showForestCompleteTag"
                    type="success"
                    effect="dark"
                    style="margin-left: 10px;"
                >
                  孤立森林建立完毕
                </el-tag>
              </div>
            </div>
          </template>

          <div class="tree-section">
            <div class="tree-visualization">
              <div ref="treeContainerRef" class="tree-container">
              </div>
            </div>

            <div class="node-table-container">
              <el-table
                  :data="currentTreeNodes"
                  height="100%"
                  stripe
                  size="small"
                  style="width: 100%;"
              >
                <el-table-column prop="nodeId" label="节点ID" width="80" align="center" />
                <el-table-column label="节点类型" width="90" align="center">
                  <template #default="scope">
                    <el-tag
                        :type="scope.row.isLeaf ? 'success' : 'info'"
                        size="small"
                    >
                      {{ scope.row.isLeaf ? '叶节点' : '内部节点' }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column prop="pointCount" label="点数" width="70" align="center" />
                <el-table-column label="数据点" align="center">
                  <template #default="scope">
                    <div class="point-list">
                      {{ scope.row.points.map(p => `P${p}`).join(', ') }}
                    </div>
                  </template>
                </el-table-column>
                <el-table-column label="隔离信息" width="120" align="center">
                  <template #default="scope">
                    <div v-if="scope.row.splitInfo">
                      {{ scope.row.splitInfo.feature }}={{ scope.row.splitValue.toFixed(3) }}
                    </div>
                    <span v-else class="empty-cell">-</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-card>
      </div>

      <div class="bottom-section">
        <el-card class="data-record-card" shadow="hover">
          <template #header>
            <div class="data-header">
              <h3>数据记录</h3>
              <div class="stats-tags" v-if="showForestCompleteTag">
                <el-tag type="success" size="small" class="stat-tag">
                  正常: {{ normalCount }}
                </el-tag>
                <el-tag type="danger" size="small" class="stat-tag">
                  异常: {{ anomalyCount }}
                </el-tag>
              </div>
              <el-button
                  v-if="showForestCompleteTag"
                  @click="resetAll"
                  type="primary"
                  size="small"
                  icon="Refresh"
                  class="reset-button"
              >
                重置
              </el-button>
            </div>
          </template>

          <div class="data-table-container">
            <el-table
                :data="dataRecords"
                height="400"
                stripe
                border
                size="small"
                style="width: 100%;"
                :cell-style="{ textAlign: 'center' }"
                :header-cell-style="{ textAlign: 'center' }"
            >
              <el-table-column prop="id" label="数据点" width="80" align="center">
                <template #default="scope">
                  <span class="point-id">P{{ scope.row.id }}</span>
                </template>
              </el-table-column>
              <el-table-column label="坐标" width="120" align="center">
                <template #default="scope">
                  ({{ scope.row.x.toFixed(0) }}, {{ scope.row.y.toFixed(0) }})
                </template>
              </el-table-column>
              <el-table-column label="孤立树1路径长度" width="140" align="center">
                <template #default="scope">
                  <span :style="{ color: getPathLengthColor(scope.row.pathLengths[0]) }">
                    {{ scope.row.pathLengths[0] !== null ? Math.round(scope.row.pathLengths[0]) : '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="孤立树2路径长度" width="140" align="center">
                <template #default="scope">
                  <span :style="{ color: getPathLengthColor(scope.row.pathLengths[1]) }">
                    {{ scope.row.pathLengths[1] !== null ? Math.round(scope.row.pathLengths[1]) : '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="孤立树3路径长度" width="140" align="center">
                <template #default="scope">
                  <span :style="{ color: getPathLengthColor(scope.row.pathLengths[2]) }">
                    {{ scope.row.pathLengths[2] !== null ? Math.round(scope.row.pathLengths[2]) : '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="路径长度均值" width="120" align="center">
                <template #default="scope">
                  <span
                      :style="{
                      color: scope.row.avgPathLength ?
                        getAvgPathLengthColor(scope.row.avgPathLength) : '#909399'
                    }"
                      class="avg-path"
                  >
                    {{ scope.row.avgPathLength?.toFixed(2) || '-' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="异常分数s" width="120" align="center">
                <template #default="scope">
                  <el-progress
                      v-if="scope.row.anomalyScore"
                      :percentage="Math.min(100, scope.row.anomalyScore * 100)"
                      :status="getScoreStatus(scope.row.anomalyScore)"
                      :stroke-width="10"
                      :show-text="false"
                      style="width: 100px; margin: 0 auto;"
                  />
                  <span
                      v-if="scope.row.anomalyScore"
                      :style="{ color: getScoreColor(scope.row.anomalyScore) }"
                      class="score-value"
                  >
                    {{ scope.row.anomalyScore.toFixed(3) }}
                  </span>
                  <span v-else class="empty-cell">-</span>
                </template>
              </el-table-column>
              <el-table-column label="异常判定" width="100" align="center">
                <template #default="scope">
                  <el-tag
                      v-if="scope.row.isAnomaly !== null"
                      :type="scope.row.isAnomaly ? 'danger' : 'success'"
                      size="small"
                      :effect="scope.row.isAnomaly ? 'dark' : 'plain'"
                  >
                    {{ scope.row.isAnomaly ? '异常' : '正常' }}
                  </el-tag>
                  <el-tag v-else type="info" size="small" effect="plain">
                    未检测
                  </el-tag>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const coordinateWidth = 400
const coordinateHeight = 300
const gridSize = coordinateWidth / 10
const pointRadius = 6

const treeContainerRef = ref(null)

const dataPoints = ref([])
const isolationLines = ref([])
const isolationTrees = ref([])
const currentTreeIndex = ref(1)
const isBuildingTree = ref(false)

const dataRecords = ref([])

const showBuildTreeButton = computed(() => {
  return isBuildingTree.value || isolationTrees.value.length < 3
})

const showForestCompleteTag = computed(() => {
  return isolationTrees.value.length === 3 && !isBuildingTree.value
})

const currentTreeNodes = computed(() => {
  const tree = isolationTrees.value.find(t => t.id === currentTreeIndex.value)
  return tree ? [...tree.nodes] : []
})

const normalCount = computed(() => {
  return dataPoints.value.filter(point => point.isAnomaly === false).length
})

const anomalyCount = computed(() => {
  return dataPoints.value.filter(point => point.isAnomaly === true).length
})

function generateRandomDataPoints() {
  const points = []
  const meanX = 100
  const meanY = 100
  const stdDev = 20

  for (let i = 1; i <= 8; i++) {
    let u1 = Math.random()
    let u2 = Math.random()
    let z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2)
    let z1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2)

    let x = meanX + z0 * stdDev
    let y = meanY + z1 * stdDev

    x = Math.max(0, Math.min(200, x))
    y = Math.max(0, Math.min(200, y))

    points.push({
      id: i,
      x: x,
      y: y,
      pathLengths: new Array(3).fill(null),
      avgPathLength: null,
      anomalyScore: null,
      isAnomaly: null
    })
  }

  return points
}

function initDataRecords() {
  dataRecords.value = dataPoints.value.map(point => ({
    id: point.id,
    x: point.x,
    y: point.y,
    pathLengths: [...point.pathLengths],
    avgPathLength: point.avgPathLength,
    anomalyScore: point.anomalyScore,
    isAnomaly: point.isAnomaly
  }))
}

async function buildIsolationTree() {
  if (isolationTrees.value.length >= 3) {
    console.log('已有3棵孤立树，不再构建新的树')
    return
  }

  isBuildingTree.value = true
  const treeId = isolationTrees.value.length + 1
  console.log(`开始构建第 ${treeId} 棵孤立树`)

  const tree = {
    id: treeId,
    nodes: [],
    isComplete: false,
    nodeMap: new Map()
  }

  isolationTrees.value.push(tree)
  currentTreeIndex.value = treeId

  const currentTreePoints = dataPoints.value.map(p => ({...p}))

  const rootNode = {
    nodeId: 1,
    points: currentTreePoints.map(p => p.id),
    pointCount: currentTreePoints.length,
    depth: 0,
    isLeaf: false,
    splitInfo: null,
    splitValue: null,
    children: [],
    parentId: null,
    x: 0,
    y: 0
  }

  tree.nodes.push(rootNode)
  tree.nodeMap.set(1, rootNode)
  tree.currentNodeId = 2

  async function processNode(node, points, depth = 0) {
    if (node.pointCount <= 1 || depth >= 8) {
      node.isLeaf = true
      updateTreeTable(tree)
      return node
    }

    const feature = Math.random() < 0.5 ? 'x' : 'y'
    const values = points.map(p => p[feature])
    const minVal = Math.min(...values)
    const maxVal = Math.max(...values)
    const splitValue = minVal + Math.random() * (maxVal - minVal)

    node.splitValue = splitValue

    node.splitInfo = {
      feature: feature,
      splitValue: splitValue
    }

    const lineColor = `hsl(${treeId * 120}, 70%, 50%)`
    isolationLines.value.push({
      treeId: treeId,
      type: feature === 'x' ? 'vertical' : 'horizontal',
      value: splitValue,
      color: lineColor
    })

    const leftPoints = points.filter(p => p[feature] < splitValue)
    const rightPoints = points.filter(p => p[feature] >= splitValue)

    if (leftPoints.length === 0 || rightPoints.length === 0) {
      node.isLeaf = true
      updateTreeTable(tree)
      return node
    }

    const leftNode = {
      nodeId: tree.currentNodeId++,
      points: leftPoints.map(p => p.id),
      pointCount: leftPoints.length,
      depth: depth + 1,
      isLeaf: false,
      splitInfo: null,
      splitValue: null,
      children: [],
      parentId: node.nodeId
    }

    const rightNode = {
      nodeId: tree.currentNodeId++,
      points: rightPoints.map(p => p.id),
      pointCount: rightPoints.length,
      depth: depth + 1,
      isLeaf: false,
      splitInfo: null,
      splitValue: null,
      children: [],
      parentId: node.nodeId
    }

    node.children = [leftNode, rightNode]
    tree.nodes.push(leftNode, rightNode)
    tree.nodeMap.set(leftNode.nodeId, leftNode)
    tree.nodeMap.set(rightNode.nodeId, rightNode)

    updateTreeTable(tree)

    updateTreeVisualization(tree)

    await new Promise(resolve => setTimeout(resolve, 2000))

    if (leftNode.pointCount > 1) {
      await processNode(leftNode, leftPoints, depth + 1)
    } else if (leftNode.pointCount === 1) {
      leftNode.isLeaf = true
      updateTreeTable(tree)
    }

    if (rightNode.pointCount > 1) {
      await processNode(rightNode, rightPoints, depth + 1)
    } else if (rightNode.pointCount === 1) {
      rightNode.isLeaf = true
      updateTreeTable(tree)
    }

    return node
  }

  try {
    console.log(`开始处理第 ${treeId} 棵树的根节点`)
    await processNode(rootNode, currentTreePoints, 0)

    tree.isComplete = true
    console.log(`第 ${treeId} 棵树构建完成`)

    calculatePathLengths(treeId)

    if (isolationTrees.value.length === 3) {
      console.log('三棵树都构建完成，开始计算异常分数')
      await calculateAnomalyScores()
    }

    updateTreeVisualization(tree)
    updateTreeTable(tree)

  } catch (error) {
    console.error('建树过程中出错:', error)
  } finally {
    isBuildingTree.value = false
    console.log(`第 ${treeId} 棵树构建结束，isBuildingTree.value = ${isBuildingTree.value}`)
  }
}

function updateTreeTable(tree) {
  const currentTree = isolationTrees.value.find(t => t.id === tree.id)
  if (currentTree) {
    currentTree.nodes = [...currentTree.nodes]
    if (currentTreeIndex.value === tree.id) {
      currentTreeIndex.value = tree.id
    }
  }
}

function calculatePathLengths(treeId) {
  const tree = isolationTrees.value.find(t => t.id === treeId)
  if (!tree) return

  dataPoints.value.forEach(point => {
    const pathLength = findPathLength(tree.nodes[0], point.id, 0)
    point.pathLengths[treeId - 1] = pathLength
  })

  initDataRecords()
}

function findPathLength(node, pointId, currentDepth) {
  if (!node.points.includes(pointId)) {
    return null
  }

  if (node.isLeaf || node.pointCount <= 1) {
    const adjustment = node.pointCount <= 1 ? 0 : Math.log2(node.pointCount - 1)
    return Math.round(currentDepth + adjustment)
  }

  for (const childNode of node.children) {
    if (childNode.points.includes(pointId)) {
      return findPathLength(childNode, pointId, currentDepth + 1)
    }
  }

  return currentDepth
}

async function calculateAnomalyScores() {
  console.log('开始计算异常分数')
  const n = dataPoints.value.length

  const cN = calculateCN(n)

  dataPoints.value.forEach(point => {
    const validPathLengths = point.pathLengths.filter(pl => pl !== null)
    if (validPathLengths.length === 0) {
      point.avgPathLength = null
      point.anomalyScore = null
      return
    }

    point.avgPathLength = validPathLengths.reduce((sum, pl) => sum + pl, 0) / validPathLengths.length

    point.anomalyScore = Math.pow(2, -point.avgPathLength / cN)

    point.isAnomaly = point.anomalyScore > 0.6
  })

  console.log('异常分数计算完成')
  initDataRecords()
}

function calculateCN(n) {
  if (n <= 1) return 0
  const harmonicNumber = Array.from({ length: n - 1 }, (_, i) => 1 / (i + 1))
      .reduce((sum, val) => sum + val, 0)
  return 2 * harmonicNumber - (2 * (n - 1) / n)
}

function updateTreeVisualization(tree) {
  if (!treeContainerRef.value || !tree || tree.nodes.length === 0) return

  treeContainerRef.value.innerHTML = ''

  const containerWidth = treeContainerRef.value.clientWidth
  const containerHeight = treeContainerRef.value.clientHeight

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', '100%')
  svg.setAttribute('height', '100%')
  svg.style.background = 'white'

  const nodes = tree.nodes
  const maxDepth = Math.max(...nodes.map(n => n.depth))

  if (maxDepth === 0) {
    const root = nodes[0]
    root.x = containerWidth / 2
    root.y = 30

    drawNode(svg, root)
  } else {
    const levelPositions = {}

    for (const node of nodes) {
      if (!levelPositions[node.depth]) {
        levelPositions[node.depth] = []
      }
      levelPositions[node.depth].push(node)
    }

    for (const depth in levelPositions) {
      const nodesAtDepth = levelPositions[depth]
      const levelNodeCount = nodesAtDepth.length

      nodesAtDepth.forEach((node, index) => {
        const levelWidth = containerWidth / (levelNodeCount + 1)
        node.x = levelWidth * (index + 1)

        const verticalSpacing = Math.min(70, (containerHeight - 60) / (maxDepth + 1))
        node.y = 30 + (node.depth * verticalSpacing)
      })
    }

    nodes.forEach(node => {
      if (node.parentId) {
        const parent = nodes.find(n => n.nodeId === node.parentId)
        if (parent) {
          const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
          line.setAttribute('x1', parent.x)
          line.setAttribute('y1', parent.y + 10)
          line.setAttribute('x2', node.x)
          line.setAttribute('y2', node.y - 10)
          line.setAttribute('stroke', '#409EFF')
          line.setAttribute('stroke-width', '1.5')
          svg.appendChild(line)
        }
      }
    })

    nodes.forEach(node => {
      drawNode(svg, node)
    })
  }

  treeContainerRef.value.appendChild(svg)
}

function drawNode(svg, node) {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
  circle.setAttribute('cx', node.x)
  circle.setAttribute('cy', node.y)
  circle.setAttribute('r', 12)
  circle.setAttribute('fill', node.isLeaf ? '#67C23A' : '#409EFF')
  circle.setAttribute('stroke', '#fff')
  circle.setAttribute('stroke-width', '1.5')
  svg.appendChild(circle)

  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text')
  text.setAttribute('x', node.x)
  text.setAttribute('y', node.y)
  text.setAttribute('text-anchor', 'middle')
  text.setAttribute('dy', '0.3em')
  text.setAttribute('fill', '#fff')
  text.style.fontWeight = 'bold'
  text.style.fontSize = '10px'
  text.textContent = node.nodeId
  svg.appendChild(text)
}

function switchTree() {
  const tree = isolationTrees.value.find(t => t.id === currentTreeIndex.value)
  if (tree) {
    updateTreeVisualization(tree)
  }
}

function resetAll() {
  dataPoints.value = generateRandomDataPoints()
  isolationLines.value = []
  isolationTrees.value = []
  currentTreeIndex.value = 1
  isBuildingTree.value = false
  dataRecords.value = []

  initDataRecords()

  if (treeContainerRef.value) {
    treeContainerRef.value.innerHTML = ''
  }
}

function getPathLengthColor(length) {
  if (!length) return "#909399"
  if (length < 3) return "#f56c6c"
  if (length < 5) return "#e6a23c"
  return "#67c23a"
}

function getAvgPathLengthColor(length) {
  if (!length) return "#909399"
  if (length < 4) return "#f56c6c"
  if (length < 6) return "#e6a23c"
  return "#67c23a"
}

function getScoreColor(score) {
  if (!score) return "#909399"
  if (score > 0.6) return "#f56c6c"
  if (score > 0.5) return "#e6a23c"
  return "#67c23a"
}

function getScoreStatus(score) {
  if (!score) return undefined
  if (score > 0.6) return "exception"
  if (score > 0.5) return "warning"
  return "success"
}

onMounted(() => {
  dataPoints.value = generateRandomDataPoints()
  initDataRecords()

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

function handleResize() {
  if (currentTreeIndex.value) {
    const tree = isolationTrees.value.find(t => t.id === currentTreeIndex.value)
    if (tree) {
      updateTreeVisualization(tree)
    }
  }
}

watch(() => dataPoints.value, () => {
  initDataRecords()
}, { deep: true })

watch(() => isolationTrees.value, () => {
  if (currentTreeIndex.value) {
    const tree = isolationTrees.value.find(t => t.id === currentTreeIndex.value)
    if (tree) {
      updateTreeVisualization(tree)
    }
  }
}, { deep: true })
</script>

<style scoped>
.isolated-forest-demo {
  padding: 20px;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8edf5 100%);
  min-height: 100vh;
}

.header-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  text-align: center;
}

.header-content h1 {
  margin: 0;
  font-size: 28px;
  color: #303133;
}

.subtitle {
  margin: 10px 0 0;
  font-size: 16px;
  color: #909399;
}

.main-layout {
  display: grid;
  grid-template-areas:
    "left right"
    "bottom bottom";
  grid-template-columns: 1fr 1.5fr;
  grid-template-rows: auto auto;
  gap: 20px;
}

@media (max-width: 1200px) {
  .main-layout {
    grid-template-areas:
      "left"
      "right"
      "bottom";
    grid-template-columns: 1fr;
    grid-template-rows: auto auto auto;
  }
}

.left-section {
  grid-area: left;
}

.right-section {
  grid-area: right;
}

.bottom-section {
  grid-area: bottom;
}

.coordinate-card,
.tree-display-card,
.data-record-card {
  border-radius: 12px;
  border: 1px solid #e4e7ed;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
}

.coordinate-card:hover,
.tree-display-card:hover,
.data-record-card:hover {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

:deep(.el-card__header) {
  padding: 16px 20px;
  border-bottom: 1px solid #e4e7ed;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3,
.data-header h3 {
  margin: 0;
  font-size: 16px;
  color: #303133;
  font-weight: 600;
}

.tree-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.coordinate-container {
  width: 100%;
  height: 300px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: white;
  border-radius: 8px;
  margin: 0 auto;
  overflow: visible;
}

.coordinate-svg {
  display: block;
  margin: 0 auto;
  overflow: visible;
}

.coordinate-svg .axis-labels {
  z-index: 100;
}

.coordinate-svg .top-layer {
  position: relative;
  z-index: 10;
}

.coordinate-legend {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 15px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
}

.legend-row {
  display: flex;
  justify-content: center;
  gap: 20px;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #606266;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid #fff;
}

.legend-color.normal {
  background: #409EFF;
}

.legend-color.anomaly {
  background: #f56c6c;
}

.legend-color.undetected {
  background: #909399;
}

.legend-line {
  width: 20px;
  height: 2px;
}

.legend-line.vertical {
  background: linear-gradient(90deg, transparent 25%, #409EFF 25%, #409EFF 75%, transparent 75%);
}

.legend-line.horizontal {
  background: linear-gradient(90deg, transparent 25%, #67C23A 25%, #67C23A 75%, transparent 75%);
}

.tree-section {
  display: flex;
  gap: 20px;
  height: 450px;
  padding: 0 20px 20px;
}

.tree-visualization {
  flex: 1.5;
  min-width: 300px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  overflow: hidden;
}

.tree-container {
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

.node-table-container {
  flex: 1;
  min-width: 250px;
  background: white;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  overflow: hidden;
}

.point-list {
  font-size: 11px;
  font-family: 'Courier New', monospace;
  color: #606266;
  white-space: normal;
  word-break: break-all;
  line-height: 1.4;
}

.empty-cell {
  color: #c0c4cc;
  font-style: italic;
}

.data-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
}

.data-header h3 {
  margin: 0;
  font-size: 16px;
  color: #303133;
  font-weight: 600;
}

.stats-tags {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
}

.stat-tag {
  flex-shrink: 0;
}

.reset-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 7px 15px !important;
  margin-left: auto;
}

.data-table-container {
  height: 400px;
  padding: 0 20px 20px;
  display: flex;
  justify-content: center;
}

:deep(.data-table-container .el-table) {
  width: auto !important;
  margin: 0 auto;
}

.point-id {
  font-weight: bold;
  color: #303133;
}

.avg-path {
  font-weight: bold;
}

.score-value {
  display: inline-block;
  margin-left: 10px;
  font-weight: bold;
  min-width: 50px;
}

.el-button {
  transition: all 0.3s ease;
}

.el-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.el-button:active {
  transform: translateY(0);
}

:deep(.el-table) {
  font-size: 12px;
}

:deep(.el-table .el-table__header th) {
  background: #f5f7fa;
  color: #303133;
  font-weight: 600;
  text-align: center !important;
}

:deep(.el-table .el-table__row) {
  transition: all 0.3s;
}

:deep(.el-table .el-table__row:hover) {
  background: #f0f9ff;
}

:deep(.el-table .el-table__cell) {
  text-align: center !important;
  padding: 8px 0;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-track {
  background: #f1f1f1;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

:deep(.el-table__body-wrapper)::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

@media (max-width: 768px) {
  .main-layout {
    gap: 15px;
  }

  .coordinate-container {
    height: 250px;
  }

  .tree-section {
    flex-direction: column;
    height: auto;
  }

  .tree-visualization,
  .node-table-container {
    min-width: 100%;
    height: 300px;
  }

  .data-header {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }

  .stats-tags {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
  }

  .reset-button {
    width: 100%;
    margin-left: 0;
  }

  .data-table-container {
    height: 350px;
  }
}

@keyframes drawLine {
  from {
    stroke-dashoffset: 100;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.coordinate-svg line {
  animation: drawLine 1s ease-out;
}

:deep(.el-progress-bar) {
  margin-right: 0;
}

:deep(.el-progress-bar__inner) {
  transition: width 0.6s ease;
}

:deep(.el-tag) {
  transition: all 0.3s ease;
}

:deep(.el-tag:hover) {
  transform: scale(1.05);
}

:deep(.el-select .el-input__inner) {
  font-size: 12px;
}

:deep(.el-card__body) {
  padding: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

h1, h2, h3, h4 {
  margin: 0;
  line-height: 1.4;
}

p {
  margin: 0;
  line-height: 1.6;
}
</style>