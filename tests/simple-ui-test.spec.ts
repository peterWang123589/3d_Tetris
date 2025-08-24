import { test, expect } from '@playwright/test'

test.describe('Simple UI Click Test', () => {
  test('should click UI buttons without canvas interference', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000) 
    
    console.log('App loaded successfully')
    
    // Test 1: Click on score panel (should not cause errors)
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    await scorePanel.click()
    console.log('Score panel clicked successfully')
    
    // Test 2: Click start button (should work)
    const startButton = page.locator('button:has-text("Start")')
    await expect(startButton).toBeVisible()
    await startButton.click()
    console.log('Start button clicked successfully')
    
    // Wait a moment for game to start
    await page.waitForTimeout(2000)
    
    // Test 3: Click reset button (should work)
    const resetButton = page.locator('button:has-text("Reset")')
    await expect(resetButton).toBeVisible()
    await resetButton.click()
    console.log('Reset button clicked successfully')
    
    // Test 4: Click audio toggle (should work)
    const audioToggle = page.locator('.audio-toggle')
    if (await audioToggle.isVisible()) {
      await audioToggle.click()
      console.log('Audio toggle clicked successfully')
    }
    
    // Test 5: Click TEST button on touch controls
    const testButton = page.locator('[data-action="test"]')
    await expect(testButton).toBeVisible()
    
    // Handle alert
    let alertReceived = false
    page.on('dialog', async dialog => {
      alertReceived = true
      console.log('Alert received:', dialog.message())
      await dialog.accept()
    })
    
    await testButton.click()
    await page.waitForTimeout(1000)
    
    console.log('TEST button alert received:', alertReceived)
    
    // Take final screenshot
    await page.screenshot({ path: 'test-simple-ui.png' })
    
    // If we got here, all buttons worked without canvas interference
    console.log('All UI buttons working correctly without canvas interference!')
    expect(alertReceived).toBe(true)
  })
})