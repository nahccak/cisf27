import { resolveIcon, resolveImage, partnerImages } from '../utils/helpers';
import { partnerCategoryGlob, partnersData as cmsPartners, getCmsData } from './cms';

import type { ImageMetadata } from '../types/astro';

export interface Partner {
	name: string;
	shortName: string;
	description?: string;
	logo: ImageMetadata;
	category: string;
	link: string;
}

export interface PartnerCategory {
	id: string;
	title: string;
	icon: ReturnType<typeof resolveIcon>;
	color: string;
}

const PARTNER_CATEGORY_ORDER: Record<string, number> = {
	organizzatore: 1,
	patrocinio: 2,
	contributo: 3,
	sponsor_premium: 4,
	sponsor_gold: 5,
	sponsor_silver: 6,
	sponsor_bronze: 7,
	sponsor_tecnico: 8,
	sponsor: 9,
	collaboration: 10,
	mobility: 11,
	sostenibilita: 12,
};

export function getPartnerCategories(locale?: string): PartnerCategory[] {
	return Object.entries(partnerCategoryGlob)
		.filter(([path]) => path.startsWith('./it/partner-categories/'))
		.map(([path, mod]) => {
			const base = mod.default;
			const id = base.id ?? crypto.randomUUID();
			if (!locale || locale === 'it') {
				return {
					id,
					title: base.label ?? id,
					icon: resolveIcon(base.icon),
					color: base.color ?? 'primary',
				};
			}
			const filename = path.split('/').pop();
			const localizedKey = `./${locale}/partner-categories/${filename}`;
			const localizedMod = partnerCategoryGlob[localizedKey]?.default;
			return {
				id,
				title: localizedMod?.label || base.label || id,
				icon: resolveIcon(base.icon),
				color: base.color ?? 'primary',
			};
		})
		.sort((a, b) => (PARTNER_CATEGORY_ORDER[a.id] ?? 99) - (PARTNER_CATEGORY_ORDER[b.id] ?? 99));
}

export function getPartners(locale?: string): Partner[] {
	const data = locale ? getCmsData(locale).partnersData : cmsPartners;
	const aisf: Partner = {
		name: data.organizzatore?.aisf?.name ?? '',
		shortName: data.organizzatore?.aisf?.shortName ?? '',
		description: data.organizzatore?.aisf?.description,
		logo: resolveImage(partnerImages, data.organizzatore?.aisf?.image),
		category: data.organizzatore?.aisf?.category ?? '',
		link: data.organizzatore?.aisf?.link ?? '',
	};
	const aisfBolo: Partner = {
		name: data.organizzatore?.aisfBolo?.name ?? '',
		shortName: data.organizzatore?.aisfBolo?.shortName ?? '',
		logo: resolveImage(partnerImages, data.organizzatore?.aisfBolo?.image),
		category: data.organizzatore?.aisfBolo?.category ?? '',
		link: data.organizzatore?.aisfBolo?.link ?? '',
	};

	const partnersFromArray: Partner[] = (data.partners ?? []).map((p) => ({
		name: p.name ?? '',
		shortName: p.shortName ?? p.name ?? '',
		description: 'description' in p ? (p.description as string | undefined) : undefined,
		logo: resolveImage(partnerImages, p.image),
		category: p.category ?? '',
		link: p.link ?? '',
	}));

	return [aisf, aisfBolo, ...partnersFromArray];
}

export const partnerCategories: PartnerCategory[] = getPartnerCategories();
export const aisfPartner: Partner = getPartners()[0];
export const aisfBoloPartner: Partner = getPartners()[1];
export const partners: Partner[] = getPartners();
export const uniboPartner: Partner = partners.find((p) => p.link.includes('unibo.it'))!;
