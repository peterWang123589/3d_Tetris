<template>
  <div class="tetris-container" ref="containerRef">
    
    <!-- UI Overlay -->
    <div class="ui-overlay">
      <!-- Score Panel -->
      <div class="score-panel">
        <div class="score-item">
          <span class="label">Score:</span>
          <span class="value">{{ gameState.score }}</span>
        </div>
        <div class="score-item">
          <span class="label">Level:</span>
          <span class="value">{{ gameState.level }}</span>
        </div>
        <div class="score-item">
          <span class="label">Lines:</span>
          <span class="value">{{ gameState.lines }}</span>
        </div>
        <div class="score-item" v-if="gameState.nextPiece">
          <span class="label">Next:</span>
          <span class="next-piece" :style="{ color: getColorForType(gameState.nextPiece.type) }">
            {{ gameState.nextPiece.type }}
          </span>
        </div>
        <div class="score-item" v-if="gameState.currentPiece">
          <span class="label">Rotations:</span>
          <div class="rotation-display">
            <span class="rotation-axis">XY:{{ gameState.currentPiece.rotations.xy }}</span>
            <span class="rotation-axis">XZ:{{ gameState.currentPiece.rotations.xz }}</span>
            <span class="rotation-axis">YZ:{{ gameState.currentPiece.rotations.yz }}</span>
          </div>
        </div>
        <div class="score-item">
          <span class="label">Audio:</span>
          <button @click="toggleAudio" class="audio-toggle" :class="{ active: audioEnabled }">
            {{ audioEnabled ? '🔊' : '🔇' }}
          </button>
        </div>
      </div>

      <!-- Game Controls -->
      <div class="controls-panel">
        <button 
          @click="handleStart" 
          :disabled="gameState.isGameOver && !canStart"
          class="control-btn primary"
        >
          {{ gameState.isGameOver ? 'New Game' : (gameState.isPaused ? 'Resume' : 'Start') }}
        </button>
        <button 
          @click="handlePause" 
          :disabled="gameState.isGameOver || !gameStarted"
          class="control-btn"
        >
          {{ gameState.isPaused ? 'Resume' : 'Pause' }}
        </button>
        <button @click="handleReset" class="control-btn">
          Reset
        </button>
      </div>

      <!-- Controls Info -->
      <div class="controls-info" v-if="!isMobile">
        <h3>Game Controls</h3>
        <div class="control-list">
          <div class="control-item">
            <kbd>A</kbd><kbd>D</kbd> - Move Left/Right
          </div>
          <div class="control-item">
            <kbd>W</kbd><kbd>S</kbd> - Move Forward/Backward
          </div>
          <div class="control-item">
            <kbd>↑</kbd> - Rotate XY Plane
          </div>
          <div class="control-item">
            <kbd>Q</kbd> - Rotate XZ Plane
          </div>
          <div class="control-item">
            <kbd>E</kbd> - Rotate YZ Plane
          </div>
          <div class="control-item">
            <kbd>↓</kbd> - Soft Drop
          </div>
          <div class="control-item">
            <kbd>Space</kbd> - Hard Drop
          </div>
          <div class="control-item">
            <kbd>P</kbd> - Pause
          </div>
        </div>
        
        <h3 style="margin-top: 20px;">Camera Controls</h3>
        <div class="control-list">
          <div class="control-item">
            <kbd>Mouse Left</kbd> - Drag to rotate camera
          </div>
          <div class="control-item">
            <kbd>Mouse Wheel</kbd> - Zoom in/out
          </div>
          <div class="control-item">
            <kbd>X</kbd> - Hold to rotate around board
          </div>
        </div>
      </div>


      <!-- Combo Display -->
      <div v-if="comboInfo" class="combo-display">
        <div class="combo-text">
          <span class="combo-count">{{ comboInfo.count }}x COMBO!</span>
          <span class="combo-bonus">+{{ comboInfo.bonus }} Bonus</span>
        </div>
      </div>

      <!-- Mobile Warning/Compatibility Issues -->
      <div v-if="showMobileWarning" class="mobile-warning">
        <div class="warning-content">
          <h2>🎮 Welcome to 3D Tetris!</h2>
          <p>For the best mobile experience:</p>
          <ul>
            <li>🔄 Use landscape orientation</li>
            <li>🖐️ Tap and drag to rotate camera</li>
            <li>👆 Double-tap for hard drop</li>
            <li>📷 Use camera button for screenshots</li>
          </ul>
          <button @click="showMobileWarning = false" class="control-btn primary">
            Start Playing!
          </button>
        </div>
      </div>

      <!-- Game Over Modal -->
      <div v-if="gameState.isGameOver" class="game-over-modal">
        <div class="modal-content">
          <h2>Game Over!</h2>
          <div class="final-score">
            <p>Final Score: <span class="highlight">{{ gameState.score }}</span></p>
            <p>Level Reached: <span class="highlight">{{ gameState.level }}</span></p>
            <p>Lines Cleared: <span class="highlight">{{ gameState.lines }}</span></p>
          </div>
          <button @click="handleStart" class="control-btn primary large">
            Play Again
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, reactive, nextTick } from 'vue'
import { Scene3D } from '@/core/Scene3D'
import { GameEngine } from '@/core/GameEngine'
import { BlockRenderer } from '@/core/BlockRenderer'
import { ParticleSystem } from '@/core/ParticleSystem'
import { TouchControls } from '@/core/TouchControls'
import { DeviceDetection } from '@/utils/deviceDetection'
import { TETROMINO_SHAPES } from '@/core/TetrominoShapes3D'
import { GameState, GameConfig, TetrominoType, Position } from '@/types'
import * as THREE from 'three'

