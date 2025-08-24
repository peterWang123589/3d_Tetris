import * as THREE from 'three'
import { EventEmitter } from './EventEmitter'
import { DeviceDetection } from '@/utils/deviceDetection'

interface Scene3DEvents {
  'render': void
  'resize': { width: number; height: number }
}

export class Scene3D extends EventEmitter<Scene3DEvents> {
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  private container: HTMLElement
  private isInitialized: boolean = false
  private animationId: number | null = null

  // Lighting
  private ambientLight: THREE.AmbientLight
  private directionalLight: THREE.DirectionalLight
  private pointLights: THREE.PointLight[] = []

  // Controls
  private cameraControls = {
    distance: 30,
    angle: Math.PI / 4,
    height: 25,
    targetY: 10
  }
  
  // Mouse controls
  private mouse = {
    isDragging: false,
    lastX: 0,
    lastY: 0,
    sensitivity: 0.01
  }
  
  // Keyboard controls
  private keys = new Set<string>()

  constructor(container: HTMLElement) {
    super()
    console.log('Scene3D constructor - container:', container)
    
    if (!container) {
      throw new Error('Container element is required for Scene3D')
    }
    
    this.container = container
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera()
    this.renderer = new THREE.WebGLRenderer()
    this.ambientLight = new THREE.AmbientLight()
    this.directionalLight = new THREE.DirectionalLight()
    
    console.log('Scene3D - calling init()')
    this.init()
  }

  private init(): void {
    try {
      console.log('Scene3D - setupRenderer')
      this.setupRenderer()
      console.log('Scene3D - setupCamera')
      this.setupCamera()
      console.log('Scene3D - setupLighting')
      this.setupLighting()
      console.log('Scene3D - setupEventListeners')
      this.setupEventListeners()
      console.log('Scene3D - updateCameraPosition')
      this.updateCameraPosition()
      
      console.log('Scene3D - appending canvas to container')
      this.container.appendChild(this.renderer.domElement)
      
      // Set initial cursor style
      this.renderer.domElement.style.cursor = 'grab'
      
      this.isInitialized = true
      console.log('Scene3D - starting render loop')
      this.startRenderLoop()
      console.log('Scene3D initialization complete')
    } catch (error) {
      console.error('Scene3D initialization failed:', error)
      throw error
    }
  }

  private setupRenderer(): void {
    const rect = this.container.getBoundingClientRect()
    const deviceDetection = DeviceDetection.getInstance()
    const performanceSettings = deviceDetection.getPerformanceSettings()
    
    this.renderer = new THREE.WebGLRenderer({
      antialias: performanceSettings.antialias,
      alpha: true,
      powerPreference: deviceDetection.isMobile() ? 'default' : 'high-performance',
      preserveDrawingBuffer: true // Enable for screenshots
    })
    
    this.renderer.setSize(rect.width, rect.height)
    this.renderer.setPixelRatio(Math.min(performanceSettings.pixelRatio, 2))
    this.renderer.setClearColor(0x0f0f23, 1.0)
    
    // Enable shadows with mobile optimization
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = deviceDetection.isMobile() ? 
      THREE.BasicShadowMap : THREE.PCFSoftShadowMap
    
    // Enable better rendering for jewelry-like materials
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = deviceDetection.isMobile() ? 1.0 : 1.2
    this.renderer.outputEncoding = THREE.sRGBEncoding
  }

  private setupCamera(): void {
    const rect = this.container.getBoundingClientRect()
    
    this.camera = new THREE.PerspectiveCamera(
      60, // fov
      rect.width / rect.height, // aspect
      0.1, // near
      1000 // far
    )
    
    this.updateCameraPosition()
  }

