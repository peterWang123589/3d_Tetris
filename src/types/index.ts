import { Vector3 } from 'three'

export interface Position {
  x: number
  y: number
  z?: number
}

export interface Block {
  position: Position
  color: string
  type: TetrominoType
}

export enum TetrominoType {
  I = 'I',
  O = 'O',
  T = 'T',
  S = 'S',
  Z = 'Z',
  J = 'J',
  L = 'L'
}

export interface TetrominoShape {
  type: TetrominoType
  color: string
  blocks: Position[]
  rotations: {
    xy: Position[][] // XY plane rotations (traditional)
    xz: Position[][] // XZ plane rotations  
    yz: Position[][] // YZ plane rotations
  }
}

export interface GameState {
  board: (Block | null)[][][]
  currentPiece: Tetromino | null
  nextPiece: Tetromino | null
  score: number
  level: number
  lines: number
  isGameOver: boolean
  isPaused: boolean
}

export interface Tetromino {
  type: TetrominoType
  position: Position
  rotations: {
    xy: number // Rotation index for XY plane
    xz: number // Rotation index for XZ plane
    yz: number // Rotation index for YZ plane
  }
  color: string
  blocks: Position[]
}

export interface GameConfig {
  boardWidth: number
  boardHeight: number
  boardDepth: number
  dropSpeed: number
  levelUpLines: number
}

export interface GameEvents {
  'piece-placed': Tetromino
  'lines-cleared': number[]
  'score-changed': number
  'level-changed': number
  'game-over': void
  'game-paused': boolean
  'combo': { count: number; bonus: number }
}

export interface Player {
  id: string
  name: string
  score: number
  level: number
  board: GameState['board']
  isActive: boolean
}

export interface MultiplayerState {
  players: Player[]
  gameMode: 'single' | 'multiplayer'
  roomId?: string
  isHost?: boolean
}

export interface NetworkMessage {
  type: 'move' | 'rotate' | 'drop' | 'hold' | 'game-state'
  playerId: string
  data: any
  timestamp: number
}