// Refs
const containerRef = ref<HTMLElement>()

// Game instances
let scene3d: Scene3D | null = null
let gameEngine: GameEngine | null = null
let blockRenderer: BlockRenderer | null = null
let particleSystem: ParticleSystem | null = null
let touchControls: TouchControls | null = null
let deviceDetection: DeviceDetection | null = null

// State
const gameState = reactive<GameState>({
  board: [],
  currentPiece: null,
  nextPiece: null,
  score: 0,
  level: 1,
  lines: 0,
  isGameOver: false,
  isPaused: false
})

const gameStarted = ref(false)
const canStart = ref(true)
const comboInfo = ref<{ count: number; bonus: number; showTime: number } | null>(null)
const audioEnabled = ref(true)
const isMobile = ref(false)
const showMobileWarning = ref(false)

// Game objects
const blockMeshes = new Map<string, THREE.Mesh>()
const currentPieceMeshes: THREE.Mesh[] = []
const ghostPieceMeshes: THREE.Mesh[] = []
let boardOutline: THREE.Group | null = null
let gridLines: THREE.Group | null = null
let directionArrows: THREE.Group | null = null

// Initialize device detection
deviceDetection = DeviceDetection.getInstance()
// 检查URL参数是否开启调试移动端模式，或检查是否为小屏幕
const urlParams = new URLSearchParams(window.location.search)
const isSmallViewport = window.innerWidth <= 768 && window.innerHeight <= 600
isMobile.value = deviceDetection.isMobile() || isSmallViewport

// Game configuration - adjusted for mobile performance
const gameConfig: GameConfig = {
  boardWidth: 10,
  boardHeight: 20,
  boardDepth: isMobile.value ? 4 : 6, // Even smaller for mobile
  dropSpeed: isMobile.value ? 1200 : 1000, // Slower for mobile
  levelUpLines: isMobile.value ? 3 : 5 // Easier progression on mobile
}

// Keyboard state
const keys = new Set<string>()
let lastKeyTime = 0
const keyRepeatDelay = 150

onMounted(() => {
  console.log('Component mounted, containerRef:', !!containerRef.value)
  
  // Ensure DOM is ready before initialization
  nextTick(() => {
    console.log('NextTick - containerRef:', !!containerRef.value)
    initializeGame()
    setupEventListeners()
  })
})

onUnmounted(() => {
  cleanup()
})

const initializeGame = () => {
  if (!containerRef.value) {
    console.error('Container ref not available')
    return
  }

  console.log('Container dimensions:', {
    width: containerRef.value.clientWidth,
    height: containerRef.value.clientHeight
  })

  try {
    // Check device capabilities
    if (!deviceDetection!.supportsWebGL()) {
      showMobileWarning.value = true
      console.error('WebGL not supported')
      return
    }

    // Test Three.js availability
    console.log('Three.js version:', THREE.REVISION)
    
    console.log('Initializing 3D scene...')
    // Initialize 3D scene with mobile optimizations
    scene3d = new Scene3D(containerRef.value)
    console.log('Scene3D created:', !!scene3d)
    
    console.log('Initializing block renderer...')
    blockRenderer = new BlockRenderer()
    console.log('BlockRenderer created:', !!blockRenderer)
    
    console.log('Initializing particle system...')
    const performanceSettings = deviceDetection!.getPerformanceSettings()
    particleSystem = new ParticleSystem(scene3d.getScene(), {
      maxParticles: performanceSettings.particleCount
    })
    console.log('ParticleSystem created:', !!particleSystem)
    
    console.log('Initializing game engine...')
    // Initialize game engine
    gameEngine = new GameEngine(gameConfig)
    console.log('GameEngine created:', !!gameEngine)
    
    // Setup touch controls for mobile
    if (isMobile.value) {
      setupTouchControls()
    }
    
    // Setup game event listeners
    setupGameEvents()
    
    // Create board visuals
    createBoardVisuals()
    
    console.log('Initialization complete')
    
    // Update initial game state
    updateGameState()
  } catch (error) {
    console.error('Game initialization failed:', error)
    console.error('Error stack:', error.stack)
    showMobileWarning.value = true
  }
}

