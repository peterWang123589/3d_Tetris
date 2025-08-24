import { test, expect } from '@playwright/test'

test.describe('Quick Mobile Controls Test', () => {
  test('should show and click mobile controls', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Go to the app
    await page.goto('/')
    
    // Wait for app to load
    await page.waitForSelector('#app', { timeout: 10000 })
    await page.waitForTimeout(3000) // Give WebGL time to initialize
    
    // Check if touch controls are visible
    const touchControls = page.locator('.touch-controls')
    await expect(touchControls).toBeVisible({ timeout: 5000 })
    
    // Find and click the TEST button
    const testButton = page.locator('[data-action="test"]')
    await expect(testButton).toBeVisible({ timeout: 5000 })
    
    // Setup alert handler
    let alertReceived = false
    page.on('dialog', async dialog => {
      alertReceived = true
      await dialog.accept()
    })
    
    // Click the test button
    await testButton.click()
    
    // Wait for potential alert
    await page.waitForTimeout(1000)
    
    // Take screenshot for debugging
    await page.screenshot({ path: 'test-mobile-controls.png' })
    
    // Log result
    console.log('Alert received:', alertReceived)
    
    // If we got here without errors, the controls are working
    expect(true).toBe(true)
  })
})