export interface TouchControlsEvents {
  'move': { direction: 'left' | 'right' | 'forward' | 'backward' }
  'rotate': { plane: 'xy' | 'xz' | 'yz' }
  'drop': { type: 'soft' | 'hard' }
  'pause': void
  'camera-rotate': { deltaX: number; deltaY: number }
  'camera-zoom': { delta: number }
}

export class TouchControls {
  private container: HTMLElement
  private callbacks: Map<keyof TouchControlsEvents, Function[]> = new Map()
  private touchStartPos: { x: number; y: number } | null = null
  private lastTouchTime: number = 0
  private lastTouchPos: { x: number; y: number } | null = null
  private doubleTapThreshold: number = 300
  private doubleTapDistanceThreshold: number = 50 // Maximum distance between taps
  private swipeThreshold: number = 50
  private isEnabled: boolean = true
  private virtualButtons: Map<string, HTMLElement> = new Map()
  
  // Production-friendly logging
  private log(message: string, ...args: any[]): void {
    if (process.env.NODE_ENV === 'development') {
      console.log(message, ...args)
    }
  }

  constructor(container: HTMLElement) {
    this.container = container
    this.setupTouchListeners()
    this.createVirtualButtons()
  }

  private setupTouchListeners(): void {
    // Touch events for gestures - only on main game area, not on UI elements
    this.container.addEventListener('touchstart', (event) => {
      const target = event.target as HTMLElement
      
      // Don't handle touch if it's on UI elements
      if (this.isUIElement(target)) {
        this.log('Touch start blocked on UI element:', target.className)
        return
      }
      
      this.handleTouchStart(event)
    }, { passive: false })
    
    this.container.addEventListener('touchmove', (event) => {
      const target = event.target as HTMLElement
      
      // Don't handle touch move if it's on UI elements
      if (this.isUIElement(target)) {
        this.log('Touch move blocked on UI element:', target.className)
        return
      }
      
      this.handleTouchMove(event)
    }, { passive: false })
    
    this.container.addEventListener('touchend', (event) => {
      const target = event.target as HTMLElement
      
      // Don't handle touch end if it's on UI elements
      if (this.isUIElement(target)) {
        this.log('Touch end blocked on UI element:', target.className)
        return
      }
      
      this.handleTouchEnd(event)
    }, { passive: false })
    
    // Prevent context menu and zoom
    this.container.addEventListener('contextmenu', (e) => e.preventDefault())
    this.container.addEventListener('gesturestart', (e) => e.preventDefault())
    this.container.addEventListener('gesturechange', (e) => e.preventDefault())
    this.container.addEventListener('gestureend', (e) => e.preventDefault())
  }

  private isUIElement(target: HTMLElement): boolean {
    // List of UI element selectors that should not trigger 3D camera controls
    const uiSelectors = [
      '.touch-controls',     // 触摸控件
      '.ui-overlay',         // UI覆盖层
      '.score-panel',        // 得分面板
      '.controls-panel',     // 控制面板
      '.controls-info',      // 控制信息
      '.combo-display',      // 连击显示
      '.game-over-modal',    // 游戏结束弹窗
      '.mobile-warning',     // 移动端警告
      'button',              // 所有按钮
      'input',               // 所有输入框
      'select',              // 所有选择框
      '.modal-content'       // 模态框内容
    ]
    
    // 检查目标元素或其父元素是否匹配UI选择器
    for (const selector of uiSelectors) {
      if (target.closest(selector)) {
        return true
      }
    }
    
    // 特殊检查：检查是否为具有特定类名的元素
    if (target.className && typeof target.className === 'string') {
      const classNames = target.className.split(' ')
      const uiClassPatterns = [
        'control-',    // 控制相关的类
        'score-',      // 得分相关的类
        'ui-',         // UI相关的类
        'modal-',      // 模态框相关的类
        'panel-',      // 面板相关的类
        'btn',         // 按钮类
        'button'       // 按钮类
      ]
      
      for (const className of classNames) {
        for (const pattern of uiClassPatterns) {
          if (className.includes(pattern)) {
            return true
          }
        }
      }
    }
    
    return false
  }