  private setupLighting(): void {
    const deviceDetection = DeviceDetection.getInstance()
    const performanceSettings = deviceDetection.getPerformanceSettings()
    
    // Enhanced ambient light for better visibility
    this.ambientLight = new THREE.AmbientLight(0x6a7b9a, deviceDetection.isMobile() ? 1.0 : 0.8)
    this.scene.add(this.ambientLight)

    // Main directional light (like sunlight) - adjusted for mobile
    this.directionalLight = new THREE.DirectionalLight(0xffffff, deviceDetection.isMobile() ? 1.2 : 1.5)
    this.directionalLight.position.set(15, 25, 15)
    this.directionalLight.target.position.set(5, 10, 5)
    this.directionalLight.castShadow = true
    
    // Configure shadow properties with mobile optimization
    this.directionalLight.shadow.mapSize.width = performanceSettings.shadowMapSize
    this.directionalLight.shadow.mapSize.height = performanceSettings.shadowMapSize
    this.directionalLight.shadow.camera.near = 0.5
    this.directionalLight.shadow.camera.far = 50
    this.directionalLight.shadow.camera.left = -25
    this.directionalLight.shadow.camera.right = 25
    this.directionalLight.shadow.camera.top = 25
    this.directionalLight.shadow.camera.bottom = -25
    this.directionalLight.shadow.bias = -0.0001
    
    this.scene.add(this.directionalLight)
    this.scene.add(this.directionalLight.target)

    // Add secondary fill light
    const fillLight = new THREE.DirectionalLight(0x8ab4f8, 0.6)
    fillLight.position.set(-10, 15, -10)
    fillLight.target.position.set(5, 10, 5)
    this.scene.add(fillLight)
    this.scene.add(fillLight.target)

    // Add multiple colored point lights for jewelry effect
    this.addJewelryLights()
    
    // Add rim light for better shape definition
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.4)
    rimLight.position.set(-5, 10, -5)
    rimLight.target.position.set(5, 10, 5)
    this.scene.add(rimLight)
    this.scene.add(rimLight.target)
  }

  private addJewelryLights(): void {
    const lightConfigs = [
      { color: 0xff6b9d, position: [18, 22, 18], intensity: 1.2 },
      { color: 0x4ecdc4, position: [-18, 22, 18], intensity: 1.2 },
      { color: 0x45b7d1, position: [18, 22, -8], intensity: 1.2 },
      { color: 0xf9ca24, position: [-18, 22, -8], intensity: 1.2 },
      { color: 0xe056fd, position: [0, 30, 5], intensity: 1.0 },
      { color: 0x7bed9f, position: [5, 8, 20], intensity: 0.8 },
      { color: 0xff9ff3, position: [5, 8, -10], intensity: 0.8 }
    ]

    lightConfigs.forEach(config => {
      const light = new THREE.PointLight(config.color, config.intensity, 60)
      light.position.set(config.position[0], config.position[1], config.position[2])
      
      // Add subtle light helpers for debugging (remove in production)
      // const helper = new THREE.PointLightHelper(light, 0.5)
      // this.scene.add(helper)
      
      this.pointLights.push(light)
      this.scene.add(light)
    })
  }

  private setupEventListeners(): void {
    window.addEventListener('resize', this.handleResize.bind(this))
    
    // Mouse controls for camera rotation
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown.bind(this))
    this.renderer.domElement.addEventListener('mousemove', this.handleMouseMove.bind(this))
    this.renderer.domElement.addEventListener('mouseup', this.handleMouseUp.bind(this))
    this.renderer.domElement.addEventListener('mouseleave', this.handleMouseUp.bind(this))
    
    // Prevent context menu on right click
    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault())
    
    // Mouse wheel for zoom
    this.renderer.domElement.addEventListener('wheel', this.handleWheel.bind(this))
    
    // Keyboard controls
    document.addEventListener('keydown', this.handleKeyDown.bind(this))
    document.addEventListener('keyup', this.handleKeyUp.bind(this))
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect()
    
    this.camera.aspect = rect.width / rect.height
    this.camera.updateProjectionMatrix()
    
    this.renderer.setSize(rect.width, rect.height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    
    this.emit('resize', { width: rect.width, height: rect.height })
  }

  private updateCameraPosition(): void {
    const { distance, angle, height, targetY } = this.cameraControls
    
    this.camera.position.set(
      Math.cos(angle) * distance,
      height,
      Math.sin(angle) * distance
    )
    
    this.camera.lookAt(5, targetY, 5) // Look at center of game board
  }

  private handleMouseDown(event: MouseEvent): void {
    // Check if click is on touch controls
    const target = event.target as HTMLElement
    if (target.closest('.touch-controls')) {
      console.log('Mouse down blocked - on touch controls')
      return
    }
    
    if (event.button === 0) { // Left click
      this.mouse.isDragging = true
      this.mouse.lastX = event.clientX
      this.mouse.lastY = event.clientY
      this.renderer.domElement.style.cursor = 'grabbing'
    }
  }

  private handleMouseMove(event: MouseEvent): void {
    // Check if move is over touch controls
    const target = event.target as HTMLElement
    if (target.closest('.touch-controls')) {
      return
    }
    
    if (this.mouse.isDragging) {
      const deltaX = event.clientX - this.mouse.lastX
      const deltaY = event.clientY - this.mouse.lastY
      
      // Rotate camera horizontally (around Y axis)
      this.cameraControls.angle -= deltaX * this.mouse.sensitivity
      
      // Adjust height based on vertical movement (constrained)
      this.cameraControls.height += deltaY * this.mouse.sensitivity * 10
      this.cameraControls.height = Math.max(5, Math.min(40, this.cameraControls.height))
      
      this.updateCameraPosition()
      
      this.mouse.lastX = event.clientX
      this.mouse.lastY = event.clientY
    }
  }

  private handleMouseUp(): void {
    this.mouse.isDragging = false
    this.renderer.domElement.style.cursor = 'grab'
  }

  private handleWheel(event: WheelEvent): void {
    event.preventDefault()
    
    const zoomSpeed = 0.002
    this.cameraControls.distance += event.deltaY * zoomSpeed
    this.cameraControls.distance = Math.max(10, Math.min(60, this.cameraControls.distance))
    
    this.updateCameraPosition()
  }

  private handleKeyDown(event: KeyboardEvent): void {
    this.keys.add(event.key.toLowerCase())
    
    // Handle X key for camera rotation
    if (event.key.toLowerCase() === 'x') {
      this.updateCameraControls()
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.keys.delete(event.key.toLowerCase())
  }

  private updateCameraControls(): void {
    if (this.keys.has('x')) {
      // Rotate camera around the game board when X is held
      const rotationSpeed = 0.02
      this.cameraControls.angle += rotationSpeed
      this.updateCameraPosition()
    }
  }

  private startRenderLoop(): void {
    const render = () => {
      if (!this.isInitialized) return
      
      // Handle continuous X key rotation
      this.updateCameraControls()
      
      // Keep point lights static (no more animation)
      this.pointLights.forEach((light) => {
        light.intensity = 1.0 // Keep constant intensity
      })
      
      this.renderer.render(this.scene, this.camera)
      this.emit('render')
      
      this.animationId = requestAnimationFrame(render)
    }
    
    this.animationId = requestAnimationFrame(render)
  }

  // Public methods
  add(object: THREE.Object3D): void {
    this.scene.add(object)
  }

  remove(object: THREE.Object3D): void {
    this.scene.remove(object)
  }

  getScene(): THREE.Scene {
    return this.scene
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera
  }

  getRenderer(): THREE.WebGLRenderer {
    return this.renderer
  }

  setCameraAngle(angle: number): void {
    this.cameraControls.angle = angle
    this.updateCameraPosition()
  }

  setCameraDistance(distance: number): void {
    this.cameraControls.distance = Math.max(10, Math.min(50, distance))
    this.updateCameraPosition()
  }

  setCameraHeight(height: number): void {
    this.cameraControls.height = Math.max(5, Math.min(30, height))
    this.updateCameraPosition()
  }

  setLightIntensity(intensity: number): void {
    this.directionalLight.intensity = intensity
    this.ambientLight.intensity = intensity * 0.4
  }

  destroy(): void {
    this.isInitialized = false
    
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    
    // Remove all event listeners
    window.removeEventListener('resize', this.handleResize)
    document.removeEventListener('keydown', this.handleKeyDown)
    document.removeEventListener('keyup', this.handleKeyUp)
    
    if (this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown)
      this.renderer.domElement.removeEventListener('mousemove', this.handleMouseMove)
      this.renderer.domElement.removeEventListener('mouseup', this.handleMouseUp)
      this.renderer.domElement.removeEventListener('mouseleave', this.handleMouseUp)
      this.renderer.domElement.removeEventListener('wheel', this.handleWheel)
      this.renderer.domElement.removeEventListener('contextmenu', (e) => e.preventDefault())
    }
    
    // Clean up Three.js objects
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        if (object.material instanceof THREE.Material) {
          object.material.dispose()
        } else if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose())
        }
      }
    })
    
    this.renderer.dispose()
    
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement)
    }
    
    this.removeAllListeners()
  }
}