const setupGameEvents = () => {
  if (!gameEngine) return
  
  gameEngine.on('piece-placed', (piece) => {
    // Create placement particle effect
    if (particleSystem && piece) {
      const centerPos = new THREE.Vector3(
        piece.position.x,
        19 - piece.position.y, // Convert to 3D coordinates
        piece.position.z ?? 0
      )
      const material = TETROMINO_SHAPES[piece.type]
      if (material) {
        const color = new THREE.Color(material.color).getHex()
        particleSystem.createBlockPlaceEffect(centerPos, color)
      }
    }
    updateGameState()
  })
  
  gameEngine.on('lines-cleared', (lines) => {
    console.log(`Lines cleared: ${lines}`)
    
    // Create line clear particle effects
    if (particleSystem) {
      lines.forEach(y => {
        particleSystem!.createLineClearEffect(y, gameConfig.boardWidth, gameConfig.boardDepth)
      })
    }
    
    updateGameState()
  })
  
  gameEngine.on('score-changed', (score) => {
    gameState.score = score
  })
  
  gameEngine.on('level-changed', (level) => {
    gameState.level = level
  })
  
  gameEngine.on('game-over', () => {
    gameState.isGameOver = true
    gameStarted.value = false
    canStart.value = true
  })
  
  gameEngine.on('game-paused', (isPaused) => {
    gameState.isPaused = isPaused
  })
  
  gameEngine.on('combo', (combo) => {
    comboInfo.value = {
      count: combo.count,
      bonus: combo.bonus,
      showTime: Date.now()
    }
    
    // Auto-hide combo after 3 seconds
    setTimeout(() => {
      if (comboInfo.value && Date.now() - comboInfo.value.showTime >= 3000) {
        comboInfo.value = null
      }
    }, 3000)
  })

  // Add periodic update for rendering and animations
  let lastUpdateTime = 0
  let lastAnimationTime = 0
  const updateLoop = (currentTime: number) => {
    // Update game state less frequently
    if (currentTime - lastUpdateTime > 100) {
      if (gameEngine && gameStarted.value && !gameState.isGameOver && !gameState.isPaused) {
        updateGameState()
      }
      lastUpdateTime = currentTime
    }
    
    // Update animations more frequently for smooth visuals
    if (currentTime - lastAnimationTime > 16) { // ~60fps for animations
      updateAnimations(currentTime - lastAnimationTime)
      lastAnimationTime = currentTime
    }
    
    requestAnimationFrame(updateLoop)
  }
  requestAnimationFrame(updateLoop)
}

const setupTouchControls = () => {
  if (!containerRef.value) return
  
  touchControls = new TouchControls(containerRef.value)
  
  // Movement controls
  touchControls.on('move', ({ direction }) => {
    console.log('Touch move event received:', direction)
    console.log('Game state:', { 
      hasEngine: !!gameEngine, 
      isGameOver: gameState.isGameOver, 
      isPaused: gameState.isPaused,
      gameStarted: gameStarted.value
    })
    
    if (!gameEngine || gameState.isGameOver || gameState.isPaused) {
      console.log('Cannot move - game not ready')
      return
    }
    
    switch (direction) {
      case 'left':
        console.log('Moving left')
        gameEngine.moveLeft()
        break
      case 'right':
        console.log('Moving right')
        gameEngine.moveRight()
        break
      case 'forward':
        console.log('Moving forward')
        gameEngine.moveForward()
        break
      case 'backward':
        console.log('Moving backward')
        gameEngine.moveBackward()
        break
    }
    updateGameState()
  })
  
  // Rotation controls
  touchControls.on('rotate', ({ plane }) => {
    if (!gameEngine || gameState.isGameOver || gameState.isPaused) return
    
    switch (plane) {
      case 'xy':
        gameEngine.rotateXY()
        break
      case 'xz':
        gameEngine.rotateXZ()
        break
      case 'yz':
        gameEngine.rotateYZ()
        break
    }
    updateGameState()
  })
  
  // Drop controls
  touchControls.on('drop', ({ type }) => {
    if (!gameEngine || gameState.isGameOver || gameState.isPaused) return
    
    if (type === 'soft') {
      gameEngine.drop()
    } else {
      gameEngine.hardDrop()
    }
    
    // Add haptic feedback
    if (deviceDetection?.supportsVibration()) {
      deviceDetection.vibrate(type === 'hard' ? [50, 50, 50] : 25)
    }
    
    updateGameState()
  })
  
  // Pause control
  touchControls.on('pause', () => {
    handlePause()
  })
  
  // Camera controls
  touchControls.on('camera-rotate', ({ deltaX, deltaY }) => {
    if (!scene3d) return
    scene3d.setCameraAngle(scene3d.getCamera().rotation.y + deltaX)
  })
}

const setupEventListeners = () => {
  // Only setup keyboard events for desktop
  if (!isMobile.value) {
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUp)
  }
  
  // Handle orientation changes
  window.addEventListener('deviceorientationchange', handleOrientationChange)
}