  private createVirtualButtons(): void {
    const buttonsContainer = document.createElement('div')
    buttonsContainer.className = 'touch-controls'
    buttonsContainer.innerHTML = `
      <!-- Movement Controls -->
      <div class="movement-controls">
        <div class="dpad">
          <button class="dpad-btn up" data-action="move-forward">↑</button>
          <button class="dpad-btn left" data-action="move-left">←</button>
          <button class="dpad-btn center" data-action="pause">⏸</button>
          <button class="dpad-btn right" data-action="move-right">→</button>
          <button class="dpad-btn down" data-action="move-backward">↓</button>
        </div>
      </div>

      <!-- Rotation Controls -->
      <div class="rotation-controls">
        <button class="rotation-btn xy" data-action="rotate-xy">XY</button>
        <button class="rotation-btn xz" data-action="rotate-xz">XZ</button>
        <button class="rotation-btn yz" data-action="rotate-yz">YZ</button>
      </div>

      <!-- Drop Controls -->
      <div class="drop-controls">
        <button class="drop-btn soft" data-action="soft-drop">⬇</button>
        <button class="drop-btn hard" data-action="hard-drop">⬇⬇</button>
      </div>


      <!-- Camera Controls Toggle -->
      <div class="camera-controls">
        <button class="camera-btn" data-action="toggle-camera">📷</button>
      </div>
    `

    // Add styles
    const styles = document.createElement('style')
    styles.textContent = `
      .touch-controls {
        position: fixed;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 200px;
        background: linear-gradient(to top, rgba(0, 0, 0, 0.8), transparent);
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        padding: 20px;
        box-sizing: border-box;
        z-index: 9999; /* 提高z-index，确保在canvas之上 */
        pointer-events: none;
      }

      .touch-controls > * {
        pointer-events: auto;
      }

      .movement-controls {
        display: flex;
        align-items: center;
      }

      .dpad {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        grid-template-rows: 1fr 1fr 1fr;
        gap: 2px;
        width: 120px;
        height: 120px;
      }

      .dpad-btn {
        background: rgba(0, 245, 255, 0.3);
        border: 2px solid rgba(0, 245, 255, 0.6);
        border-radius: 8px;
        color: white;
        font-size: 16px;
        font-weight: bold;
        display: flex;
        align-items: center;
        justify-content: center;
        touch-action: manipulation;
        user-select: none;
        transition: all 0.1s ease;
        position: relative;
        z-index: 10000; /* 确保按钮在最顶层 */
      }

      .dpad-btn:active,
      .dpad-btn:hover {
        background: rgba(0, 245, 255, 0.6);
        transform: scale(0.95);
        cursor: pointer;
      }

      .dpad-btn.up { grid-column: 2; grid-row: 1; }
      .dpad-btn.left { grid-column: 1; grid-row: 2; }
      .dpad-btn.center { grid-column: 2; grid-row: 2; }
      .dpad-btn.right { grid-column: 3; grid-row: 2; }
      .dpad-btn.down { grid-column: 2; grid-row: 3; }

      .rotation-controls {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .rotation-btn {
        background: rgba(218, 0, 255, 0.3);
        border: 2px solid rgba(218, 0, 255, 0.6);
        border-radius: 8px;
        color: white;
        font-size: 12px;
        font-weight: bold;
        width: 50px;
        height: 35px;
        touch-action: manipulation;
        user-select: none;
        transition: all 0.1s ease;
        position: relative;
        z-index: 10000;
      }

      .rotation-btn:active,
      .rotation-btn:hover {
        background: rgba(218, 0, 255, 0.6);
        transform: scale(0.95);
        cursor: pointer;
      }

      .drop-controls {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .drop-btn {
        background: rgba(255, 107, 107, 0.3);
        border: 2px solid rgba(255, 107, 107, 0.6);
        border-radius: 8px;
        color: white;
        font-size: 18px;
        font-weight: bold;
        width: 60px;
        height: 45px;
        touch-action: manipulation;
        user-select: none;
        transition: all 0.1s ease;
        position: relative;
        z-index: 10000;
      }

      .drop-btn:active,
      .drop-btn:hover {
        background: rgba(255, 107, 107, 0.6);
        transform: scale(0.95);
        cursor: pointer;
      }

      .camera-controls {
        position: absolute;
        top: 20px;
        right: 20px;
      }

      .camera-btn {
        background: rgba(255, 170, 0, 0.3);
        border: 2px solid rgba(255, 170, 0, 0.6);
        border-radius: 50%;
        color: white;
        font-size: 20px;
        width: 50px;
        height: 50px;
        touch-action: manipulation;
        user-select: none;
        transition: all 0.1s ease;
        position: relative;
        z-index: 10000;
      }

      .camera-btn:active,
      .camera-btn:hover {
        background: rgba(255, 170, 0, 0.6);
        transform: scale(0.95);
        cursor: pointer;
      }

      /* Show controls on small screens or when debug mode enabled */
      .touch-controls {
        display: flex;
      }
      
      /* Hide on desktop unless debug mode is enabled */
      @media (min-width: 769px) {
        .touch-controls:not([data-debug="true"]) {
          display: none;
        }
      }

      /* Adjust for smaller screens */
      @media (max-height: 600px) {
        .touch-controls {
          height: 150px;
          padding: 10px;
        }
        
        .dpad {
          width: 100px;
          height: 100px;
        }
        
        .dpad-btn {
          font-size: 14px;
        }
      }
    `

    document.head.appendChild(styles)
    document.body.appendChild(buttonsContainer)
    
    // 设置移动端控制显示 - 检查小屏幕环境
    const isSmallViewport = window.innerWidth <= 768 && window.innerHeight <= 600
    if (isSmallViewport) {
      buttonsContainer.setAttribute('data-debug', 'true')
    }

    // Setup button event listeners - use event delegation
    buttonsContainer.addEventListener('touchend', this.handleButtonEvent.bind(this), { passive: false })
    buttonsContainer.addEventListener('click', this.handleButtonEvent.bind(this))
    buttonsContainer.addEventListener('mousedown', this.handleButtonEvent.bind(this)) // For dev tools
    
    // Add visual feedback on touchstart
    buttonsContainer.addEventListener('touchstart', (event) => {
      event.preventDefault()
      const target = event.target as HTMLElement
      if (target.hasAttribute('data-action')) {
        console.log('Touch start on button:', target.getAttribute('data-action'))
        target.style.transform = 'scale(0.95)'
        target.style.transition = 'transform 0.1s'
      }
    }, { passive: false })

    this.virtualButtons.set('container', buttonsContainer)
  }

