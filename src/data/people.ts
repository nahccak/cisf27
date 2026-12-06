import { committeeImages, resolveImage } from '../utils/helpers';
import { committeeRoleGlob, peopleJson, getCmsData } from './cms';

export interface Person {
	name: string;
	handle?: string;
	github?: string;
	bio?: string;
	role: string;
	roleId?: string;
	image?: ImageMetadata;
	roleDescription?: string;
	email?: string;
	phone?: string;
	isCommittee: boolean;
	isContact: boolean;
}

interface RoleInfo {
	label: string;
	description?: string;
}

export function getPeople(locale?: string): Person[] {
	const people = locale ? getCmsData(locale).people : peopleJson;

	// Build role lookup from localized people-roles
	const roleLookup: Record<string, RoleInfo> = {};
	for (const [path, mod] of Object.entries(committeeRoleGlob)) {
		if (!path.startsWith('./it/people-roles/')) continue;
		const base = mod.default;
		if (!base.id) continue;
		if (!locale || locale === 'it') {
			roleLookup[base.id] = {
				label: base.label ?? base.id,
				description: base.description,
			};
		} else {
			const filename = path.split('/').pop();
			const localizedKey = `./${locale}/people-roles/${filename}`;
			const localizedMod = committeeRoleGlob[localizedKey]?.default;
			roleLookup[base.id] = {
				label: localizedMod?.label || base.label || base.id,
				description: localizedMod?.description || base.description,
			};
		}
	}

	return (people ?? []).map((p) => {
		const roleKey = p.role ?? '';
		const roleInfo = roleLookup[roleKey];
		const rawPerson = p as Record<string, unknown>;
		const bioIt =
			typeof rawPerson.bio === 'string' && rawPerson.bio.trim() ? rawPerson.bio.trim() : undefined;
		const bioEn =
			typeof rawPerson.bioEn === 'string' && rawPerson.bioEn.trim()
				? rawPerson.bioEn.trim()
				: undefined;
		const localizedBio = locale && locale !== 'it' ? (bioEn ?? bioIt) : bioIt;

		return {
			name: p.name ?? '',
			handle:
				typeof rawPerson.handle === 'string' && rawPerson.handle.trim()
					? rawPerson.handle.trim()
					: undefined,
			github:
				typeof rawPerson.github === 'string' && rawPerson.github.trim()
					? rawPerson.github.trim()
					: undefined,
			bio: localizedBio,
			role: roleInfo?.label ?? roleKey,
			roleId: p.role,
			image: p.image ? resolveImage(committeeImages, p.image) : undefined,
			roleDescription: roleInfo?.description,
			email: p.email,
			phone: p.phone,
			isCommittee: p.isCommittee ?? false,
			isContact: p.isContact ?? false,
		};
	});
}

export function getCommitteePeople(locale?: string): Person[] {
	return getPeople(locale).filter((p) => p.isCommittee);
}

export function getContactPeople(locale?: string): Person[] {
	return getPeople(locale).filter((p) => p.isContact);
}

export const committeePeople: Person[] = getCommitteePeople();
export const contactPeople: Person[] = getContactPeople();
