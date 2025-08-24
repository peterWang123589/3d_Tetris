import { Block, Position, GameConfig, Tetromino } from '@/types'

export class GameBoard {
  private board: (Block | null)[][][]
  private config: GameConfig

  constructor(config: GameConfig) {
    this.config = config
    this.board = this.createEmptyBoard()
  }

  private createEmptyBoard(): (Block | null)[][][] {
    const board: (Block | null)[][][] = []
    for (let x = 0; x < this.config.boardWidth; x++) {
      board[x] = []
      for (let y = 0; y < this.config.boardHeight; y++) {
        board[x][y] = []
        for (let z = 0; z < this.config.boardDepth; z++) {
          board[x][y][z] = null
        }
      }
    }
    return board
  }

  getBoard(): (Block | null)[][][] {
    return this.board
  }

  isPositionValid(position: Position): boolean {
    return (
      position.x >= 0 &&
      position.x < this.config.boardWidth &&
      position.y >= 0 &&
      position.y < this.config.boardHeight &&
      (position.z ?? 0) >= 0 &&
      (position.z ?? 0) < this.config.boardDepth
    )
  }

  isPositionEmpty(position: Position): boolean {
    if (!this.isPositionValid(position)) {
      return false
    }
    return this.board[position.x][position.y][position.z ?? 0] === null
  }

  canPlaceTetromino(tetromino: Tetromino): boolean {
    return tetromino.blocks.every(blockOffset => {
      const worldPos: Position = {
        x: tetromino.position.x + blockOffset.x,
        y: tetromino.position.y + blockOffset.y,
        z: (tetromino.position.z ?? 0) + (blockOffset.z ?? 0)
      }
      return this.isPositionValid(worldPos) && this.isPositionEmpty(worldPos)
    })
  }

  placeTetromino(tetromino: Tetromino): void {
    tetromino.blocks.forEach(blockOffset => {
      const worldPos: Position = {
        x: tetromino.position.x + blockOffset.x,
        y: tetromino.position.y + blockOffset.y,
        z: (tetromino.position.z ?? 0) + (blockOffset.z ?? 0)
      }
      
      if (this.isPositionValid(worldPos)) {
        this.board[worldPos.x][worldPos.y][worldPos.z ?? 0] = {
          position: worldPos,
          color: tetromino.color,
          type: tetromino.type
        }
      }
    })
  }

  removeBlock(position: Position): void {
    if (this.isPositionValid(position)) {
      this.board[position.x][position.y][position.z ?? 0] = null
    }
  }

  checkFullLines(): number[] {
    const fullLines: number[] = []
    
    for (let y = 0; y < this.config.boardHeight; y++) {
      // For 3D Tetris, we can use different clearing strategies:
      
      // Strategy 1: Check for full horizontal planes (traditional, but harder in 3D)
      let isPlaneFullXZ = true
      for (let x = 0; x < this.config.boardWidth; x++) {
        for (let z = 0; z < this.config.boardDepth; z++) {
          if (this.board[x][y][z] === null) {
            isPlaneFullXZ = false
            break
          }
        }
        if (!isPlaneFullXZ) break
      }
      
      // Strategy 2: Check for full rows in X direction (easier to achieve)
      let hasFullRow = false
      for (let z = 0; z < this.config.boardDepth; z++) {
        let isRowFull = true
        for (let x = 0; x < this.config.boardWidth; x++) {
          if (this.board[x][y][z] === null) {
            isRowFull = false
            break
          }
        }
        if (isRowFull) {
          hasFullRow = true
          break
        }
      }
      
      // Strategy 3: Check for full columns in Z direction (easier to achieve)
      let hasFullColumn = false
      for (let x = 0; x < this.config.boardWidth; x++) {
        let isColumnFull = true
        for (let z = 0; z < this.config.boardDepth; z++) {
          if (this.board[x][y][z] === null) {
            isColumnFull = false
            break
          }
        }
        if (isColumnFull) {
          hasFullColumn = true
          break
        }
      }
      
      // Clear line if any of the conditions are met
      if (isPlaneFullXZ || hasFullRow || hasFullColumn) {
        fullLines.push(y)
        console.log(`Line ${y} cleared: plane=${isPlaneFullXZ}, row=${hasFullRow}, column=${hasFullColumn}`)
      }
    }
    
    return fullLines
  }