  private handleTouchStart(event: TouchEvent): void {
    if (!this.isEnabled) return
    
    const touch = event.touches[0]
    this.touchStartPos = { x: touch.clientX, y: touch.clientY }

    this.log('Touch start on game area:', { x: touch.clientX, y: touch.clientY })

    // Check for double tap - must be within time and distance thresholds
    const currentTime = Date.now()
    const timeDiff = currentTime - this.lastTouchTime
    let isDoubleTap = false
    
    if (timeDiff < this.doubleTapThreshold && this.lastTouchPos) {
      const distance = Math.sqrt(
        Math.pow(touch.clientX - this.lastTouchPos.x, 2) + 
        Math.pow(touch.clientY - this.lastTouchPos.y, 2)
      )
      
      if (distance < this.doubleTapDistanceThreshold) {
        this.log('Double tap detected - hard drop', { timeDiff, distance })
        this.emit('drop', { type: 'hard' })
        event.preventDefault()
        isDoubleTap = true
        // Reset to prevent triple tap
        this.lastTouchTime = 0
        this.lastTouchPos = null
        return
      }
    }
    
    if (!isDoubleTap) {
      this.lastTouchTime = currentTime
      this.lastTouchPos = { x: touch.clientX, y: touch.clientY }
    }
  }

  private handleTouchMove(event: TouchEvent): void {
    if (!this.isEnabled || !this.touchStartPos) return

    const touch = event.touches[0]
    const deltaX = touch.clientX - this.touchStartPos.x
    const deltaY = touch.clientY - this.touchStartPos.y
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

    // Only trigger camera rotation if the touch has moved significantly (avoid accidental rotations)
    if (distance > 15) { // Increased threshold to prevent accidental camera rotation
      this.log('Touch move on game area - camera rotation:', { deltaX, deltaY, distance })
      // Camera control (only if no virtual buttons are pressed and significant movement)
      this.emit('camera-rotate', { deltaX: deltaX * 0.01, deltaY: deltaY * 0.01 })
      event.preventDefault()
    }
  }

  private handleTouchEnd(event: TouchEvent): void {
    if (!this.isEnabled || !this.touchStartPos) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - this.touchStartPos.x
    const deltaY = touch.clientY - this.touchStartPos.y
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

    console.log('Touch end on game area:', { deltaX, deltaY, distance })

    // Swipe gestures (only if significant movement)
    if (distance > this.swipeThreshold) {
      console.log('Swipe gesture detected')
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // Horizontal swipe
        if (deltaX > 0) {
          console.log('Swipe right - move right')
          this.emit('move', { direction: 'right' })
        } else {
          console.log('Swipe left - move left')
          this.emit('move', { direction: 'left' })
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          console.log('Swipe down - soft drop')
          this.emit('drop', { type: 'soft' })
        } else {
          console.log('Swipe up - rotate XY')
          this.emit('rotate', { plane: 'xy' })
        }
      }
      event.preventDefault()
    }

