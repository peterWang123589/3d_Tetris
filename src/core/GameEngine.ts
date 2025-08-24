import { EventEmitter } from './EventEmitter'
import { GameBoard } from './GameBoard'
import { TETROMINO_SHAPES } from './TetrominoShapes3D'
import { AudioSystem } from './AudioSystem'
import { 
  GameState, 
  GameConfig, 
  GameEvents, 
  Tetromino, 
  TetrominoType, 
  Position 
} from '@/types'

export class GameEngine extends EventEmitter<GameEvents> {
  private gameState: GameState
  private gameBoard: GameBoard
  private config: GameConfig
  private gameLoop: number | null = null
  private lastDropTime: number = 0
  private nextPieceQueue: TetrominoType[] = []
  private audioSystem: AudioSystem
  private comboCount: number = 0
  private lastClearTime: number = 0
  private comboTimeWindow: number = 3000 // 3 seconds for combo

  constructor(config: GameConfig) {
    super()
    this.config = config
    this.gameBoard = new GameBoard(config)
    this.gameState = this.createInitialState()
    this.audioSystem = new AudioSystem()
    this.generateNextPieces()
  }

  private createInitialState(): GameState {
    return {
      board: this.gameBoard.getBoard(),
      currentPiece: null,
      nextPiece: null,
      score: 0,
      level: 1,
      lines: 0,
      isGameOver: false,
      isPaused: false
    }
  }

  private generateNextPieces(): void {
    const pieces = Object.values(TetrominoType)
    while (this.nextPieceQueue.length < 3) {
      const randomIndex = Math.floor(Math.random() * pieces.length)
      this.nextPieceQueue.push(pieces[randomIndex])
    }
  }

  private createTetromino(type: TetrominoType): Tetromino {
    const shape = TETROMINO_SHAPES[type]
    const initialRotations = { xy: 0, xz: 0, yz: 0 }
    
    // Calculate initial combined blocks
    const initialBlocks = this.calculateCombinedRotation(shape, initialRotations)
    
    // Find the minimum Y offset to ensure the piece starts fully on the board
    const minY = Math.min(...initialBlocks.map(block => block.y))
    const startY = Math.max(0, -minY) // Start at least at y=0, or higher if needed
    
    return {
      type,
      position: { 
        x: Math.floor(this.config.boardWidth / 2) - 1, // Adjust to better center
        y: startY, 
        z: Math.floor(this.config.boardDepth / 2) // Center in smaller depth
      },
      rotations: initialRotations,
      color: shape.color,
      blocks: initialBlocks
    }
  }

  private getNextPiece(): Tetromino {
    this.generateNextPieces()
    const nextType = this.nextPieceQueue.shift()!
    return this.createTetromino(nextType)
  }

  start(): void {
    if (this.gameState.isGameOver) {
      this.reset()
    }
    
    // Resume audio context if needed
    this.audioSystem.resume()
    
    this.gameState.isPaused = false
    this.spawnNextPiece()
    this.startGameLoop()
  }

  pause(): void {
    this.gameState.isPaused = !this.gameState.isPaused
    this.emit('game-paused', this.gameState.isPaused)
    
    if (!this.gameState.isPaused) {
      this.startGameLoop()
    } else {
      this.stopGameLoop()
    }
  }

  reset(): void {
    this.stopGameLoop()
    this.gameBoard.clear()
    this.gameState = this.createInitialState()
    this.nextPieceQueue = []
    this.comboCount = 0
    this.lastClearTime = 0
    this.generateNextPieces()
  }

  private startGameLoop(): void {
    if (this.gameLoop !== null) return
    
    const loop = (currentTime: number) => {
      if (this.gameState.isPaused || this.gameState.isGameOver) {
        this.gameLoop = null
        return
      }

      if (currentTime - this.lastDropTime > this.getDropInterval()) {
        this.dropCurrentPiece()
        this.lastDropTime = currentTime
      }

      this.gameLoop = requestAnimationFrame(loop)
    }

    this.gameLoop = requestAnimationFrame(loop)
  }

  private stopGameLoop(): void {
    if (this.gameLoop !== null) {
      cancelAnimationFrame(this.gameLoop)
      this.gameLoop = null
    }
  }

