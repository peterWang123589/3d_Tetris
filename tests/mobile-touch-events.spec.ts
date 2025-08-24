import { test, expect } from '@playwright/test'

test.describe('Mobile Touch Events Optimization', () => {
  test('should not trigger camera rotation when touching UI panels', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Setup console logging to capture touch events
    await page.addInitScript(() => {
      (window as any).touchEventLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        const message = args.join(' ')
        if (message.includes('Touch') || message.includes('UI element')) {
          (window as any).touchEventLogs.push(message)
        }
        originalLog.apply(console, args)
      }
    })
    
    // Test 1: Touch on score panel should block camera rotation
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    
    // Simulate touch on score panel
    await scorePanel.dispatchEvent('touchstart', {
      touches: [{ clientX: 100, clientY: 100 }]
    })
    await scorePanel.dispatchEvent('touchmove', {
      touches: [{ clientX: 120, clientY: 120 }]
    })
    await scorePanel.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 120, clientY: 120 }]
    })
    
    // Test 2: Touch on control buttons should block camera rotation
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    
    await startButton.dispatchEvent('touchstart', {
      touches: [{ clientX: 200, clientY: 50 }]
    })
    await startButton.dispatchEvent('touchmove', {
      touches: [{ clientX: 210, clientY: 60 }]
    })
    await startButton.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 210, clientY: 60 }]
    })
    
    // Test 3: Touch on touch controls should block camera rotation
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible()
    
    const moveLeftButton = page.locator('[data-action="move-left"]')
    await moveLeftButton.dispatchEvent('touchstart', {
      touches: [{ clientX: 50, clientY: 500 }]
    })
    await moveLeftButton.dispatchEvent('touchmove', {
      touches: [{ clientX: 55, clientY: 505 }]
    })
    await moveLeftButton.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 55, clientY: 505 }]
    })
    
    // Wait for events to process
    await page.waitForTimeout(1000)
    
    // Check the logs to verify UI elements were blocked
    const touchEventLogs = await page.evaluate(() => (window as any).touchEventLogs || [])
    
    console.log('Touch event logs:', touchEventLogs)
    
    // Verify that UI elements were properly detected and blocked
    const blockedUILogs = touchEventLogs.filter((log: string) => 
      log.includes('Touch') && log.includes('blocked on UI element')
    )
    
    expect(blockedUILogs.length).toBeGreaterThan(0)
    
    // Take screenshot
    await page.screenshot({ path: 'test-mobile-touch-events.png' })
    
    console.log('Touch event optimization working correctly!')
  })

  test('should allow camera rotation on empty game area', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Start the game
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(1000)
    
    // Setup console logging
    await page.addInitScript(() => {
      (window as any).cameraRotationLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        const message = args.join(' ')
        if (message.includes('camera rotation')) {
          (window as any).cameraRotationLogs.push(message)
        }
        originalLog.apply(console, args)
      }
    })
    
    // Touch on empty game area (center of the screen, away from UI)
    const gameArea = page.locator('#app')
    await gameArea.dispatchEvent('touchstart', {
      touches: [{ clientX: 200, clientY: 300 }]
    })
    
    // Move significantly to trigger camera rotation
    await gameArea.dispatchEvent('touchmove', {
      touches: [{ clientX: 250, clientY: 300 }]
    })
    
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 250, clientY: 300 }]
    })
    
    // Wait for events to process
    await page.waitForTimeout(1000)
    
    // Check if camera rotation was triggered
    const cameraRotationLogs = await page.evaluate(() => (window as any).cameraRotationLogs || [])
    
    console.log('Camera rotation logs:', cameraRotationLogs)
    
    // Should have camera rotation on empty game area
    expect(cameraRotationLogs.length).toBeGreaterThan(0)
    
    console.log('Camera rotation on game area working correctly!')
  })
})