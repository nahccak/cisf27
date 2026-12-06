import { resolveIcon } from '../utils/helpers';
import { structureGlob, structureCategoryGlob, deepMerge } from './cms';

export type Structure = (typeof structureGlob)[string]['default'];

export interface StructureCategory {
	id: string;
	title: string;
	icon: ReturnType<typeof resolveIcon>;
	color: string;
}

const STRUCTURE_CATEGORY_ORDER: Record<string, number> = {
	universita: 1,
	alloggi: 2,
	laboratori: 3,
	pranzo_sociale: 4,
};

export function getStructureCategories(locale?: string): StructureCategory[] {
	return Object.entries(structureCategoryGlob)
		.filter(([path]) => path.startsWith('./it/structure-categories/'))
		.map(([path, mod]) => {
			const base = mod.default;
			const id = base.id ?? '';
			if (!locale || locale === 'it') {
				return {
					id,
					title: base.label ?? id,
					icon: resolveIcon(base.icon),
					color: base.color ?? 'primary',
				};
			}
			const filename = path.split('/').pop();
			const localizedKey = `./${locale}/structure-categories/${filename}`;
			const localizedMod = structureCategoryGlob[localizedKey]?.default;
			return {
				id,
				title: localizedMod?.label || base.label || id,
				icon: resolveIcon(base.icon),
				color: base.color ?? 'primary',
			};
		})
		.sort(
			(a, b) => (STRUCTURE_CATEGORY_ORDER[a.id] ?? 99) - (STRUCTURE_CATEGORY_ORDER[b.id] ?? 99)
		);
}

export function getStructures(locale?: string): Structure[] {
	return Object.entries(structureGlob)
		.filter(([path]) => path.startsWith('./it/structures/'))
		.map(([path, mod]) => {
			const base = mod.default;
			if (!locale || locale === 'it') {
				return base;
			}

			const filename = path.split('/').pop();
			const localizedKey = `./${locale}/structures/${filename}`;
			const localizedMod = structureGlob[localizedKey]?.default;
			if (!localizedMod) {
				return base;
			}

			return deepMerge(base, localizedMod);
		});
}

export function getStructureById(id: string, locale?: string): Structure | undefined {
	return getStructures(locale).find((s) => s.id === id);
}

export const structures: Structure[] = getStructures();
export const structureCategories: StructureCategory[] = getStructureCategories();
