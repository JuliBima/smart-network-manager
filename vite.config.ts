import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Two separate builds: renderer (main dashboard) and popover (menu bar panel)
// Run with: vite build --config vite.config.ts
// Both outputs land in dist/renderer and dist/popover respectively.

export default defineConfig(({ mode }) => {
  const isPopover = process.env.BUILD_TARGET === 'popover'

  return {
    plugins: [react()],
    root: isPopover ? 'src/popover' : 'src/renderer',
    base: './',
    resolve: {
      alias: {
        '@shared': path.resolve(__dirname, 'src/shared'),
        '@renderer': path.resolve(__dirname, 'src/renderer'),
      },
    },
    build: {
      outDir: isPopover
        ? path.resolve(__dirname, 'dist/popover')
        : path.resolve(__dirname, 'dist/renderer'),
      emptyOutDir: true,
    },
    server: {
      port: isPopover ? 5174 : 5173,
    },
  }
})