const handleOrientationChange = (event: any) => {
  const { orientation } = event.detail
  
  // Recommend landscape mode for better experience
  if (isMobile.value && orientation === 'portrait') {
    // Could show a hint to rotate device
    console.log('Consider rotating to landscape for better experience')
  }
  
  // Adjust camera and UI for orientation
  setTimeout(() => {
    if (scene3d) {
      const rect = containerRef.value?.getBoundingClientRect()
      if (rect) {
        scene3d.getRenderer().setSize(rect.width, rect.height)
        scene3d.getCamera().aspect = rect.width / rect.height
        scene3d.getCamera().updateProjectionMatrix()
      }
    }
  }, 100)
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (!gameEngine || gameState.isGameOver || gameState.isPaused) return
  
  const key = event.key.toLowerCase()
  keys.add(key)
  
  const currentTime = Date.now()
  if (currentTime - lastKeyTime < keyRepeatDelay && !['p', ' ', 'arrowup'].includes(key)) return
  
  switch (key) {
    case 'a':
      gameEngine.moveLeft()
      break
    case 'd':
      gameEngine.moveRight()
      break
    case 'w':
      gameEngine.moveForward()
      break
    case 's':
      gameEngine.moveBackward()
      break
    case 'arrowdown':
      gameEngine.drop()
      break
    case 'arrowup':
      gameEngine.rotateXY() // XY plane rotation (traditional)
      break
    case 'q':
      gameEngine.rotateXZ() // XZ plane rotation
      break
    case 'e':
      gameEngine.rotateYZ() // YZ plane rotation
      break
    case ' ':
      event.preventDefault()
      gameEngine.hardDrop()
      break
    case 'p':
      handlePause()
      break
  }
  
  if (['a', 'd', 'w', 's', 'arrowdown', 'arrowup', 'q', 'e', ' '].includes(key)) {
    lastKeyTime = currentTime
    updateGameState()
  }
}

const handleKeyUp = (event: KeyboardEvent) => {
  keys.delete(event.key.toLowerCase())
}

const createBoardVisuals = () => {
  if (!scene3d || !blockRenderer) return
  
  // Create board outline
  boardOutline = blockRenderer.createBoardOutline(
    gameConfig.boardWidth,
    gameConfig.boardHeight,
    gameConfig.boardDepth
  )
  boardOutline.position.set(-0.5, -0.5, -0.5)
  scene3d.add(boardOutline)
  
  // Create grid lines
  gridLines = blockRenderer.createGridLines(
    gameConfig.boardWidth,
    gameConfig.boardHeight,
    gameConfig.boardDepth
  )
  gridLines.position.set(-0.5, -0.5, -0.5)
  scene3d.add(gridLines)
}

const updateGameState = () => {
  if (!gameEngine) return
  
  const state = gameEngine.getGameState()
  Object.assign(gameState, state)
  
  // Immediately update visuals when state changes
  updateCurrentPieceVisuals()
  updateGhostPiece()
  updateBoardVisuals()
}

const updateAnimations = (deltaTime: number) => {
  if (!blockRenderer) return
  
  // Animate current piece blocks
  currentPieceMeshes.forEach(mesh => {
    blockRenderer!.updateBlockAnimation(mesh, deltaTime)
  })
  
  // Animate placed blocks
  blockMeshes.forEach(mesh => {
    blockRenderer!.updateBlockAnimation(mesh, deltaTime)
  })
  
  // Animate direction arrows
  if (directionArrows) {
    blockRenderer!.updateArrowAnimation(directionArrows, deltaTime)
  }
  
  // Update ghost piece with subtle transparency animation
  ghostPieceMeshes.forEach(mesh => {
    const time = Date.now() * 0.001
    const opacity = 0.2 + Math.sin(time * 3) * 0.1
    if (mesh.material instanceof THREE.MeshPhysicalMaterial) {
      mesh.material.opacity = Math.max(0.1, opacity)
    }
  })
}

const updateBoardVisuals = () => {
  if (!scene3d || !blockRenderer) return
  
  // Clear existing block meshes
  blockMeshes.forEach(mesh => {
    scene3d!.remove(mesh)
  })
  blockMeshes.clear()
  
  // Add new block meshes based on current board state
  gameState.board.forEach((column, x) => {
    column.forEach((row, y) => {
      row.forEach((block, z) => {
        if (block) {
          const mesh = blockRenderer!.createBlockMesh(block)
          const id = blockRenderer!.getMeshId({ x, y, z })
          blockMeshes.set(id, mesh)
          scene3d!.add(mesh)
        }
      })
    })
  })
}

const updateCurrentPieceVisuals = () => {
  if (!scene3d || !blockRenderer || !gameState.currentPiece) {
    return
  }
  
  // Clear existing current piece meshes
  currentPieceMeshes.forEach(mesh => {
    scene3d!.remove(mesh)
  })
  currentPieceMeshes.length = 0
  
  // Clear existing direction arrows
  if (directionArrows) {
    scene3d!.remove(directionArrows)
    directionArrows = null
  }
  
  // Create new meshes for current piece
  gameState.currentPiece.blocks.forEach(blockOffset => {
    const worldPos: Position = {
      x: gameState.currentPiece!.position.x + blockOffset.x,
      y: gameState.currentPiece!.position.y + blockOffset.y,
      z: (gameState.currentPiece!.position.z ?? 0) + (blockOffset.z ?? 0)
    }
    
    const mesh = blockRenderer!.createBlockMesh({
      position: worldPos,
      color: gameState.currentPiece!.color,
      type: gameState.currentPiece!.type
    })
    
    currentPieceMeshes.push(mesh)
    scene3d!.add(mesh)
  })
  
  // Create direction arrows around the current piece
  if (gameState.currentPiece && gameStarted.value && !gameState.isPaused && !gameState.isGameOver) {
    const centerPosition = {
      x: gameState.currentPiece.position.x,
      y: gameState.currentPiece.position.y,
      z: gameState.currentPiece.position.z ?? 0
    }
    
    directionArrows = blockRenderer!.createDirectionArrows(centerPosition)
    scene3d!.add(directionArrows)
  }
}

