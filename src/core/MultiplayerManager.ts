import { EventEmitter } from './EventEmitter'
import { GameEngine } from './GameEngine'
import { 
  MultiplayerState, 
  Player, 
  NetworkMessage, 
  GameConfig,
  GameState 
} from '@/types'

interface MultiplayerEvents {
  'player-joined': Player
  'player-left': string
  'game-state-sync': { playerId: string; gameState: GameState }
  'player-action': NetworkMessage
  'connection-status': boolean
}

export class MultiplayerManager extends EventEmitter<MultiplayerEvents> {
  private state: MultiplayerState
  private gameEngine: GameEngine
  private websocket: WebSocket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5

  constructor(gameEngine: GameEngine) {
    super()
    this.gameEngine = gameEngine
    this.state = {
      players: [],
      gameMode: 'single'
    }
  }

  async createRoom(playerName: string): Promise<string> {
    // This would integrate with a real backend in production
    const roomId = this.generateRoomId()
    
    this.state = {
      ...this.state,
      gameMode: 'multiplayer',
      roomId,
      isHost: true,
      players: [{
        id: this.generatePlayerId(),
        name: playerName,
        score: 0,
        level: 1,
        board: this.gameEngine.getGameState().board,
        isActive: true
      }]
    }

    // In production, this would connect to a WebSocket server
    await this.connectToServer(roomId)
    
    return roomId
  }

  async joinRoom(roomId: string, playerName: string): Promise<void> {
    this.state = {
      ...this.state,
      gameMode: 'multiplayer',
      roomId,
      isHost: false
    }

    await this.connectToServer(roomId)
    
    const joinMessage: NetworkMessage = {
      type: 'game-state',
      playerId: this.generatePlayerId(),
      data: {
        action: 'join',
        playerName,
        roomId
      },
      timestamp: Date.now()
    }

    this.sendMessage(joinMessage)
  }

  private async connectToServer(roomId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // In production, replace with actual WebSocket server URL
        const wsUrl = `ws://localhost:8080/room/${roomId}`
        this.websocket = new WebSocket(wsUrl)

        this.websocket.onopen = () => {
          console.log('Connected to multiplayer server')
          this.reconnectAttempts = 0
          this.emit('connection-status', true)
          resolve()
        }

        this.websocket.onmessage = (event) => {
          try {
            const message: NetworkMessage = JSON.parse(event.data)
            this.handleMessage(message)
          } catch (error) {
            console.error('Error parsing message:', error)
          }
        }

        this.websocket.onclose = () => {
          console.log('Disconnected from multiplayer server')
          this.emit('connection-status', false)
          this.attemptReconnect()
        }

        this.websocket.onerror = (error) => {
          console.error('WebSocket error:', error)
          reject(error)
        }

        // Timeout after 5 seconds
        setTimeout(() => {
          if (this.websocket?.readyState !== WebSocket.OPEN) {
            reject(new Error('Connection timeout'))
          }
        }, 5000)

      } catch (error) {
        reject(error)
      }
    })
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.state.roomId) {
      this.reconnectAttempts++
      console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`)
      
      setTimeout(() => {
        this.connectToServer(this.state.roomId!)
      }, 2000 * this.reconnectAttempts)
    }
  }

  private handleMessage(message: NetworkMessage): void {
    switch (message.type) {
      case 'game-state':
        this.handleGameStateMessage(message)
        break
      case 'move':
      case 'rotate':
      case 'drop':
        this.emit('player-action', message)
        break
    }
  }

  private handleGameStateMessage(message: NetworkMessage): void {
    const { action, data } = message.data

    switch (action) {
      case 'player-joined':
        this.addPlayer(data.player)
        break
      case 'player-left':
        this.removePlayer(data.playerId)
        break
      case 'sync':
        this.emit('game-state-sync', {
          playerId: message.playerId,
          gameState: data.gameState
        })
        break
    }
  }

  private addPlayer(player: Player): void {
    if (!this.state.players.find(p => p.id === player.id)) {
      this.state.players.push(player)
      this.emit('player-joined', player)
    }
  }

  private removePlayer(playerId: string): void {
    this.state.players = this.state.players.filter(p => p.id !== playerId)
    this.emit('player-left', playerId)
  }

  sendPlayerAction(action: 'move' | 'rotate' | 'drop' | 'hold', data: any): void {
    if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      console.warn('Cannot send action: not connected to server')
      return
    }

    const message: NetworkMessage = {
      type: action,
      playerId: this.getCurrentPlayerId(),
      data,
      timestamp: Date.now()
    }

    this.sendMessage(message)
  }

  syncGameState(): void {
    if (!this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      return
    }

    const message: NetworkMessage = {
      type: 'game-state',
      playerId: this.getCurrentPlayerId(),
      data: {
        action: 'sync',
        gameState: this.gameEngine.getGameState()
      },
      timestamp: Date.now()
    }

    this.sendMessage(message)
  }

  private sendMessage(message: NetworkMessage): void {
    if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
      this.websocket.send(JSON.stringify(message))
    }
  }

  leaveRoom(): void {
    if (this.websocket) {
      const leaveMessage: NetworkMessage = {
        type: 'game-state',
        playerId: this.getCurrentPlayerId(),
        data: {
          action: 'leave',
          roomId: this.state.roomId
        },
        timestamp: Date.now()
      }

      this.sendMessage(leaveMessage)
      this.websocket.close()
      this.websocket = null
    }

    this.state = {
      players: [],
      gameMode: 'single'
    }
  }

  private getCurrentPlayerId(): string {
    return this.state.players.find(p => p.isActive)?.id || this.generatePlayerId()
  }

  private generateRoomId(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
  }

  private generatePlayerId(): string {
    return `player_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  getState(): MultiplayerState {
    return { ...this.state }
  }

  isMultiplayer(): boolean {
    return this.state.gameMode === 'multiplayer'
  }

  isHost(): boolean {
    return this.state.isHost === true
  }

  getPlayers(): Player[] {
    return [...this.state.players]
  }
}