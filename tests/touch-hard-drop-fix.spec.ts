import { test, expect } from '@playwright/test'

test.describe('Touch Hard Drop Fix', () => {
  test('should not trigger hard drop on single tap outside UI', async ({ page }) => {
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
    await page.waitForTimeout(2000)
    
    // Setup console logging to capture touch events
    await page.addInitScript(() => {
      (window as any).touchEventLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        const message = args.join(' ')
        if (message.includes('Double tap detected') || message.includes('hard drop')) {
          (window as any).touchEventLogs.push(message)
        }
        originalLog.apply(console, args)
      }
    })
    
    // Single tap on game area (should NOT trigger hard drop)
    const gameArea = page.locator('#app').first()
    await gameArea.dispatchEvent('touchstart', {
      touches: [{ clientX: 200, clientY: 300, identifier: 0 }]
    })
    await page.waitForTimeout(100)
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 200, clientY: 300, identifier: 0 }]
    })
    
    await page.waitForTimeout(500)
    
    // Check that no hard drop was triggered
    const touchEventLogs = await page.evaluate(() => (window as any).touchEventLogs || [])
    const hardDropLogs = touchEventLogs.filter((log: string) => log.includes('hard drop'))
    
    expect(hardDropLogs.length).toBe(0)
    console.log('Single tap correctly ignored - no hard drop')
    
    // Take screenshot
    await page.screenshot({ path: 'test-single-tap-no-drop.png' })
  })

  test('should trigger hard drop only on true double tap', async ({ page }) => {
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
    await page.waitForTimeout(2000)
    
    // Setup console logging
    await page.addInitScript(() => {
      (window as any).doubleTapLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        const message = args.join(' ')
        if (message.includes('Double tap detected')) {
          (window as any).doubleTapLogs.push(message)
        }
        originalLog.apply(console, args)
      }
    })
    
    // True double tap - two quick taps in the same location
    const gameArea = page.locator('#app').first()
    const tapLocation = { clientX: 200, clientY: 300, identifier: 0 }
    
    // First tap
    await gameArea.dispatchEvent('touchstart', {
      touches: [tapLocation]
    })
    await page.waitForTimeout(50)
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [tapLocation]
    })
    
    // Quick second tap at same location
    await page.waitForTimeout(100) // Within 300ms threshold
    await gameArea.dispatchEvent('touchstart', {
      touches: [tapLocation]
    })
    await page.waitForTimeout(50)
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [tapLocation]
    })
    
    await page.waitForTimeout(500)
    
    // Check that double tap was detected
    const doubleTapLogs = await page.evaluate(() => (window as any).doubleTapLogs || [])
    
    expect(doubleTapLogs.length).toBeGreaterThan(0)
    console.log('Double tap correctly detected')
    
    // Take screenshot
    await page.screenshot({ path: 'test-double-tap-detected.png' })
  })

  test('should not trigger hard drop on taps far apart', async ({ page }) => {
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
    await page.waitForTimeout(2000)
    
    // Setup console logging
    await page.addInitScript(() => {
      (window as any).falseTapLogs = []
      const originalLog = console.log
      console.log = (...args) => {
        const message = args.join(' ')
        if (message.includes('Double tap detected')) {
          (window as any).falseTapLogs.push(message)
        }
        originalLog.apply(console, args)
      }
    })
    
    // Two quick taps but far apart (should NOT trigger double tap)
    const gameArea = page.locator('#app').first()
    
    // First tap
    await gameArea.dispatchEvent('touchstart', {
      touches: [{ clientX: 150, clientY: 300, identifier: 0 }]
    })
    await page.waitForTimeout(50)
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 150, clientY: 300, identifier: 0 }]
    })
    
    // Second tap far away (should not be considered double tap)
    await page.waitForTimeout(100)
    await gameArea.dispatchEvent('touchstart', {
      touches: [{ clientX: 300, clientY: 400, identifier: 1 }] // Far from first tap
    })
    await page.waitForTimeout(50)
    await gameArea.dispatchEvent('touchend', {
      changedTouches: [{ clientX: 300, clientY: 400, identifier: 1 }]
    })
    
    await page.waitForTimeout(500)
    
    // Check that no double tap was detected
    const falseTapLogs = await page.evaluate(() => (window as any).falseTapLogs || [])
    
    expect(falseTapLogs.length).toBe(0)
    console.log('Distant taps correctly ignored - no false double tap')
    
    // Take screenshot
    await page.screenshot({ path: 'test-distant-taps-ignored.png' })
  })
})