  clearLines(lines: number[]): void {
    lines.sort((a, b) => b - a) // Sort descending to avoid index issues
    
    lines.forEach(lineY => {
      console.log(`Clearing line ${lineY}`)
      
      // For 3D Tetris, we need to determine what type of clearing to do
      // First, check what made this line eligible for clearing
      
      let isPlaneFullXZ = true
      for (let x = 0; x < this.config.boardWidth && isPlaneFullXZ; x++) {
        for (let z = 0; z < this.config.boardDepth && isPlaneFullXZ; z++) {
          if (this.board[x][lineY][z] === null) {
            isPlaneFullXZ = false
          }
        }
      }
      
      if (isPlaneFullXZ) {
        // Clear entire horizontal plane
        console.log(`Clearing entire plane at y=${lineY}`)
        for (let x = 0; x < this.config.boardWidth; x++) {
          for (let z = 0; z < this.config.boardDepth; z++) {
            this.board[x][lineY][z] = null
          }
        }
      } else {
        // Clear full rows and/or columns
        
        // Clear full rows (X direction)
        for (let z = 0; z < this.config.boardDepth; z++) {
          let isRowFull = true
          for (let x = 0; x < this.config.boardWidth; x++) {
            if (this.board[x][lineY][z] === null) {
              isRowFull = false
              break
            }
          }
          if (isRowFull) {
            console.log(`Clearing row at y=${lineY}, z=${z}`)
            for (let x = 0; x < this.config.boardWidth; x++) {
              this.board[x][lineY][z] = null
            }
          }
        }
        
        // Clear full columns (Z direction)
        for (let x = 0; x < this.config.boardWidth; x++) {
          let isColumnFull = true
          for (let z = 0; z < this.config.boardDepth; z++) {
            if (this.board[x][lineY][z] === null) {
              isColumnFull = false
              break
            }
          }
          if (isColumnFull) {
            console.log(`Clearing column at y=${lineY}, x=${x}`)
            for (let z = 0; z < this.config.boardDepth; z++) {
              this.board[x][lineY][z] = null
            }
          }
        }
      }
      
      // After clearing, apply gravity - make blocks fall down
      this.applyGravity()
    })
  }

  private applyGravity(): void {
    // Apply gravity from bottom to top
    for (let y = this.config.boardHeight - 2; y >= 0; y--) {
      for (let x = 0; x < this.config.boardWidth; x++) {
        for (let z = 0; z < this.config.boardDepth; z++) {
          if (this.board[x][y][z] !== null) {
            // Find the lowest empty position for this block
            let fallY = y
            while (fallY < this.config.boardHeight - 1 && this.board[x][fallY + 1][z] === null) {
              fallY++
            }
            
            // Move block if it can fall
            if (fallY > y) {
              this.board[x][fallY][z] = this.board[x][y][z]
              this.board[x][y][z] = null
              
              // Update position in block data
              if (this.board[x][fallY][z]) {
                this.board[x][fallY][z]!.position.y = fallY
              }
            }
          }
        }
      }
    }
  }

  isGameOver(): boolean {
    // Check if any block in the top row exists
    for (let x = 0; x < this.config.boardWidth; x++) {
      for (let z = 0; z < this.config.boardDepth; z++) {
        if (this.board[x][0][z] !== null) {
          return true
        }
      }
    }
    return false
  }

  clear(): void {
    this.board = this.createEmptyBoard()
  }

  getConfig(): GameConfig {
    return { ...this.config }
  }
}