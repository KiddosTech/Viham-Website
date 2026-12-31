import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const backendTarget = process.env.VITE_BACKEND_TARGET || 'http://127.0.0.1:3009'

function panelRootRewritePlugin(): Plugin {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    const rawUrl = req.url || '/'
    const [pathname, query] = rawUrl.split('?')
    const isInternal =
      pathname.startsWith('/@') ||
      pathname.startsWith('/src/') ||
      pathname.startsWith('/node_modules/') ||
      pathname.startsWith('/api/') ||
      pathname.startsWith('/uploads/') ||
      pathname.startsWith('/assets/')
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(pathname)

    if (!isInternal && (pathname === '/' || pathname === '/index.html' || !hasExtension)) {
      req.url = query ? `/panel.html?${query}` : '/panel.html'
    }
    next()
  }

  return {
    name: 'aviham-panel-root-rewrite',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

export default defineConfig({
  plugins: [panelRootRewritePlugin(), vue(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3009,
    strictPort: false,
    open: false,
    proxy: {
      '/api': { target: backendTarget, changeOrigin: true },
      '/uploads': { target: backendTarget, changeOrigin: true },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3009,
  },
  build: {
    outDir: 'dist-panel',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        panel: resolve(__dirname, 'panel.html'),
      },
    },
  },
})
