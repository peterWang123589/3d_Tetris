import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  base: process.env.NODE_ENV === 'production' ? '/3d_Tetris/' : '/',
  server: {
    port: 3000,
    open: true,
    host: true, // Allow external connections for mobile testing
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // Disable for production
    minify: 'terser',
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate Three.js into its own chunk for better caching
          'three': ['three'],
          // Vendor chunk for other dependencies
          'vendor': ['vue', '@vue/shared']
        }
      }
    },
    target: ['es2018', 'chrome79', 'firefox67', 'safari12'], // Better mobile support
    chunkSizeWarningLimit: 1000,
    terserOptions: {
      compress: {
        // Remove console logs in production
        drop_console: true,
        drop_debugger: true,
        // Remove unused code
        dead_code: true,
        // Optimize for size
        pure_funcs: ['console.log', 'console.warn', 'console.info'],
      },
      mangle: {
        // Keep function names for better debugging if needed
        keep_fnames: false,
      }
    }
  },
  optimizeDeps: {
    include: ['three', 'vue'],
    // Force optimization of Three.js for better mobile performance
    force: true,
  },
  // PWA and mobile optimization
  esbuild: {
    // Drop console and debugger in production
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
  // Mobile testing configuration
  preview: {
    port: 3000,
    host: true
  }
})