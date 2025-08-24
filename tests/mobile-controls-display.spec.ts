import { test, expect } from '@playwright/test'

test.describe('Mobile Controls Display', () => {
  test('should show mobile controls info instead of keyboard controls', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Desktop keyboard controls should be hidden on mobile
    const keyboardControls = page.locator('.controls-info')
    await expect(keyboardControls).toBeHidden()
    
    // Mobile touch controls info should be visible
    const mobileControls = page.locator('.mobile-controls-info')
    await expect(mobileControls).toBeVisible()
    
    // Check for touch control elements
    await expect(page.locator('.touch-icon').first()).toBeVisible()
    await expect(page.locator('.touch-control-btn').first()).toBeVisible()
    await expect(page.locator('.gesture-text').first()).toBeVisible()
    
    // Verify content shows touch/gesture instructions instead of keyboard
    await expect(mobileControls).toContainText('Touch Controls')
    await expect(mobileControls).toContainText('Gestures')
    await expect(mobileControls).toContainText('Drag Game Area')
    await expect(mobileControls).toContainText('Double Tap')
    await expect(mobileControls).toContainText('Swipe')
    
    // Should not contain keyboard references
    await expect(mobileControls).not.toContainText('WASD')
    await expect(mobileControls).not.toContainText('Mouse')
    await expect(mobileControls).not.toContainText('Space')
    
    // Take screenshot
    await page.screenshot({ path: 'test-mobile-controls-display.png' })
    
    console.log('Mobile controls display working correctly!')
  })

  test('should show keyboard controls on desktop', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Desktop keyboard controls should be visible
    const keyboardControls = page.locator('.controls-info')
    await expect(keyboardControls).toBeVisible()
    
    // Mobile touch controls info should be hidden
    const mobileControls = page.locator('.mobile-controls-info')
    await expect(mobileControls).toBeHidden()
    
    // Touch controls should be hidden on desktop
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeHidden()
    
    // Verify content shows keyboard instructions
    await expect(keyboardControls).toContainText('Game Controls')
    await expect(keyboardControls).toContainText('Camera Controls')
    await expect(keyboardControls).toContainText('WASD')
    await expect(keyboardControls).toContainText('Mouse')
    
    console.log('Desktop controls display working correctly!')
  })

  test('should adapt mobile controls info for small screens', async ({ page }) => {
    // Set very small mobile viewport
    await page.setViewportSize({ width: 320, height: 568 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000)
    
    // Mobile controls info should still be visible and properly scaled
    const mobileControls = page.locator('.mobile-controls-info')
    await expect(mobileControls).toBeVisible()
    
    // Check that the controls are properly sized for small screens
    const controlsBox = await mobileControls.boundingBox()
    expect(controlsBox).toBeTruthy()
    
    // Should not overflow the screen
    if (controlsBox) {
      expect(controlsBox.x + controlsBox.width).toBeLessThanOrEqual(320)
      expect(controlsBox.y).toBeGreaterThanOrEqual(0)
    }
    
    // Take screenshot for small screen
    await page.screenshot({ path: 'test-mobile-controls-small-screen.png' })
    
    console.log('Small screen mobile controls working correctly!')
  })
})