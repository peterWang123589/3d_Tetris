import { test, expect } from '@playwright/test'

test.describe('UI Buttons Click Test', () => {
  test('should handle UI buttons without canvas interference', async ({ page }) => {
    // Set mobile viewport to trigger the fix
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000) // Give WebGL time to initialize
    
    // Test clicking on score panel (should not interfere)
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    
    // This should not trigger any mesh selection or errors
    await scorePanel.click()
    
    // Test clicking on start button (should work)
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    await startButton.click()
    
    // Wait for game to start
    await page.waitForTimeout(2000)
    
    // Verify game started (pause button should be visible)
    const pauseButton = page.locator('button:has-text("Pause")')
    await expect(pauseButton).toBeVisible({ timeout: 5000 })
    
    // Test clicking pause button
    await pauseButton.click()
    
    // Verify pause worked - the pause button should now show "Resume"
    await expect(pauseButton).toHaveText('Resume', { timeout: 5000 })
    
    // Test clicking reset button
    const resetButton = page.locator('button:has-text("Reset")')
    await expect(resetButton).toBeVisible()
    await resetButton.click()
    
    // After reset, start button should be visible again
    await expect(startButton).toHaveText('Start', { timeout: 5000 })
    
    // Test clicking on other UI elements
    const audioToggle = page.locator('.audio-toggle')
    if (await audioToggle.isVisible()) {
      await audioToggle.click()
    }
    
    // Take screenshot for verification
    await page.screenshot({ path: 'test-ui-buttons.png' })
    
    console.log('All UI buttons working correctly!')
  })
})