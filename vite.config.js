import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 0,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } },
  },
  plugins: [{
    name: 'version-offline-cache',
    apply: 'build',
    async closeBundle() {
      const html=await readFile('dist/index.html');
      const sw=await readFile('dist/sw.js','utf8');
      const hash=createHash('sha256').update(html).update(sw).digest('hex').slice(0,12);
      await writeFile('dist/sw.js',sw.replace('home-simulator-shell-v1','home-simulator-shell-'+hash));
    },
  }],
});
