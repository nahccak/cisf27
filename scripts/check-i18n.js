#!/usr/bin/env node
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT_DIR = resolve('.');
const CMS_DIR = join(ROOT_DIR, 'src', 'data', 'cms');
const BASE_LANG = 'it';
const BASE_DIR = join(CMS_DIR, BASE_LANG);
const IGNORED_CMS_DIRS = new Set([BASE_LANG, 'colors', 'icons']);
const CANONICAL_FILES = ['people.json', 'history.json'];

if (!existsSync(CMS_DIR)) {
	console.error(`Error: CMS directory not found at ${CMS_DIR}`);
	process.exit(1);
}

if (!existsSync(BASE_DIR)) {
	console.error(`Error: Base language directory not found at ${BASE_DIR}`);
	process.exit(1);
}

function getJsonFiles(dir, relativeTo = dir) {
	const results = [];
	const entries = readdirSync(dir, { withFileTypes: true });
	for (const entry of entries) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) {
			results.push(...getJsonFiles(fullPath, relativeTo));
		} else if (entry.isFile() && entry.name.endsWith('.json')) {
			const relPath = fullPath.slice(relativeTo.length + 1).replace(/\\/g, '/');
			results.push(relPath);
		}
	}
	return results.sort();
}

function parsePagesYmlI18n(pagesYmlPath) {
	const content = readFileSync(pagesYmlPath, 'utf8');
	const lines = content.split(/\r?\n/);
	let inI18n = false;
	let inLocales = false;
	let defaultLocale = null;
	const locales = [];

	for (const line of lines) {
		if (/^i18n:\s*$/.test(line)) {
			inI18n = true;
			continue;
		}
		if (inI18n && /^[a-zA-Z0-9_-]+:\s*/.test(line)) {
			break;
		}
		if (!inI18n) continue;

		const defaultMatch = line.match(/^\s{2}default:\s*(['"]?)([a-zA-Z0-9_-]+)\1\s*$/);
		if (defaultMatch) {
			defaultLocale = defaultMatch[2];
			inLocales = false;
			continue;
		}
		if (/^\s{2}locales:\s*$/.test(line)) {
			inLocales = true;
			continue;
		}
		if (inLocales) {
			const codeObjMatch = line.match(/^\s{4}-\s+code:\s*(['"]?)([a-zA-Z0-9_-]+)\1\s*$/);
			if (codeObjMatch) {
				locales.push(codeObjMatch[2]);
				continue;
			}
			const bareMatch = line.match(/^\s{4}-\s+(['"]?)([a-zA-Z0-9_-]+)\1\s*$/);
			if (bareMatch) {
				locales.push(bareMatch[2]);
			}
		}
	}

	return { defaultLocale, locales };
}

function compareStructure(baseVal, targetVal, keyPath, report) {
	if (Array.isArray(baseVal)) {
		if (!Array.isArray(targetVal)) {
			if (targetVal !== null && typeof targetVal === 'object') {
				report.errors.push(
					`Legacy indexed object or non-array at "${keyPath || '(root)'}" (expected native Array)`
				);
			} else {
				report.errors.push(
					`Type mismatch at "${keyPath || '(root)'}" (expected Array, got ${typeof targetVal})`
				);
			}
			return;
		}
		if (baseVal.length !== targetVal.length) {
			report.errors.push(
				`Array length mismatch at "${keyPath || '(root)'}" (${BASE_LANG}: ${baseVal.length}, target: ${targetVal.length})`
			);
		}
		const count = Math.min(baseVal.length, targetVal.length);
		for (let i = 0; i < count; i++) {
			compareStructure(baseVal[i], targetVal[i], `${keyPath}[${i}]`, report);
		}
		return;
	}

	if (baseVal !== null && typeof baseVal === 'object') {
		if (targetVal === null || typeof targetVal !== 'object' || Array.isArray(targetVal)) {
			report.errors.push(`Type mismatch at "${keyPath || '(root)'}" (expected Object)`);
			return;
		}
		for (const key of Object.keys(baseVal)) {
			const nextPath = keyPath ? `${keyPath}.${key}` : key;
			if (!(key in targetVal)) {
				report.missing.push(nextPath);
				continue;
			}
			if (key === 'id' && targetVal[key] !== baseVal[key]) {
				report.idMismatches.push(
					`${nextPath} (base: "${baseVal[key]}", translated: "${targetVal[key]}")`
				);
			}
			compareStructure(baseVal[key], targetVal[key], nextPath, report);
		}
		for (const key of Object.keys(targetVal)) {
			if (!(key in baseVal)) {
				const nextPath = keyPath ? `${keyPath}.${key}` : key;
				report.extra.push(nextPath);
			}
		}
		return;
	}

	if (typeof baseVal !== typeof targetVal) {
		report.errors.push(
			`Primitive type mismatch at "${keyPath || '(root)'}" (expected ${typeof baseVal}, got ${targetVal === null ? 'null' : typeof targetVal})`
		);
	}
	report.checkedLeaves++;
}

let totalErrors = 0;
let totalCheckedKeys = 0;

console.log(`\n🔍 Checking PagesCMS native i18n catalogs (Base: ${BASE_LANG})...\n`);

// 1. Validate canonical shared JSON files
for (const canonicalFile of CANONICAL_FILES) {
	const fullPath = join(CMS_DIR, canonicalFile);
	if (!existsSync(fullPath)) {
		console.error(`❌ [cms/${canonicalFile}] Missing canonical catalog!`);
		totalErrors++;
		continue;
	}
	try {
		const parsed = JSON.parse(readFileSync(fullPath, 'utf8'));
		if (!Array.isArray(parsed)) {
			console.error(`❌ [cms/${canonicalFile}] Expected top-level JSON array.`);
			totalErrors++;
			continue;
		}
		console.log(
			`ℹ️  [${canonicalFile.replace('.json', '')}] Canonical catalog (${parsed.length} items)`
		);
	} catch (err) {
		console.error(`❌ [cms/${canonicalFile}] Invalid JSON:`, err.message);
		totalErrors++;
	}
}

// 2. Read configured languages & verify sync with .pages.yml
let configuredLangs = [];
const langConfigPath = join(ROOT_DIR, 'src', 'config', 'languages.json');
if (existsSync(langConfigPath)) {
	try {
		configuredLangs = JSON.parse(readFileSync(langConfigPath, 'utf8')).map((l) => l.code);
	} catch (err) {
		console.error('❌ Could not parse src/config/languages.json:', err.message);
		totalErrors++;
	}
}

const pagesYmlPath = join(ROOT_DIR, '.pages.yml');
if (!existsSync(pagesYmlPath)) {
	console.error('❌ Missing .pages.yml configuration file!');
	totalErrors++;
} else {
	const pagesI18n = parsePagesYmlI18n(pagesYmlPath);
	if (pagesI18n.defaultLocale !== BASE_LANG) {
		console.error(
			`❌ [.pages.yml] Expected i18n.default="${BASE_LANG}", found "${pagesI18n.defaultLocale}"`
		);
		totalErrors++;
	}
	for (const code of configuredLangs) {
		if (!pagesI18n.locales.includes(code)) {
			console.error(
				`❌ [.pages.yml] Language "${code}" from src/config/languages.json is missing in .pages.yml i18n.locales`
			);
			totalErrors++;
		}
	}
}

// 3. Discover target languages in src/data/cms/
const TARGET_LANGS = Array.from(
	new Set([
		...configuredLangs.filter((l) => l !== BASE_LANG),
		...readdirSync(CMS_DIR, { withFileTypes: true })
			.filter((dirent) => dirent.isDirectory() && !IGNORED_CMS_DIRS.has(dirent.name))
			.map((dirent) => dirent.name)
			.filter((dir) => {
				const dirPath = join(CMS_DIR, dir);
				return (
					existsSync(join(dirPath, 'conference.json')) && existsSync(join(dirPath, 'home.json'))
				);
			}),
	])
);

const baseFiles = getJsonFiles(BASE_DIR);

for (const file of baseFiles) {
	const component = file.replace('.json', '');
	const basePath = join(BASE_DIR, file);

	let baseData;
	try {
		baseData = JSON.parse(readFileSync(basePath, 'utf8'));
	} catch (err) {
		console.error(`❌ [${BASE_LANG}/${file}] Invalid JSON:`, err.message);
		totalErrors++;
		continue;
	}

	for (const targetLang of TARGET_LANGS) {
		const targetPath = join(CMS_DIR, targetLang, file);

		if (!existsSync(targetPath)) {
			console.error(`❌ [${targetLang}/${file}] Missing translation file!`);
			totalErrors++;
			continue;
		}

		let targetData;
		try {
			targetData = JSON.parse(readFileSync(targetPath, 'utf8'));
		} catch (err) {
			console.error(`❌ [${targetLang}/${file}] Invalid JSON:`, err.message);
			totalErrors++;
			continue;
		}

		const report = {
			missing: [],
			extra: [],
			idMismatches: [],
			errors: [],
			checkedLeaves: 0,
		};

		compareStructure(baseData, targetData, '', report);
		totalCheckedKeys += report.checkedLeaves;

		if (report.errors.length > 0) {
			console.error(`❌ [${targetLang}/${file}] Structural error(s):`);
			for (const e of report.errors) {
				console.error(`    * ${e}`);
			}
			totalErrors += report.errors.length;
		}

		if (report.missing.length > 0) {
			console.error(`⚠️  [${targetLang}/${file}] Missing ${report.missing.length} key(s):`);
			for (const k of report.missing.slice(0, 10)) {
				console.error(`    - ${k}`);
			}
			if (report.missing.length > 10) {
				console.error(`    ... and ${report.missing.length - 10} more`);
			}
			totalErrors += report.missing.length;
		}

		if (report.extra.length > 0) {
			console.warn(
				`ℹ️  [${targetLang}/${file}] Extraneous ${report.extra.length} key(s) not in base:`
			);
			for (const k of report.extra.slice(0, 5)) {
				console.warn(`    + ${k}`);
			}
		}

		if (report.idMismatches.length > 0) {
			console.error(`❌ [${targetLang}/${file}] Structural ID(s) modified in translation:`);
			for (const m of report.idMismatches) {
				console.error(`    * ${m}`);
			}
			totalErrors += report.idMismatches.length;
		}

		if (
			report.errors.length === 0 &&
			report.missing.length === 0 &&
			report.extra.length === 0 &&
			report.idMismatches.length === 0
		) {
			console.log(
				`✅ [${component}] ${BASE_LANG} ↔ ${targetLang} (${report.checkedLeaves} fields in sync)`
			);
		}
	}
}

const baseFileSet = new Set(baseFiles);
for (const targetLang of TARGET_LANGS) {
	const targetLangDir = join(CMS_DIR, targetLang);
	if (!existsSync(targetLangDir)) continue;
	const targetFiles = getJsonFiles(targetLangDir);
	for (const tf of targetFiles) {
		if (!baseFileSet.has(tf)) {
			console.error(
				`❌ [${targetLang}/${tf}] Orphaned translation file not present in ${BASE_LANG}/!`
			);
			totalErrors++;
		}
	}
}

console.log('\n----------------------------------------');
if (totalErrors > 0) {
	console.error(`❌ i18n validation failed with ${totalErrors} issue(s).\n`);
	process.exit(1);
} else {
	console.log(
		`✨ All ${baseFiles.length} localized catalogs verified successfully (${totalCheckedKeys} fields checked).\n`
	);
	process.exit(0);
}
