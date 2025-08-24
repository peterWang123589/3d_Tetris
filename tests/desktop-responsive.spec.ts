import { test, expect } from '@playwright/test'

test.describe('3D Tetris Desktop Responsive Mode', () => {
  test('should show touch controls when viewport is resized to mobile size', async ({ page, browser }) => {
    // Start with desktop size
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.goto('/')
    
    // Wait for load
    await page.waitForSelector('#app', { state: 'visible' })
    await page.waitForTimeout(2000)
    
    // Touch controls should be hidden on desktop
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeHidden()
    
    // Resize to mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    await page.waitForTimeout(500)
    
    // Now touch controls should be visible
    await expect(touchControls).toBeVisible()
    
    // Test that controls are functional
    const testButton = page.locator('[data-action="test"]')
    await expect(testButton).toBeVisible()
    
    // Handle alert and click
    page.on('dialog', dialog => dialog.accept())
    await testButton.click()
  })

  test('should handle mouse clicks on UI elements in responsive mode', async ({ page }) => {
    // Set mobile viewport size
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')
    
    await page.waitForSelector('#app', { state: 'visible' })
    await page.waitForTimeout(2000)
    
    // Test clicking on start button (should work with mouse in responsive mode)
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    await startButton.click()
    
    // Verify game started
    await page.waitForTimeout(1000)
    const pauseButton = page.locator('button:has-text("Pause")')
    await expect(pauseButton).toBeVisible()
    
    // Test clicking on score panel (should not interfere with game)
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    await scorePanel.click()
    
    // Game should still be running
    await expect(pauseButton).toBeVisible()
  })

  test('should handle URL parameter mobile mode', async ({ page }) => {
    // Test with mobile=true parameter
    await page.goto('/?mobile=true')
    
    // Even on desktop size, controls should show
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.waitForSelector('#app', { state: 'visible' })
    await page.waitForTimeout(2000)
    
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible()
    
    // Check debug attribute
    const debugAttr = await touchControls.getAttribute('data-debug')
    expect(debugAttr).toBe('true')
  })
})