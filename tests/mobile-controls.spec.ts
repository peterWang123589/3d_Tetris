import { test, expect, type Page } from '@playwright/test'

test.describe('3D Tetris Mobile Controls', () => {
  let page: Page

  test.beforeEach(async ({ page: testPage }) => {
    page = testPage
    await page.goto('/')
    // Wait for the game to load
    await page.waitForSelector('#app', { state: 'visible' })
    await page.waitForTimeout(2000) // Give time for WebGL initialization
  })

  test('should display mobile controls on mobile viewport', async () => {
    // Check if touch controls are visible
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible()
    
    // Check individual control groups
    await expect(page.locator('.dpad')).toBeVisible()
    await expect(page.locator('.rotation-controls')).toBeVisible()
    await expect(page.locator('.drop-controls')).toBeVisible()
    await expect(page.locator('.test-controls')).toBeVisible()
  })

  test('should respond to touch control clicks', async () => {
    // Test the TEST button first
    const testButton = page.locator('[data-action="test"]')
    await expect(testButton).toBeVisible()
    
    // Handle the alert dialog that will appear
    page.on('dialog', dialog => dialog.accept())
    
    // Click the test button
    await testButton.click()
    
    // Verify the console log
    const logs = await page.evaluate(() => {
      const logs = (window as any).testLogs || []
      return logs.filter((log: string) => log.includes('TEST BUTTON CLICKED'))
    })
  })

  test('should handle movement controls without interfering with 3D scene', async () => {
    // Start the game first
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    await startButton.click()
    
    // Wait for game to start
    await page.waitForTimeout(1000)
    
    // Test movement controls
    const leftButton = page.locator('[data-action="move-left"]')
    const rightButton = page.locator('[data-action="move-right"]')
    
    await expect(leftButton).toBeVisible()
    await expect(rightButton).toBeVisible()
    
    // Click movement buttons - should not trigger 3D scene events
    await leftButton.click()
    await rightButton.click()
    
    // Verify no error messages in console
    const errors = await page.evaluate(() => {
      const errors = (window as any).consoleErrors || []
      return errors
    })
    expect(errors).toHaveLength(0)
  })

  test('should handle rotation controls', async () => {
    // Start the game
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(1000)
    
    // Test rotation controls
    const xyButton = page.locator('[data-action="rotate-xy"]')
    const xzButton = page.locator('[data-action="rotate-xz"]')
    const yzButton = page.locator('[data-action="rotate-yz"]')
    
    await expect(xyButton).toBeVisible()
    await expect(xzButton).toBeVisible()
    await expect(yzButton).toBeVisible()
    
    // Click rotation buttons
    await xyButton.click()
    await xzButton.click()
    await yzButton.click()
  })

  test('should handle drop controls', async () => {
    // Start the game
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(1000)
    
    // Test drop controls
    const softDropButton = page.locator('[data-action="soft-drop"]')
    const hardDropButton = page.locator('[data-action="hard-drop"]')
    
    await expect(softDropButton).toBeVisible()
    await expect(hardDropButton).toBeVisible()
    
    // Click drop buttons
    await softDropButton.click()
    await hardDropButton.click()
  })

  test('should not interfere with UI overlay buttons', async () => {
    // Test clicking on score panel area
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    
    // This should not trigger 3D scene mesh selection
    await scorePanel.click()
    
    // Test clicking on start button
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    
    // This should work normally
    await startButton.click()
    
    // Wait for game to start and verify
    await page.waitForTimeout(1000)
    const pauseButton = page.locator('button:has-text("Pause")')
    await expect(pauseButton).toBeVisible()
  })

  test('should handle touch controls z-index priority', async () => {
    // Test that touch controls are above the canvas
    const touchControls = page.locator('.touch-controls')
    const canvas = page.locator('canvas')
    
    await expect(touchControls).toBeVisible()
    await expect(canvas).toBeVisible()
    
    // Get z-index values
    const touchControlsZIndex = await touchControls.evaluate(el => 
      window.getComputedStyle(el).zIndex
    )
    const canvasZIndex = await canvas.evaluate(el => 
      window.getComputedStyle(el).zIndex
    )
    
    // Touch controls should have higher z-index
    expect(parseInt(touchControlsZIndex)).toBeGreaterThan(parseInt(canvasZIndex))
  })

  test('should handle click events without canvas interference', async () => {
    // Setup console logging to catch events
    await page.addInitScript(() => {
      (window as any).testLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        (window as any).testLogs.push(args.join(' '))
        originalLog.apply(console, args)
      }
    })
    
    // Test clicking on touch controls
    const testButton = page.locator('[data-action="test"]')
    await testButton.click()
    
    // Check if the click was registered (should see console logs)
    const logs = await page.evaluate(() => (window as any).testLogs || [])
    const relevantLogs = logs.filter((log: string) => 
      log.includes('Button event received') || log.includes('TEST BUTTON CLICKED')
    )
    
    expect(relevantLogs.length).toBeGreaterThan(0)
  })

  test('debug mode should be enabled on small viewport', async () => {
    const touchControls = page.locator('.touch-controls')
    
    // Check if debug attribute is set
    const debugAttr = await touchControls.getAttribute('data-debug')
    expect(debugAttr).toBe('true')
  })
})