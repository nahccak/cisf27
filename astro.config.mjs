// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';
import fs from 'node:fs';
import path from 'node:path';

const currentTime = new Date();
const defaultLocale = 'it';

// 1. Read configured languages array
/** @type {Array<{ code: string, htmlLang?: string }>} */
const configuredLanguages = JSON.parse(
	fs.readFileSync(new URL('./src/config/languages.json', import.meta.url), 'utf8')
);

// 2. Auto-discover any additional language directories in src/data/cms/
const cmsDir = path.resolve('src/data/cms');
const ignoredCmsDirs = new Set([defaultLocale, 'colors', 'icons']);

const discoveredLocales = fs.existsSync(cmsDir)
	? fs
			.readdirSync(cmsDir, { withFileTypes: true })
			.filter((dirent) => dirent.isDirectory() && !ignoredCmsDirs.has(dirent.name))
			.map((dirent) => dirent.name)
			.filter((dir) => {
				const dirPath = path.join(cmsDir, dir);
				return (
					fs.existsSync(path.join(dirPath, 'conference.json')) &&
					fs.existsSync(path.join(dirPath, 'home.json'))
				);
			})
	: [];

const allLocales = Array.from(
	new Set([defaultLocale, ...configuredLanguages.map((l) => l.code), ...discoveredLocales])
);

const fallback = Object.fromEntries(
	allLocales.filter((locale) => locale !== defaultLocale).map((locale) => [locale, defaultLocale])
);

const sitemapLocales = Object.fromEntries(
	allLocales.map((code) => {
		const found = configuredLanguages.find((l) => l.code === code);
		return [code, found?.htmlLang || (code === 'it' ? 'it-IT' : code === 'en' ? 'en-GB' : code)];
	})
);

// https://astro.build/config
export default defineConfig({
	vite: {
		plugins: [tailwindcss()],
		optimizeDeps: {
			include: ['@lucide/svelte', 'sortablejs', 'katex'],
		},
	},
	site: 'https://ai-sf.it',
	base: '/cisf27',
	i18n: {
		defaultLocale,
		locales: allLocales,
		routing: {
			prefixDefaultLocale: false,
			fallbackType: 'rewrite',
		},
		// @ts-ignore - Dynamic locales fallback mapping
		fallback,
	},
	integrations: [
		sitemap({
			filter: (page) => !page.includes('/404'),
			i18n: {
				defaultLocale,
				locales: sitemapLocales,
			},
			serialize(item) {
				const itemURL = new URL(item.url);

				item.lastmod = currentTime.toISOString();
				// @ts-ignore
				item.changefreq = 'weekly';
				if (
					itemURL.pathname === '/cisf27' ||
					itemURL.pathname === '/cisf27/' ||
					itemURL.pathname === '/cisf27/en' ||
					itemURL.pathname === '/cisf27/en/'
				) {
					item.priority = 1.0;
				} else {
					item.priority = 0.8;
				}

				return item;
			},
		}),
		svelte(),
	],
	prefetch: true,
	output: 'static',
});