const updateGhostPiece = () => {
  if (!scene3d || !blockRenderer || !gameState.currentPiece) return
  
  // Clear existing ghost piece meshes
  ghostPieceMeshes.forEach(mesh => {
    scene3d!.remove(mesh)
  })
  ghostPieceMeshes.length = 0
  
  // Calculate ghost piece position (where piece would land)
  const ghostPiece = { ...gameState.currentPiece }
  
  // Find the lowest valid position
  while (true) {
    const testPiece = {
      ...ghostPiece,
      position: { ...ghostPiece.position, y: ghostPiece.position.y + 1 }
    }
    
    // This would need the game engine's canPlaceTetromino logic
    // For now, just place it a few units below
    break
  }
  
  // Create ghost meshes (simplified)
  if (ghostPiece.position.y > gameState.currentPiece.position.y) {
    gameState.currentPiece.blocks.forEach(blockOffset => {
      const worldPos: Position = {
        x: ghostPiece.position.x + blockOffset.x,
        y: ghostPiece.position.y + blockOffset.y,
        z: (ghostPiece.position.z ?? 0) + (blockOffset.z ?? 0)
      }
      
      const mesh = blockRenderer!.createGhostBlockMesh(worldPos, ghostPiece.type)
      ghostPieceMeshes.push(mesh)
      scene3d!.add(mesh)
    })
  }
}

const getColorForType = (type: TetrominoType): string => {
  const shape = TETROMINO_SHAPES[type]
  return shape.color
}

const handleStart = () => {
  console.log('handleStart called, gameEngine:', !!gameEngine)
  if (!gameEngine) return
  
  console.log('Game state before start:', { 
    isGameOver: gameState.isGameOver, 
    isPaused: gameState.isPaused,
    gameStarted: gameStarted.value 
  })
  
  if (gameState.isGameOver) {
    gameEngine.reset()
    updateGameState()
  }
  
  gameEngine.start()
  gameStarted.value = true
  canStart.value = false
  
  console.log('Game started successfully')
  
  // Force immediate update after starting
  setTimeout(() => {
    updateGameState()
  }, 50)
}

const handlePause = () => {
  if (!gameEngine || !gameStarted.value) return
  gameEngine.pause()
}

const handleReset = () => {
  if (!gameEngine) return
  
  gameEngine.reset()
  gameStarted.value = false
  canStart.value = true
  updateGameState()
  updateBoardVisuals()
  
  // Clear visual elements
  currentPieceMeshes.forEach(mesh => scene3d!.remove(mesh))
  currentPieceMeshes.length = 0
  ghostPieceMeshes.forEach(mesh => scene3d!.remove(mesh))
  ghostPieceMeshes.length = 0
  
  // Clear direction arrows
  if (directionArrows) {
    scene3d!.remove(directionArrows)
    directionArrows = null
  }
}


const toggleAudio = () => {
  audioEnabled.value = !audioEnabled.value
  if (gameEngine) {
    const audioSystem = (gameEngine as any).audioSystem
    if (audioSystem) {
      audioSystem.setEnabled(audioEnabled.value)
    }
  }
}

const cleanup = () => {
  // Remove event listeners
  if (!isMobile.value) {
    document.removeEventListener('keydown', handleKeyDown)
    document.removeEventListener('keyup', handleKeyUp)
  }
  window.removeEventListener('deviceorientationchange', handleOrientationChange)
  
  // Clean up touch controls
  if (touchControls) {
    touchControls.destroy()
    touchControls = null
  }
  
  // Clear direction arrows
  if (directionArrows && scene3d) {
    scene3d.remove(directionArrows)
    directionArrows = null
  }
  
  if (particleSystem) {
    particleSystem.dispose()
    particleSystem = null
  }
  
  if (scene3d) {
    scene3d.destroy()
    scene3d = null
  }
  
  if (blockRenderer) {
    blockRenderer.dispose()
    blockRenderer = null
  }
  
  gameEngine = null
}
</script>

<style scoped>
.tetris-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1b3a 30%, #2c1810 70%, #0f0f23 100%);
  background-size: 400% 400%;
  animation: gradientShift 15s ease infinite;
}

@keyframes gradientShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 1; /* 确保canvas在较低层级 */
  pointer-events: auto; /* 保持canvas的交互性，但UI元素优先级更高 */
}

.ui-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1000; /* 提高z-index确保在canvas之上 */
}

.ui-overlay > * {
  pointer-events: auto;
}

.score-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  background: linear-gradient(135deg, rgba(15, 15, 35, 0.95) 0%, rgba(45, 45, 85, 0.9) 100%);
  backdrop-filter: blur(20px);
  border: 2px solid;
  border-image: linear-gradient(135deg, #00ddff, #dd00ff) 1;
  border-radius: 16px;
  padding: 24px;
  min-width: 200px;
  box-shadow: 0 8px 32px rgba(0, 221, 255, 0.2);
  transition: all 0.3s ease;
}

