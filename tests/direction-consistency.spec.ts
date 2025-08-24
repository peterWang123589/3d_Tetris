import { test, expect } from '@playwright/test'

test.describe('Direction Consistency', () => {
  test('should show consistent direction indicators on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Start the game to show direction arrows
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(2000)
    
    // Check touch controls info shows arrows
    const mobileControlsInfo = page.locator('.mobile-controls-info')
    await expect(mobileControlsInfo).toBeVisible()
    
    // Should contain arrow symbols, not WASD
    await expect(mobileControlsInfo).toContainText('←')
    await expect(mobileControlsInfo).toContainText('→')
    await expect(mobileControlsInfo).toContainText('↑')
    await expect(mobileControlsInfo).toContainText('↓')
    
    // Should NOT contain WASD letters
    await expect(mobileControlsInfo).not.toContainText('A')
    await expect(mobileControlsInfo).not.toContainText('D')
    await expect(mobileControlsInfo).not.toContainText('W')
    await expect(mobileControlsInfo).not.toContainText('S')
    
    // Check touch control buttons show arrows
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible()
    
    await expect(page.locator('[data-action="move-left"]')).toContainText('←')
    await expect(page.locator('[data-action="move-right"]')).toContainText('→')
    await expect(page.locator('[data-action="move-forward"]')).toContainText('↑')
    await expect(page.locator('[data-action="move-backward"]')).toContainText('↓')
    
    // Take screenshot to verify consistency
    await page.screenshot({ path: 'test-direction-consistency-mobile.png' })
    
    console.log('Mobile direction consistency verified!')
  })

  test('should show WASD on desktop', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Start the game to show direction arrows
    const startButton = page.locator('button:has-text("Start")')
    await startButton.click()
    await page.waitForTimeout(2000)
    
    // Check keyboard controls info shows WASD
    const keyboardControlsInfo = page.locator('.controls-info')
    await expect(keyboardControlsInfo).toBeVisible()
    
    // Should contain WASD references (in text form like "A" "D" - Move Left/Right)
    await expect(keyboardControlsInfo).toContainText('A')
    await expect(keyboardControlsInfo).toContainText('D')
    await expect(keyboardControlsInfo).toContainText('W')
    await expect(keyboardControlsInfo).toContainText('S')
    
    // Touch controls should be hidden
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeHidden()
    
    // Take screenshot 
    await page.screenshot({ path: 'test-direction-consistency-desktop.png' })
    
    console.log('Desktop direction consistency verified!')
  })
})