  private getDropInterval(): number {
    return Math.max(100, this.config.dropSpeed - (this.gameState.level - 1) * 50)
  }

  private spawnNextPiece(): void {
    if (!this.gameState.nextPiece) {
      this.gameState.nextPiece = this.getNextPiece()
    }

    this.gameState.currentPiece = this.gameState.nextPiece
    this.gameState.nextPiece = this.getNextPiece()
    
    if (!this.gameBoard.canPlaceTetromino(this.gameState.currentPiece)) {
      this.gameOver()
    }
  }

  private dropCurrentPiece(): void {
    if (!this.gameState.currentPiece) return

    const newPosition: Position = {
      ...this.gameState.currentPiece.position,
      y: this.gameState.currentPiece.position.y + 1
    }

    const testPiece: Tetromino = {
      ...this.gameState.currentPiece,
      position: newPosition
    }

    if (this.gameBoard.canPlaceTetromino(testPiece)) {
      this.gameState.currentPiece = testPiece
    } else {
      this.placePiece()
    }
  }

  private placePiece(): void {
    if (!this.gameState.currentPiece) return

    this.gameBoard.placeTetromino(this.gameState.currentPiece)
    this.audioSystem.playPlace()
    this.emit('piece-placed', this.gameState.currentPiece)

    const fullLines = this.gameBoard.checkFullLines()
    if (fullLines.length > 0) {
      this.clearLines(fullLines)
    } else {
      // Reset combo if no lines cleared
      this.comboCount = 0
    }

    this.spawnNextPiece()

    if (this.gameBoard.isGameOver()) {
      this.gameOver()
    }
  }

  private clearLines(lines: number[]): void {
    this.gameBoard.clearLines(lines)
    const linesCleared = lines.length
    const currentTime = Date.now()
    
    // Check for combo
    if (currentTime - this.lastClearTime < this.comboTimeWindow) {
      this.comboCount++
    } else {
      this.comboCount = 1
    }
    this.lastClearTime = currentTime
    
    // Play audio
    this.audioSystem.playClear(linesCleared)
    if (this.comboCount > 1) {
      this.audioSystem.playCombo(this.comboCount)
    }
    
    this.gameState.lines += linesCleared
    const baseScore = this.calculateScore(linesCleared)
    const comboBonus = this.comboCount > 1 ? baseScore * (this.comboCount - 1) * 0.5 : 0
    this.gameState.score += Math.floor(baseScore + comboBonus)
    
    const newLevel = Math.floor(this.gameState.lines / this.config.levelUpLines) + 1
    if (newLevel > this.gameState.level) {
      this.gameState.level = newLevel
      this.audioSystem.playLevelUp()
      this.emit('level-changed', this.gameState.level)
    }

    this.emit('lines-cleared', lines)
    this.emit('score-changed', this.gameState.score)
    
    // Emit combo event
    if (this.comboCount > 1) {
      this.emit('combo', { count: this.comboCount, bonus: Math.floor(comboBonus) })
    }
  }

  private calculateScore(lines: number): number {
    const basePoints = [0, 40, 100, 300, 1200]
    return basePoints[Math.min(lines, 4)] * this.gameState.level
  }

  private gameOver(): void {
    this.gameState.isGameOver = true
    this.stopGameLoop()
    this.audioSystem.playGameOver()
    this.emit('game-over')
  }

  // Public control methods
  moveLeft(): boolean {
    const moved = this.movePiece({ x: -1, y: 0, z: 0 })
    if (moved) this.audioSystem.playMove()
    return moved
  }

  moveRight(): boolean {
    const moved = this.movePiece({ x: 1, y: 0, z: 0 })
    if (moved) this.audioSystem.playMove()
    return moved
  }

  moveForward(): boolean {
    const moved = this.movePiece({ x: 0, y: 0, z: -1 })
    if (moved) this.audioSystem.playMove()
    return moved
  }

  moveBackward(): boolean {
    const moved = this.movePiece({ x: 0, y: 0, z: 1 })
    if (moved) this.audioSystem.playMove()
    return moved
  }

  drop(): void {
    this.dropCurrentPiece()
  }

