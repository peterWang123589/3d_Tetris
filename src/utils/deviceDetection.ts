export interface DeviceInfo {
  isMobile: boolean
  isTablet: boolean
  isDesktop: boolean
  isTouchDevice: boolean
  screenSize: 'small' | 'medium' | 'large'
  orientation: 'portrait' | 'landscape'
  pixelRatio: number
  supportedFeatures: {
    webGL: boolean
    audioContext: boolean
    deviceMotion: boolean
    vibration: boolean
  }
}

export class DeviceDetection {
  private static instance: DeviceDetection
  private deviceInfo: DeviceInfo

  constructor() {
    this.deviceInfo = this.detectDevice()
    this.setupOrientationListener()
  }

  static getInstance(): DeviceDetection {
    if (!DeviceDetection.instance) {
      DeviceDetection.instance = new DeviceDetection()
    }
    return DeviceDetection.instance
  }

  private detectDevice(): DeviceInfo {
    const userAgent = navigator.userAgent.toLowerCase()
    const screenWidth = window.screen.width
    const screenHeight = window.screen.height
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    // Device type detection
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent) ||
                     (screenWidth <= 768 && 'ontouchstart' in window)
    
    const isTablet = /ipad/i.test(userAgent) || 
                     (isMobile && Math.min(screenWidth, screenHeight) >= 600)
    
    const isDesktop = !isMobile && !isTablet
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0

    // Screen size classification
    let screenSize: 'small' | 'medium' | 'large'
    if (Math.min(viewportWidth, viewportHeight) < 480) {
      screenSize = 'small'
    } else if (Math.min(viewportWidth, viewportHeight) < 768) {
      screenSize = 'medium' 
    } else {
      screenSize = 'large'
    }

    // Orientation
    const orientation = viewportWidth > viewportHeight ? 'landscape' : 'portrait'

    // Pixel ratio
    const pixelRatio = window.devicePixelRatio || 1

    // Feature detection
    const supportedFeatures = {
      webGL: this.detectWebGL(),
      audioContext: this.detectAudioContext(),
      deviceMotion: 'DeviceMotionEvent' in window,
      vibration: 'vibrate' in navigator
    }

    return {
      isMobile,
      isTablet,
      isDesktop,
      isTouchDevice,
      screenSize,
      orientation,
      pixelRatio,
      supportedFeatures
    }
  }

  private detectWebGL(): boolean {
    try {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      return !!context
    } catch (e) {
      return false
    }
  }

  private detectAudioContext(): boolean {
    return !!(window.AudioContext || (window as any).webkitAudioContext)
  }

  private setupOrientationListener(): void {
    const updateOrientation = () => {
      const newOrientation = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
      if (newOrientation !== this.deviceInfo.orientation) {
        this.deviceInfo.orientation = newOrientation
        this.dispatchOrientationChange(newOrientation)
      }
    }

    window.addEventListener('resize', updateOrientation)
    window.addEventListener('orientationchange', updateOrientation)
  }

  private dispatchOrientationChange(orientation: 'portrait' | 'landscape'): void {
    const event = new CustomEvent('deviceorientationchange', {
      detail: { orientation, deviceInfo: this.deviceInfo }
    })
    window.dispatchEvent(event)
  }

  getDeviceInfo(): DeviceInfo {
    return { ...this.deviceInfo }
  }

  isMobile(): boolean {
    return this.deviceInfo.isMobile
  }

  isTablet(): boolean {
    return this.deviceInfo.isTablet
  }

  isDesktop(): boolean {
    return this.deviceInfo.isDesktop
  }

  isTouchDevice(): boolean {
    return this.deviceInfo.isTouchDevice
  }

  getScreenSize(): 'small' | 'medium' | 'large' {
    return this.deviceInfo.screenSize
  }

  getOrientation(): 'portrait' | 'landscape' {
    return this.deviceInfo.orientation
  }

  getPixelRatio(): number {
    return this.deviceInfo.pixelRatio
  }

  supportsWebGL(): boolean {
    return this.deviceInfo.supportedFeatures.webGL
  }

  supportsAudio(): boolean {
    return this.deviceInfo.supportedFeatures.audioContext
  }

  supportsVibration(): boolean {
    return this.deviceInfo.supportedFeatures.vibration
  }

  // Performance recommendations based on device
  getPerformanceSettings(): {
    shadowMapSize: number
    pixelRatio: number
    antialias: boolean
    particleCount: number
    updateFrequency: number
  } {
    const { screenSize, isMobile, pixelRatio } = this.deviceInfo

    if (isMobile) {
      return {
        shadowMapSize: screenSize === 'small' ? 512 : 1024,
        pixelRatio: Math.min(pixelRatio, 2),
        antialias: screenSize !== 'small',
        particleCount: screenSize === 'small' ? 20 : 40,
        updateFrequency: 30 // 30fps for mobile
      }
    } else {
      return {
        shadowMapSize: 2048,
        pixelRatio: Math.min(pixelRatio, 2),
        antialias: true,
        particleCount: 100,
        updateFrequency: 60 // 60fps for desktop
      }
    }
  }

  // Vibration helper
  vibrate(pattern: number | number[]): void {
    if (this.supportsVibration()) {
      navigator.vibrate(pattern)
    }
  }
}