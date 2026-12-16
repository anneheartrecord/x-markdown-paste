import {copyFileSync} from 'node:fs'
const src = 'node_modules/markdown-it/'
copyFileSync(src + 'dist/browser/markdown-it.umd.min.js', 'extension/markdown-it.js')
copyFileSync(src + 'LICENSE', 'extension/markdown-it.LICENSE.txt')
