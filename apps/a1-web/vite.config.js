import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import postcssGlobalData from '@csstools/postcss-global-data'
import postcssCustomMedia from 'postcss-custom-media'
import { BLOG_POSTS } from './src/pages/blogPosts.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '../..')

const isAnthropicSdkBrowserExternalizationWarning = (warning) => {
  const message = typeof warning === 'string' ? warning : warning?.message ?? ''
  const plugin = typeof warning === 'string' ? undefined : warning?.plugin

  return (
    (!plugin || plugin === 'rolldown:vite-resolve') &&
    message.includes('has been externalized for browser compatibility') &&
    message.includes('@anthropic-ai/sdk/') &&
    /Module "node:(?:fs|path)"/.test(message)
  )
}

// Match Netlify's isolated preview response locally, including opaque-origin
// module fetches. Public build assets carry no credentials.
const previewPolicy = "sandbox allow-scripts; base-uri 'none'; object-src 'none'; frame-ancestors 'self'"
function previewMiddleware(server) {
  server.middlewares.use((request, response, next) => {
    if (/^\/(preview\/|json-preview\.html)/.test(request.url || '')) {
      if (request.url.startsWith('/json-preview.html')) response.setHeader('Content-Security-Policy', previewPolicy)
      response.setHeader('Referrer-Policy', 'no-referrer')
      response.setHeader('Cache-Control', 'no-store')
      if (request.url.startsWith('/preview/')) request.url = '/preview.html'
    }
    next()
  })
}

// Emit a crawler-readable shell for articles that opt into individual share metadata.
// The app still owns routing and renders the same article after hydration.
function articleShareMetadata() {
  return {
    name: 'a1-article-share-metadata',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const shell = bundle['index.html']
      if (!shell || shell.type !== 'asset') return
      const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      for (const post of BLOG_POSTS.filter(item => item.shareMetadata)) {
        const title = escape(`${post.title} — A1 Design System`)
        const description = escape(post.description)
        const html = String(shell.source)
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${description}">`)
          .replace('</head>', `  <meta property="og:type" content="article">\n  <meta property="og:title" content="${title}">\n  <meta property="og:description" content="${description}">\n  <meta property="og:url" content="https://a1design.app/blog/${post.slug}">\n  <meta name="twitter:card" content="summary">\n  </head>`)
        this.emitFile({ type: 'asset', fileName: `blog/${post.slug}/index.html`, source: html })
      }
    },
  }
}

export default {
  plugins: [articleShareMetadata(), { name: 'a1-json-preview', configureServer: previewMiddleware, configurePreviewServer: previewMiddleware }],
  preview: { cors: { origin: '*' } },
  esbuild: {
    jsxImportSource: 'react'
  },
  resolve: {
    alias: [
      {
        find: /^@gtivr4\/a1-design-system-react\/(.+)$/,
        replacement: resolve(repoRoot, 'packages/react/src/$1')
      },
      {
        find: '@gtivr4/a1-design-system-react',
        replacement: resolve(repoRoot, 'packages/react/src/index.js')
      }
    ]
  },
  server: {
    cors: { origin: '*' },
    fs: {
      allow: [repoRoot]
    }
  },
  css: {
    postcss: {
      plugins: [
        postcssGlobalData({
          files: [resolve(repoRoot, 'build/css/breakpoints.css')]
        }),
        postcssCustomMedia()
      ]
    }
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), jsonPreview: resolve(__dirname, 'json-preview.html'), previewHost: resolve(__dirname, 'preview.html') },
      onwarn(warning, defaultHandler) {
        if (isAnthropicSdkBrowserExternalizationWarning(warning)) {
          return
        }

        defaultHandler(warning)
      }
    }
  }
}