    this.touchStartPos = null
  }

  private handleButtonEvent(event: Event): void {
    console.log('Button event received:', event.type, event.target)
    
    event.preventDefault()
    event.stopPropagation()
    
    const target = event.target as HTMLElement
    if (!target.hasAttribute('data-action')) {
      console.log('Target has no data-action attribute:', target)
      return
    }
    
    console.log('Button action triggered:', event.type, target.getAttribute('data-action'))
    this.processButtonAction(target)
  }
  
  private processButtonAction(target: HTMLElement): void {
    const action = target.getAttribute('data-action')
    
    if (!action) {
      console.log('No action found for target:', target)
      return
    }
    
    // 添加视觉反馈
    target.style.transform = 'scale(0.95)'
    target.style.transition = 'transform 0.1s'
    setTimeout(() => {
      target.style.transform = 'scale(1)'
    }, 100)

    console.log('Processing button action:', action) // 调试用

    switch (action) {
      case 'move-left':
        console.log('Emitting move left event')
        this.emit('move', { direction: 'left' })
        break
      case 'move-right':
        console.log('Emitting move right event')
        this.emit('move', { direction: 'right' })
        break
      case 'move-forward':
        console.log('Emitting move forward event')
        this.emit('move', { direction: 'forward' })
        break
      case 'move-backward':
        console.log('Emitting move backward event')
        this.emit('move', { direction: 'backward' })
        break
      case 'rotate-xy':
        console.log('Emitting rotate XY event')
        this.emit('rotate', { plane: 'xy' })
        break
      case 'rotate-xz':
        console.log('Emitting rotate XZ event')
        this.emit('rotate', { plane: 'xz' })
        break
      case 'rotate-yz':
        console.log('Emitting rotate YZ event')
        this.emit('rotate', { plane: 'yz' })
        break
      case 'soft-drop':
        console.log('Emitting soft drop event')
        this.emit('drop', { type: 'soft' })
        break
      case 'hard-drop':
        console.log('Emitting hard drop event')
        this.emit('drop', { type: 'hard' })
        break
      case 'pause':
        console.log('Emitting pause event')
        this.emit('pause')
        break
      case 'toggle-camera':
      case 'screenshot':
        console.log('Screenshot button clicked!')
        this.takeScreenshot()
        break
      default:
        console.log('Unknown action:', action)
    }
  }

  private takeScreenshot(): void {
    try {
      // Find the canvas element (Three.js renders to canvas)
      const canvas = this.container.querySelector('canvas') as HTMLCanvasElement
      if (!canvas) {
        console.error('No canvas found for screenshot')
        alert('Screenshot failed: No canvas found')
        return
      }

      // For WebGL canvas, we need to use toDataURL instead of toBlob
      // and ensure preserveDrawingBuffer is enabled
      const link = document.createElement('a')
      const currentTime = new Date().toISOString().replace(/[:.]/g, '-')
      link.download = `tetris-3d-screenshot-${currentTime}.png`
      
      try {
        // Get data URL from canvas
        const dataURL = canvas.toDataURL('image/png', 1.0)
        
        // Check if we got valid data
        if (dataURL === 'data:,' || dataURL.length < 100) {
          console.error('Canvas appears to be empty or corrupted')
          alert('Screenshot failed: Canvas is empty. Try again during gameplay.')
          return
        }
        
        link.href = dataURL
        
        // Trigger download
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        
        console.log('Screenshot saved successfully!')
        
        // Find camera button for visual feedback
        const cameraButton = this.container.querySelector('.camera-btn') as HTMLElement
        if (cameraButton) {
          cameraButton.style.background = 'rgba(0, 255, 0, 0.6)'
          setTimeout(() => {
            cameraButton.style.background = 'rgba(255, 170, 0, 0.3)'
          }, 200)
        }
        
      } catch (canvasError) {
        console.error('Canvas data extraction failed:', canvasError)
        alert('Screenshot failed: Unable to read canvas data. This may be due to WebGL security restrictions.')
      }
      
    } catch (error) {
      console.error('Screenshot error:', error)
      alert('Screenshot failed: ' + error.message)
    }
  }

  private emit<K extends keyof TouchControlsEvents>(
    event: K,
    data?: TouchControlsEvents[K]
  ): void {
    const callbacks = this.callbacks.get(event) || []
    callbacks.forEach(callback => callback(data))
  }

  on<K extends keyof TouchControlsEvents>(
    event: K,
    callback: (data: TouchControlsEvents[K]) => void
  ): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, [])
    }
    this.callbacks.get(event)!.push(callback)
  }

  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled
    const container = this.virtualButtons.get('container')
    if (container) {
      container.style.display = enabled ? 'flex' : 'none'
    }
  }

  destroy(): void {
    // Remove touch listeners
    this.container.removeEventListener('touchstart', this.handleTouchStart)
    this.container.removeEventListener('touchmove', this.handleTouchMove)
    this.container.removeEventListener('touchend', this.handleTouchEnd)
    
    // Remove virtual buttons
    const container = this.virtualButtons.get('container')
    if (container && container.parentNode) {
      container.parentNode.removeChild(container)
    }
    
    // Clear callbacks
    this.callbacks.clear()
    this.virtualButtons.clear()
  }
}