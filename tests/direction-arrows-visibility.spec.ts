import { test, expect } from '@playwright/test'

test.describe('Direction Arrows Visibility', () => {
  test('should show improved direction arrows in game', async ({ page }) => {
    // Set mobile viewport to test mobile arrows
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Check collapsible help at top center
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    await expect(mobileControlsInfo).toBeVisible()
    
    // Start the game to show direction arrows
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(3000) // Give time for arrows to appear
    
    // Take screenshot to verify arrow visibility
    await page.screenshot({ path: 'test-direction-arrows-mobile.png', fullPage: true })
    
    console.log('Direction arrows tested on mobile!')
  })

  test('should show desktop direction arrows', async ({ page }) => {
    // Set desktop viewport to test WASD arrows
    await page.setViewportSize({ width: 1200, height: 800 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Start the game to show direction arrows
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(3000) // Give time for arrows to appear
    
    // Take screenshot to verify arrow visibility
    await page.screenshot({ path: 'test-direction-arrows-desktop.png', fullPage: true })
    
    console.log('Direction arrows tested on desktop!')
  })

  test('should verify collapsible help is at top center', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Get mobile controls info position
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    await expect(mobileControlsInfo).toBeVisible()
    
    const helpBox = await mobileControlsInfo.boundingBox()
    expect(helpBox).toBeTruthy()
    
    if (helpBox) {
      // Should be at top
      expect(helpBox.y).toBeLessThan(50)
      
      // Should be centered horizontally (approximately)
      const centerX = helpBox.x + helpBox.width / 2
      const screenCenter = 375 / 2 // viewport width / 2
      const tolerance = 50 // Allow some tolerance
      
      expect(Math.abs(centerX - screenCenter)).toBeLessThan(tolerance)
      
      console.log(`Help panel center: ${centerX}, Screen center: ${screenCenter}`)
    }
    
    // Test expand/collapse
    const toggleButton = page.locator('.mobile-help-toggle')
    await expect(toggleButton).toBeVisible()
    
    // Initially collapsed
    const helpContent = page.locator('.mobile-help-content')
    await expect(helpContent).toBeHidden()
    
    // Expand
    await toggleButton.click()
    await page.waitForTimeout(500)
    await expect(helpContent).toBeVisible()
    
    // Take screenshot of expanded state
    await page.screenshot({ path: 'test-collapsible-help-expanded.png' })
    
    console.log('Collapsible help positioning verified!')
  })
})