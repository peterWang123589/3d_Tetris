export class AudioSystem {
  private audioContext: AudioContext | null = null
  private masterVolume: number = 0.3
  private sounds: Map<string, AudioBuffer> = new Map()
  private isEnabled: boolean = true

  constructor() {
    this.initAudioContext()
    this.createSounds()
  }

  private initAudioContext(): void {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    } catch (error) {
      console.warn('Audio not supported:', error)
      this.isEnabled = false
    }
  }

  private createSounds(): void {
    if (!this.audioContext || !this.isEnabled) return

    // Create procedural sounds using Web Audio API
    this.createToneSound('move', 220, 0.1, 'sine')
    this.createToneSound('rotate', 330, 0.15, 'square') 
    this.createToneSound('place', 110, 0.2, 'sawtooth')
    this.createToneSound('clear', 440, 0.3, 'sine')
    this.createToneSound('combo', 550, 0.4, 'triangle')
    this.createToneSound('levelup', 880, 0.5, 'sine')
    this.createToneSound('gameover', 165, 1.0, 'sawtooth')
  }

  private createToneSound(name: string, frequency: number, duration: number, type: OscillatorType): void {
    if (!this.audioContext) return

    const sampleRate = this.audioContext.sampleRate
    const length = Math.floor(sampleRate * duration)
    const buffer = this.audioContext.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate
      let sample = 0

      switch (type) {
        case 'sine':
          sample = Math.sin(2 * Math.PI * frequency * t)
          break
        case 'square':
          sample = Math.sign(Math.sin(2 * Math.PI * frequency * t))
          break
        case 'sawtooth':
          sample = 2 * (t * frequency - Math.floor(t * frequency + 0.5))
          break
        case 'triangle':
          sample = 2 * Math.abs(2 * (t * frequency - Math.floor(t * frequency + 0.5))) - 1
          break
      }

      // Apply envelope (attack-decay-sustain-release)
      const attackTime = 0.01
      const decayTime = 0.1
      const sustainLevel = 0.3
      const releaseTime = 0.2

      let envelope = 1
      if (t < attackTime) {
        envelope = t / attackTime
      } else if (t < attackTime + decayTime) {
        envelope = 1 - (1 - sustainLevel) * (t - attackTime) / decayTime
      } else if (t < duration - releaseTime) {
        envelope = sustainLevel
      } else {
        envelope = sustainLevel * (duration - t) / releaseTime
      }

      data[i] = sample * envelope * 0.3
    }

    this.sounds.set(name, buffer)
  }

  playSound(soundName: string, volume: number = 1.0, pitch: number = 1.0): void {
    if (!this.audioContext || !this.isEnabled) return

    const buffer = this.sounds.get(soundName)
    if (!buffer) return

    try {
      const source = this.audioContext.createBufferSource()
      const gainNode = this.audioContext.createGain()

      source.buffer = buffer
      source.playbackRate.setValueAtTime(pitch, this.audioContext.currentTime)
      
      gainNode.gain.setValueAtTime(
        volume * this.masterVolume, 
        this.audioContext.currentTime
      )

      source.connect(gainNode)
      gainNode.connect(this.audioContext.destination)

      source.start(0)
    } catch (error) {
      console.warn('Failed to play sound:', error)
    }
  }

  // Convenient methods for specific game events
  playMove(): void {
    this.playSound('move', 0.5)
  }

  playRotate(): void {
    this.playSound('rotate', 0.6)
  }

  playPlace(): void {
    this.playSound('place', 0.7)
  }

  playClear(linesCleared: number): void {
    // Different sounds for different line counts
    switch (linesCleared) {
      case 1:
        this.playSound('clear', 0.8, 1.0)
        break
      case 2:
        this.playSound('clear', 0.9, 1.2)
        break
      case 3:
        this.playSound('combo', 1.0, 1.0)
        break
      default:
        this.playSound('combo', 1.0, 1.5)
        break
    }
  }

  playCombo(comboCount: number): void {
    const pitch = Math.min(2.0, 1.0 + comboCount * 0.2)
    this.playSound('combo', 1.0, pitch)
  }

  playLevelUp(): void {
    this.playSound('levelup', 1.0)
  }

  playGameOver(): void {
    this.playSound('gameover', 0.8, 0.8)
  }

  setVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume))
  }

  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled
  }

  resume(): void {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume()
    }
  }

  dispose(): void {
    if (this.audioContext) {
      this.audioContext.close()
      this.audioContext = null
    }
    this.sounds.clear()
  }
}