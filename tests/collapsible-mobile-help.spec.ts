import { test, expect } from '@playwright/test'

test.describe('Collapsible Mobile Help', () => {
  test('should show collapsible help panel at top on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Mobile controls info should be visible at top
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    await expect(mobileControlsInfo).toBeVisible()
    
    // Check if toggle button is visible
    const toggleButton = page.locator('.mobile-help-toggle')
    await expect(toggleButton).toBeVisible()
    await expect(toggleButton).toContainText('Controls')
    
    // Initially, help content should be hidden (collapsed)
    const helpContent = page.locator('.mobile-help-content')
    await expect(helpContent).toBeHidden()
    
    // Click to expand
    await toggleButton.click()
    await page.waitForTimeout(500) // Wait for animation
    
    // Help content should now be visible
    await expect(helpContent).toBeVisible()
    
    // Should contain touch controls and gestures sections
    await expect(helpContent).toContainText('Touch Controls')
    await expect(helpContent).toContainText('Gestures')
    
    // Check for arrow symbols
    await expect(helpContent).toContainText('←')
    await expect(helpContent).toContainText('→')
    await expect(helpContent).toContainText('↑')
    await expect(helpContent).toContainText('↓')
    
    // Click to collapse
    await toggleButton.click()
    await page.waitForTimeout(500) // Wait for animation
    
    // Help content should be hidden again
    await expect(helpContent).toBeHidden()
    
    // Take screenshot
    await page.screenshot({ path: 'test-collapsible-mobile-help.png' })
    
    console.log('Collapsible mobile help working correctly!')
  })

  test('should position correctly and not interfere with game', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Start game
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(2000)
    
    // Mobile help should be positioned at top right
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    const helpBox = await mobileControlsInfo.boundingBox()
    
    expect(helpBox).toBeTruthy()
    if (helpBox) {
      // Should be in top area
      expect(helpBox.y).toBeLessThan(200)
      // Should be on right side
      expect(helpBox.x).toBeGreaterThan(200)
      // Should not overflow screen
      expect(helpBox.x + helpBox.width).toBeLessThanOrEqual(375)
    }
    
    // Expand help and check it doesn't block game controls
    const toggleButton = page.locator('.mobile-help-toggle')
    await toggleButton.click()
    await page.waitForTimeout(500)
    
    // Game controls should still be accessible
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible()
    
    // Score panel should still be accessible
    const scorePanel = page.locator('.score-panel')
    await expect(scorePanel).toBeVisible()
    
    // Touch control buttons should still work
    const testButton = page.locator('[data-action="test"]')
    await expect(testButton).toBeVisible()
    
    console.log('Mobile help positioning working correctly!')
  })

  test('should hide mobile help on desktop', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Mobile controls info should be hidden
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    await expect(mobileControlsInfo).toBeHidden()
    
    // Desktop controls info should be visible
    const desktopControlsInfo = page.locator('.controls-info')
    await expect(desktopControlsInfo).toBeVisible()
    
    console.log('Desktop controls display working correctly!')
  })
})