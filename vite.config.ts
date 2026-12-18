import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

const defaultSiteUrl = 'https://flow.moedict.tw/'

function publicSiteMetadata(): Plugin {
  let configured = defaultSiteUrl
  return {
    name: 'public-site-metadata',
    configResolved(config) {
      configured = config.env.VITE_SITE_URL || defaultSiteUrl
    },
    transformIndexHtml() {
      const url = new URL(configured)
      if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.search ||
        url.hash ||
        url.username ||
        url.password
      ) {
        throw new Error('VITE_SITE_URL 必須是沒有登入資訊、查詢參數或片段的公開 HTTP(S) 網址')
      }
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: url.href } },
        { tag: 'meta', attrs: { property: 'og:url', content: url.href } },
      ]
    },
  }
}

export default defineConfig({
  plugins: [vue(), publicSiteMetadata()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
