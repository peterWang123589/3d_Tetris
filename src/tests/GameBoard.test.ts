import { describe, it, expect, beforeEach } from 'vitest'
import { GameBoard } from '@/core/GameBoard'
import { GameConfig, TetrominoType, Tetromino } from '@/types'

describe('GameBoard', () => {
  let gameBoard: GameBoard
  let config: GameConfig

  beforeEach(() => {
    config = {
      boardWidth: 10,
      boardHeight: 20,
      boardDepth: 10,
      dropSpeed: 1000,
      levelUpLines: 10
    }
    gameBoard = new GameBoard(config)
  })

  describe('initialization', () => {
    it('should create empty board with correct dimensions', () => {
      const board = gameBoard.getBoard()
      expect(board).toHaveLength(config.boardWidth)
      expect(board[0]).toHaveLength(config.boardHeight)
      expect(board[0][0]).toHaveLength(config.boardDepth)
      
      // Check that all positions are empty
      for (let x = 0; x < config.boardWidth; x++) {
        for (let y = 0; y < config.boardHeight; y++) {
          for (let z = 0; z < config.boardDepth; z++) {
            expect(board[x][y][z]).toBeNull()
          }
        }
      }
    })

    it('should return correct config', () => {
      const boardConfig = gameBoard.getConfig()
      expect(boardConfig).toEqual(config)
    })
  })

  describe('position validation', () => {
    it('should validate positions correctly', () => {
      expect(gameBoard.isPositionValid({ x: 0, y: 0, z: 0 })).toBe(true)
      expect(gameBoard.isPositionValid({ x: 9, y: 19, z: 9 })).toBe(true)
      expect(gameBoard.isPositionValid({ x: -1, y: 0, z: 0 })).toBe(false)
      expect(gameBoard.isPositionValid({ x: 10, y: 0, z: 0 })).toBe(false)
      expect(gameBoard.isPositionValid({ x: 0, y: 20, z: 0 })).toBe(false)
      expect(gameBoard.isPositionValid({ x: 0, y: 0, z: 10 })).toBe(false)
    })

    it('should check if position is empty', () => {
      expect(gameBoard.isPositionEmpty({ x: 5, y: 10, z: 5 })).toBe(true)
      expect(gameBoard.isPositionEmpty({ x: -1, y: 0, z: 0 })).toBe(false)
    })
  })

  describe('tetromino placement', () => {
    const createTestTetromino = (): Tetromino => ({
      type: TetrominoType.O,
      position: { x: 5, y: 10, z: 5 },
      rotation: 0,
      color: '#ffff00',
      blocks: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 }
      ]
    })

    it('should check if tetromino can be placed', () => {
      const tetromino = createTestTetromino()
      expect(gameBoard.canPlaceTetromino(tetromino)).toBe(true)
    })

    it('should place tetromino on board', () => {
      const tetromino = createTestTetromino()
      gameBoard.placeTetromino(tetromino)
      
      const board = gameBoard.getBoard()
      tetromino.blocks.forEach(blockOffset => {
        const x = tetromino.position.x + blockOffset.x
        const y = tetromino.position.y + blockOffset.y
        const z = (tetromino.position.z ?? 0) + (blockOffset.z ?? 0)
        
        expect(board[x][y][z]).not.toBeNull()
        expect(board[x][y][z]?.type).toBe(tetromino.type)
        expect(board[x][y][z]?.color).toBe(tetromino.color)
      })
    })

    it('should not allow placement when position is occupied', () => {
      const tetromino1 = createTestTetromino()
      const tetromino2 = { ...createTestTetromino(), position: { x: 5, y: 10, z: 5 } }
      
      gameBoard.placeTetromino(tetromino1)
      expect(gameBoard.canPlaceTetromino(tetromino2)).toBe(false)
    })
  })

  describe('line clearing', () => {
    const fillLine = (y: number) => {
      for (let x = 0; x < config.boardWidth; x++) {
        for (let z = 0; z < config.boardDepth; z++) {
          gameBoard.removeBlock({ x, y, z }) // Clear first
          const tetromino: Tetromino = {
            type: TetrominoType.I,
            position: { x, y, z },
            rotation: 0,
            color: '#00f5ff',
            blocks: [{ x: 0, y: 0 }]
          }
          gameBoard.placeTetromino(tetromino)
        }
      }
    }

    it('should detect full lines', () => {
      fillLine(19) // Fill bottom line
      fillLine(18) // Fill second line
      
      const fullLines = gameBoard.checkFullLines()
      expect(fullLines).toContain(19)
      expect(fullLines).toContain(18)
    })

    it('should clear full lines', () => {
      fillLine(19)
      
      const fullLines = gameBoard.checkFullLines()
      gameBoard.clearLines(fullLines)
      
      const board = gameBoard.getBoard()
      for (let x = 0; x < config.boardWidth; x++) {
        for (let z = 0; z < config.boardDepth; z++) {
          expect(board[x][19][z]).toBeNull()
        }
      }
    })

    it('should not detect partial lines as full', () => {
      // Fill line partially
      for (let x = 0; x < config.boardWidth - 1; x++) {
        for (let z = 0; z < config.boardDepth; z++) {
          const tetromino: Tetromino = {
            type: TetrominoType.I,
            position: { x, y: 19, z },
            rotation: 0,
            color: '#00f5ff',
            blocks: [{ x: 0, y: 0 }]
          }
          gameBoard.placeTetromino(tetromino)
        }
      }
      
      const fullLines = gameBoard.checkFullLines()
      expect(fullLines).not.toContain(19)
    })
  })

  describe('game over detection', () => {
    it('should detect game over when top line has blocks', () => {
      const tetromino: Tetromino = {
        type: TetrominoType.O,
        position: { x: 5, y: 0, z: 5 },
        rotation: 0,
        color: '#ffff00',
        blocks: [{ x: 0, y: 0 }]
      }
      
      gameBoard.placeTetromino(tetromino)
      expect(gameBoard.isGameOver()).toBe(true)
    })

    it('should not detect game over when top line is empty', () => {
      expect(gameBoard.isGameOver()).toBe(false)
    })
  })

  describe('board clearing', () => {
    it('should clear entire board', () => {
      const tetromino: Tetromino = {
        type: TetrominoType.O,
        position: { x: 5, y: 10, z: 5 },
        rotation: 0,
        color: '#ffff00',
        blocks: [{ x: 0, y: 0 }]
      }
      
      gameBoard.placeTetromino(tetromino)
      gameBoard.clear()
      
      const board = gameBoard.getBoard()
      for (let x = 0; x < config.boardWidth; x++) {
        for (let y = 0; y < config.boardHeight; y++) {
          for (let z = 0; z < config.boardDepth; z++) {
            expect(board[x][y][z]).toBeNull()
          }
        }
      }
    })
  })
})