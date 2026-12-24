import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { rehypePlugins, remarkPlugins } from './src/lib/markdown.ts';

// GitHub Pages serves the site under /GRAD/mpsp/, Vercel serves it at the root.
const vercel = !!process.env.VERCEL;
export default defineConfig({
  site: vercel ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'example.vercel.app'}` : 'https://harshita-bose.github.io',
  base: process.env.BASE_PATH ?? (vercel ? '/' : '/GRAD/mpsp'),
  trailingSlash: 'always',
  markdown: { processor: unified({ remarkPlugins, rehypePlugins: rehypePlugins as never, smartypants: false }) },
  integrations: [mdx(), react()],
  prefetch: true,
  vite: { plugins: [tailwindcss()] },
});
