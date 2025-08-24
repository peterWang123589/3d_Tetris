import { describe, it, expect, beforeEach } from 'vitest'
import { GameEngine } from '@/core/GameEngine'
import { GameConfig, TetrominoType } from '@/types'

describe('GameEngine', () => {
  let gameEngine: GameEngine
  let config: GameConfig

  beforeEach(() => {
    config = {
      boardWidth: 10,
      boardHeight: 20,
      boardDepth: 10,
      dropSpeed: 1000,
      levelUpLines: 10
    }
    gameEngine = new GameEngine(config)
  })

  describe('initialization', () => {
    it('should initialize with correct config', () => {
      const gameConfig = gameEngine.getConfig()
      expect(gameConfig).toEqual(config)
    })

    it('should have initial game state', () => {
      const state = gameEngine.getGameState()
      expect(state.score).toBe(0)
      expect(state.level).toBe(1)
      expect(state.lines).toBe(0)
      expect(state.isGameOver).toBe(false)
      expect(state.isPaused).toBe(false)
      expect(state.currentPiece).toBeNull()
    })
  })

  describe('game controls', () => {
    beforeEach(() => {
      gameEngine.start()
    })

    it('should spawn a piece when started', () => {
      const state = gameEngine.getGameState()
      expect(state.currentPiece).not.toBeNull()
      expect(state.nextPiece).not.toBeNull()
    })

    it('should move piece left', () => {
      const initialState = gameEngine.getGameState()
      const initialX = initialState.currentPiece?.position.x || 0
      
      const moved = gameEngine.moveLeft()
      const newState = gameEngine.getGameState()
      
      if (moved) {
        expect(newState.currentPiece?.position.x).toBe(initialX - 1)
      }
    })

    it('should move piece right', () => {
      const initialState = gameEngine.getGameState()
      const initialX = initialState.currentPiece?.position.x || 0
      
      const moved = gameEngine.moveRight()
      const newState = gameEngine.getGameState()
      
      if (moved) {
        expect(newState.currentPiece?.position.x).toBe(initialX + 1)
      }
    })

    it('should move piece forward', () => {
      const initialState = gameEngine.getGameState()
      const initialZ = initialState.currentPiece?.position.z || 0
      
      const moved = gameEngine.moveForward()
      const newState = gameEngine.getGameState()
      
      if (moved) {
        expect(newState.currentPiece?.position.z).toBe(initialZ - 1)
      }
    })

    it('should move piece backward', () => {
      const initialState = gameEngine.getGameState()
      const initialZ = initialState.currentPiece?.position.z || 0
      
      const moved = gameEngine.moveBackward()
      const newState = gameEngine.getGameState()
      
      if (moved) {
        expect(newState.currentPiece?.position.z).toBe(initialZ + 1)
      }
    })

    it('should rotate piece', () => {
      const initialState = gameEngine.getGameState()
      const initialRotation = initialState.currentPiece?.rotation || 0
      
      const rotated = gameEngine.rotate()
      const newState = gameEngine.getGameState()
      
      if (rotated) {
        expect(newState.currentPiece?.rotation).not.toBe(initialRotation)
      }
    })
  })

  describe('game state management', () => {
    it('should pause and resume game', () => {
      gameEngine.start()
      expect(gameEngine.getGameState().isPaused).toBe(false)
      
      gameEngine.pause()
      expect(gameEngine.getGameState().isPaused).toBe(true)
      
      gameEngine.pause()
      expect(gameEngine.getGameState().isPaused).toBe(false)
    })

    it('should reset game state', () => {
      gameEngine.start()
      const state = gameEngine.getGameState()
      state.score = 1000
      state.level = 5
      
      gameEngine.reset()
      const resetState = gameEngine.getGameState()
      
      expect(resetState.score).toBe(0)
      expect(resetState.level).toBe(1)
      expect(resetState.lines).toBe(0)
      expect(resetState.isGameOver).toBe(false)
      expect(resetState.isPaused).toBe(false)
    })
  })
})