.score-panel:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 40px rgba(0, 221, 255, 0.3);
}

.score-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  color: white;
  font-size: 16px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  transition: all 0.3s ease;
}

.score-item:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: scale(1.02);
}

.score-item:last-child {
  margin-bottom: 0;
}

.label {
  opacity: 0.9;
  font-weight: 500;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.value {
  font-weight: bold;
  color: #00f5ff;
  text-shadow: 0 0 10px rgba(0, 245, 255, 0.5);
  font-size: 18px;
  animation: valueGlow 2s ease-in-out infinite alternate;
}

@keyframes valueGlow {
  from { text-shadow: 0 0 10px rgba(0, 245, 255, 0.5); }
  to { text-shadow: 0 0 20px rgba(0, 245, 255, 0.8), 0 0 30px rgba(0, 245, 255, 0.3); }
}

.next-piece {
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 18px;
  padding: 4px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  text-shadow: 0 0 8px currentColor;
}

.rotation-display {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rotation-axis {
  font-size: 12px;
  font-family: 'Courier New', monospace;
  color: #00f5ff;
  background: rgba(0, 245, 255, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid rgba(0, 245, 255, 0.3);
  text-align: center;
  text-shadow: 0 0 6px rgba(0, 245, 255, 0.4);
}

.controls-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.control-btn {
  padding: 14px 24px;
  background: linear-gradient(135deg, rgba(0, 245, 255, 0.2) 0%, rgba(0, 180, 255, 0.3) 100%);
  border: 2px solid rgba(0, 245, 255, 0.6);
  border-radius: 12px;
  color: white;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(15px);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  box-shadow: 0 4px 16px rgba(0, 245, 255, 0.2);
  position: relative;
  overflow: hidden;
}

.control-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: left 0.5s;
}

.control-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(0, 245, 255, 0.4) 0%, rgba(0, 180, 255, 0.5) 100%);
  border-color: rgba(0, 245, 255, 1);
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 245, 255, 0.4);
}

.control-btn:hover:not(:disabled)::before {
  left: 100%;
}

.control-btn:active:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 245, 255, 0.3);
}

.control-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.control-btn.primary {
  background: linear-gradient(135deg, rgba(160, 0, 255, 0.3) 0%, rgba(200, 0, 255, 0.4) 100%);
  border-color: rgba(160, 0, 255, 0.7);
  box-shadow: 0 4px 16px rgba(160, 0, 255, 0.2);
}

.control-btn.primary:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(160, 0, 255, 0.5) 0%, rgba(200, 0, 255, 0.6) 100%);
  border-color: rgba(160, 0, 255, 1);
  box-shadow: 0 8px 24px rgba(160, 0, 255, 0.4);
}

.controls-info {
  position: absolute;
  bottom: 20px;
  right: 20px;
  background: linear-gradient(135deg, rgba(15, 15, 35, 0.95) 0%, rgba(25, 25, 55, 0.9) 100%);
  backdrop-filter: blur(20px);
  border: 2px solid;
  border-image: linear-gradient(135deg, #ffaa00, #ff6b9d) 1;
  border-radius: 16px;
  padding: 24px;
  max-width: 320px;
  color: white;
  box-shadow: 0 8px 32px rgba(255, 170, 0, 0.15);
  transition: all 0.3s ease;
}

.controls-info:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 40px rgba(255, 170, 0, 0.25);
}

.controls-info h3 {
  margin: 0 0 16px 0;
  color: #ffaa00;
  font-size: 18px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  text-shadow: 0 0 10px rgba(255, 170, 0, 0.5);
}

.control-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-item {
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s ease;
}

.control-item:last-child {
  border-bottom: none;
}

.control-item:hover {
  padding-left: 8px;
  color: #ffaa00;
}

kbd {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%);
  border: 1px solid rgba(255, 170, 0, 0.3);
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 12px;
  font-family: 'Courier New', monospace;
  color: #00f5ff;
  font-weight: 600;
  text-shadow: 0 0 8px rgba(0, 245, 255, 0.5);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  min-width: 24px;
  text-align: center;
}

.game-over-modal {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(20px);
  animation: modalFadeIn 0.5s ease;
}

@keyframes modalFadeIn {
  from { 
    opacity: 0; 
    backdrop-filter: blur(0px);
  }
  to { 
    opacity: 1; 
    backdrop-filter: blur(20px);
  }
}

