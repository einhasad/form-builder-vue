import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'
import { resolve } from 'node:path'

export default defineConfig({
  publicDir: false,
  plugins: [
    dts({
      include: ['src/testing.ts'],
      compilerOptions: { declarationMap: false },
    }),
  ],
  build: {
    emptyOutDir: false,
    lib: {
      entry: { testing: resolve(__dirname, 'src/testing.ts') },
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      external: ['@playwright/test'],
    },
  },
})