  hardDrop(): void {
    if (!this.gameState.currentPiece) return

    while (this.gameBoard.canPlaceTetromino(this.gameState.currentPiece)) {
      this.gameState.currentPiece.position.y++
    }
    this.gameState.currentPiece.position.y--
    this.placePiece()
  }

  // 3D Rotation methods
  rotateXY(): boolean {
    return this.rotatePlane('xy')
  }

  rotateXZ(): boolean {
    return this.rotatePlane('xz')
  }

  rotateYZ(): boolean {
    return this.rotatePlane('yz')
  }

  private rotatePlane(plane: 'xy' | 'xz' | 'yz'): boolean {
    if (!this.gameState.currentPiece) return false

    const shape = TETROMINO_SHAPES[this.gameState.currentPiece.type]
    const currentRotation = this.gameState.currentPiece.rotations[plane]
    
    // For XY plane, use the defined rotations length
    // For XZ and YZ planes, allow unlimited rotation (mod 4)
    const nextRotation = plane === 'xy' 
      ? (currentRotation + 1) % shape.rotations.xy.length
      : (currentRotation + 1) % 4
    
    const newRotations = {
      ...this.gameState.currentPiece.rotations,
      [plane]: nextRotation
    }

    // Calculate the combined blocks from all three rotation states
    const combinedBlocks = this.calculateCombinedRotation(shape, newRotations)

    const testPiece: Tetromino = {
      ...this.gameState.currentPiece,
      rotations: newRotations,
      blocks: combinedBlocks
    }

    if (this.gameBoard.canPlaceTetromino(testPiece)) {
      this.gameState.currentPiece = testPiece
      this.audioSystem.playRotate()
      console.log(`Rotated ${plane} plane: ${currentRotation} -> ${nextRotation}`)
      console.log('Combined blocks:', combinedBlocks)
      return true
    }
    console.log(`Rotation blocked for ${plane} plane`)
    return false
  }

  private calculateCombinedRotation(shape: any, rotations: { xy: number; xz: number; yz: number }): Position[] {
    // Start with the base blocks from XY plane rotation
    let blocks = [...shape.rotations.xy[rotations.xy % shape.rotations.xy.length]]
    
    // Apply XZ rotation transformation (around Y axis)
    const xzRotations = rotations.xz % 4 // Normalize to 0-3
    for (let i = 0; i < xzRotations; i++) {
      blocks = this.applyXZRotation(blocks)
    }
    
    // Apply YZ rotation transformation (around X axis)
    const yzRotations = rotations.yz % 4 // Normalize to 0-3
    for (let i = 0; i < yzRotations; i++) {
      blocks = this.applyYZRotation(blocks)
    }
    
    return blocks
  }

  private applyXZRotation(blocks: Position[]): Position[] {
    // Apply single 90-degree XZ plane rotation (rotate around Y axis)
    return blocks.map(block => ({
      x: -(block.z ?? 0), // -z becomes x
      y: block.y,         // y stays the same
      z: block.x          // x becomes z
    }))
  }

  private applyYZRotation(blocks: Position[]): Position[] {
    // Apply single 90-degree YZ plane rotation (rotate around X axis)
    return blocks.map(block => ({
      x: block.x,         // x stays the same
      y: -(block.z ?? 0), // -z becomes y  
      z: block.y          // y becomes z
    }))
  }

  // Legacy method for backward compatibility - rotates XY plane
  rotate(): boolean {
    return this.rotateXY()
  }

  private movePiece(offset: Position): boolean {
    if (!this.gameState.currentPiece) return false

    const testPiece: Tetromino = {
      ...this.gameState.currentPiece,
      position: {
        x: this.gameState.currentPiece.position.x + offset.x,
        y: this.gameState.currentPiece.position.y + offset.y,
        z: (this.gameState.currentPiece.position.z ?? 0) + (offset.z ?? 0)
      }
    }

    if (this.gameBoard.canPlaceTetromino(testPiece)) {
      this.gameState.currentPiece = testPiece
      return true
    }
    return false
  }

  getGameState(): GameState {
    return { ...this.gameState }
  }

  getConfig(): GameConfig {
    return { ...this.config }
  }
}