.modal-content {
  background: linear-gradient(135deg, rgba(30, 30, 46, 0.98) 0%, rgba(45, 25, 60, 0.95) 100%);
  border: 3px solid;
  border-image: linear-gradient(135deg, #ff6b6b, #da00ff, #00f5ff) 1;
  border-radius: 24px;
  padding: 48px;
  text-align: center;
  min-width: 380px;
  backdrop-filter: blur(30px);
  box-shadow: 0 20px 60px rgba(255, 107, 107, 0.3);
  animation: modalSlideIn 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes modalSlideIn {
  from {
    transform: translateY(-50px) scale(0.9);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

.modal-content h2 {
  color: #ff6b6b;
  margin: 0 0 30px 0;
  font-size: 32px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 2px;
  text-shadow: 0 0 20px rgba(255, 107, 107, 0.8);
  animation: titlePulse 2s ease-in-out infinite;
}

@keyframes titlePulse {
  0%, 100% { 
    text-shadow: 0 0 20px rgba(255, 107, 107, 0.8);
    transform: scale(1);
  }
  50% { 
    text-shadow: 0 0 30px rgba(255, 107, 107, 1), 0 0 40px rgba(255, 107, 107, 0.5);
    transform: scale(1.02);
  }
}

.final-score {
  margin: 24px 0;
}

.final-score p {
  color: white;
  margin: 12px 0;
  font-size: 18px;
  font-weight: 500;
  padding: 12px 20px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border-left: 4px solid #00f5ff;
}

.highlight {
  color: #00f5ff;
  font-weight: 700;
  font-size: 22px;
  text-shadow: 0 0 15px rgba(0, 245, 255, 0.6);
}

.large {
  padding: 18px 36px;
  font-size: 18px;
  margin-top: 32px;
  font-weight: 700;
}

.audio-toggle {
  background: none;
  border: 1px solid rgba(0, 245, 255, 0.3);
  border-radius: 6px;
  color: white;
  font-size: 16px;
  padding: 4px 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 40px;
}

.audio-toggle:hover {
  border-color: rgba(0, 245, 255, 0.6);
  background: rgba(0, 245, 255, 0.1);
}

.audio-toggle.active {
  background: rgba(0, 245, 255, 0.2);
  border-color: rgba(0, 245, 255, 0.8);
}

.debug-indicator {
  background: rgba(255, 165, 0, 0.2);
  border: 1px solid rgba(255, 165, 0, 0.6);
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 12px;
  color: #ffa500;
  font-weight: bold;
}

.combo-display {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 200;
  pointer-events: none;
  animation: comboAppear 0.5s ease, comboFadeOut 0.5s ease 2.5s forwards;
}

.combo-text {
  text-align: center;
  background: linear-gradient(135deg, rgba(255, 107, 107, 0.95) 0%, rgba(218, 0, 255, 0.95) 100%);
  backdrop-filter: blur(20px);
  border: 3px solid;
  border-image: linear-gradient(135deg, #ff6b6b, #da00ff) 1;
  border-radius: 20px;
  padding: 24px 32px;
  box-shadow: 0 20px 60px rgba(255, 107, 107, 0.4);
}

.combo-count {
  display: block;
  font-size: 36px;
  font-weight: 900;
  color: white;
  text-shadow: 0 0 20px rgba(255, 255, 255, 0.8);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.combo-bonus {
  display: block;
  font-size: 18px;
  font-weight: 600;
  color: #ffaa00;
  text-shadow: 0 0 10px rgba(255, 170, 0, 0.6);
}

@keyframes comboAppear {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.5);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes comboFadeOut {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.8);
  }
}

.mobile-warning {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
}

.warning-content {
  background: linear-gradient(135deg, rgba(255, 107, 107, 0.95) 0%, rgba(255, 170, 0, 0.95) 100%);
  border: 3px solid #ff6b6b;
  border-radius: 20px;
  padding: 30px;
  text-align: center;
  max-width: 90%;
  max-width: 400px;
  color: white;
}

.warning-content h2 {
  margin: 0 0 20px 0;
  color: white;
  font-size: 24px;
}

.warning-content p {
  margin: 10px 0;
  font-size: 16px;
  line-height: 1.5;
}

.warning-content ul {
  text-align: left;
  margin: 15px 0;
  padding-left: 20px;
}

.warning-content li {
  margin: 8px 0;
  font-size: 14px;
}

/* Mobile Controls Info Styles - Collapsible at Top Center */



.mobile-help-content {
  padding: 12px;
  animation: slideDown 0.3s ease;
  max-height: 400px;
  overflow-y: auto;
}

@keyframes slideDown {
  from {
    opacity: 0;
    max-height: 0;
    padding: 0 12px;
  }
  to {
    opacity: 1;
    max-height: 400px;
    padding: 12px;
  }
}

.help-section {
  margin-bottom: 12px;
}

.help-section:last-child {
  margin-bottom: 0;
}

.help-section h4 {
  margin: 0 0 8px 0;
  color: #00f5ff;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  text-shadow: 0 0 6px rgba(0, 245, 255, 0.5);
}

.touch-icon {
  background: linear-gradient(135deg, rgba(0, 245, 255, 0.3) 0%, rgba(0, 180, 255, 0.4) 100%);
  border: 1px solid rgba(0, 245, 255, 0.6);
  border-radius: 4px;
  padding: 2px 6px;
  margin-right: 4px;
  font-size: 14px;
  font-weight: bold;
  color: white;
  text-shadow: 0 0 6px rgba(0, 245, 255, 0.4);
  display: inline-block;
  min-width: 20px;
  text-align: center;
}

.touch-control-btn {
  background: linear-gradient(135deg, rgba(218, 0, 255, 0.3) 0%, rgba(160, 0, 255, 0.4) 100%);
  border: 1px solid rgba(218, 0, 255, 0.6);
  border-radius: 4px;
  padding: 2px 6px;
  margin-right: 4px;
  font-size: 10px;
  font-weight: bold;
  color: white;
  text-shadow: 0 0 6px rgba(218, 0, 255, 0.4);
  display: inline-block;
  min-width: 18px;
  text-align: center;
}

.gesture-text {
  background: linear-gradient(135deg, rgba(255, 170, 0, 0.2) 0%, rgba(255, 107, 107, 0.3) 100%);
  border: 1px solid rgba(255, 170, 0, 0.4);
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 600;
  color: #ffaa00;
  text-shadow: 0 0 6px rgba(255, 170, 0, 0.4);
  display: inline-block;
}

/* Mobile-specific adaptations */
@media (max-width: 768px) {
  .tetris-container {
    /* Ensure full viewport on mobile */
    width: 100vw;
    height: 100vh;
    position: fixed;
    top: 0;
    left: 0;
  }
  
  .ui-overlay {
    /* Adjust UI for mobile */
    padding: 0;
  }
  
  .score-panel {
    /* Move to top horizontal layout to avoid overlapping game area */
    position: fixed;
    top: 5px;
    left: 5px;
    right: 5px;
    width: auto;
    min-width: unset;
    padding: 8px 12px;
    font-size: 12px;
    z-index: 1001;
    
    /* Horizontal layout for mobile */
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: space-between;
    align-items: center;
    
    /* Smaller background for mobile */
    background: linear-gradient(135deg, rgba(15, 15, 35, 0.85) 0%, rgba(45, 45, 85, 0.8) 100%);
    backdrop-filter: blur(15px);
    border-radius: 8px;
    border: 1px solid;
    border-image: linear-gradient(135deg, #00ddff, #dd00ff) 1;
    
    /* Remove transform scale - use proper sizing instead */
    transform: none;
  }
  
  .score-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    margin: 0;
  }
  
  .score-item .label {
    font-size: 10px;
    min-width: unset;
    font-weight: normal;
  }
  
  .score-item .value {
    font-size: 11px;
    font-weight: bold;
  }
  
  /* Hide rotation info on mobile to save space */
  .score-item:has(.rotation-display) {
    display: none;
  }
  
  /* Simplify audio toggle */
  .audio-toggle {
    width: 24px;
    height: 24px;
    padding: 2px;
    font-size: 12px;
  }
  
  .controls-panel {
    /* Move controls to top-right, make them smaller */
    position: fixed;
    top: 50px; /* Below score panel */
    right: 5px;
    gap: 4px;
    z-index: 1001;
    
    display: flex;
    flex-direction: row;
    background: linear-gradient(135deg, rgba(15, 15, 35, 0.85) 0%, rgba(45, 45, 85, 0.8) 100%);
    backdrop-filter: blur(15px);
    border-radius: 8px;
    border: 1px solid;
    border-image: linear-gradient(135deg, #00ddff, #dd00ff) 1;
    padding: 6px;
  }
  
  .control-btn {
    font-size: 10px;
    padding: 6px 8px;
    min-width: unset;
    margin: 0;
  }
  
  .control-btn {
    padding: 10px 16px;
    font-size: 13px;
  }
  
  .controls-info {
    /* Hide keyboard controls info on mobile */
    display: none;
  }
  
  
  .mobile-help-content {
    max-height: 300px;
  }
  
  .combo-display {
    /* Adjust combo display for mobile */
    transform: translate(-50%, -60%);
  }
  
  .combo-text {
    padding: 16px 20px;
    transform: scale(0.8);
  }
  
  .game-over-modal .modal-content {
    min-width: 300px;
    max-width: 90%;
    padding: 30px 20px;
  }
}

@media (max-width: 480px) {
  .score-panel {
    transform: scale(0.8);
    padding: 12px;
  }
  
  .score-item {
    font-size: 14px;
    padding: 6px 8px;
    margin-bottom: 8px;
  }
  
  .value {
    font-size: 16px;
  }
  
  
  .mobile-help-toggle {
    font-size: 11px;
    padding: 6px 10px;
  }
  
  .help-section h4 {
    font-size: 11px;
  }
  
  .mobile-help-content {
    max-height: 250px;
    padding: 8px;
  }
  
  .touch-icon {
    font-size: 12px;
    padding: 1px 4px;
    min-width: 16px;
  }
  
  .touch-control-btn {
    font-size: 9px;
    padding: 1px 4px;
    min-width: 14px;
  }
  
  .gesture-text {
    font-size: 9px;
    padding: 1px 6px;
  }
  
  .combo-text {
    transform: scale(0.7);
  }
  
  .combo-count {
    font-size: 28px;
  }
}

/* Landscape orientation optimizations */
@media (max-height: 500px) and (orientation: landscape) {
  .score-panel {
    transform: scale(0.75);
  }
  
  .controls-panel .control-btn {
    padding: 8px 12px;
    font-size: 12px;
  }
}

/* Performance optimization for mobile */
@media (max-width: 768px) {
  .tetris-container {
    /* Reduce animations on mobile for better performance */
    animation: none;
  }
  
  /* Disable some visual effects on mobile */
  @supports (-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px)) {
    .score-panel,
    .modal-content,
    .combo-text {
      backdrop-filter: blur(10px) !important;
    }
  }
}
</style>