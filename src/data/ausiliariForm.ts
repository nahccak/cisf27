import { FASCE_DISP, GIORNI_DISP } from './ausiliariData';

export const AUSILIARI_DRAFT_STORAGE_KEY = 'cisf27_ausiliari_draft_v1';

export const AUSILIARI_SCRIPT_URL =
	(import.meta.env.PUBLIC_AUSILIARI_SCRIPT_URL as string | undefined) ||
	(import.meta.env.PUBLIC_REGISTRATION_SCRIPT_URL as string | undefined);

export const MOTIVATION_MAX_LENGTH = 600;
export const CF_REGEX = /^[A-Za-z]{6}[0-9]{2}[ABCDEHLMPRST][0-9a-zA-Z][0-9]{3}[A-Z]$/i;

export interface AusiliariFormState {
	introCompleted: boolean;
	ruoloAccettato: boolean;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	badgeName: string;
	pronouns: string;
	gender: string;
	genderOther: string;
	codiceFiscale: string;
	cfAtipico: boolean;
	university: string;
	degreeCourse: string;
	studyLevel: string;
	city: string;
	aisfMember: string;
	aisfLc: string;
	dispTipo: string;
	slotDisp: Record<string, boolean>;
	vincoliDisp: string;
	extraPrimaDopo: string[];
	riunioniOnline: string;
	expEventi: string;
	expCisf: string;
	expDettagli: string;
	ruoliScelti: string[];
	competenzeScelte: string[];
	inglese: string;
	altreCompetenze: string;
	autoDisp: string;
	tipoMezzo: string;
	postiBagagliaio: string;
	anniPatente: string;
	assicurazioneTerzi: string;
	usoAuto: string[];
	patenteB: string;
	spostamentiBologna: string;
	dieta: string;
	allergie: string;
	limitazioniFisiche: string;
	contattoEmergenza: string;
	motivazione: string;
	privacyAccepted: boolean;
	veridicitaAccepted: boolean;
	impegnoAccepted: boolean;
	sicurezzaAccepted: boolean;
}

export interface AusiliariPayload {
	turnstileToken?: string;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	badgeName: string;
	pronouns: string;
	gender: string;
	genderOther: string;
	codiceFiscale: string;
	cfAtipico: boolean;
	university: string;
	degreeCourse: string;
	studyLevel: string;
	city: string;
	aisfMember: string;
	aisfLc: string;
	dispTipo: string;
	slotDisp: Record<string, boolean>;
	vincoliDisp: string;
	extraPrimaDopo: string[];
	riunioniOnline: string;
	expEventi: string;
	expCisf: string;
	expDettagli: string;
	ruoliScelti: string[];
	competenzeScelte: string[];
	inglese: string;
	altreCompetenze: string;
	autoDisp: string;
	tipoMezzo: string;
	postiBagagliaio: string;
	anniPatente: string;
	assicurazioneTerzi: string;
	usoAuto: string[];
	patenteB: string;
	spostamentiBologna: string;
	dieta: string;
	allergie: string;
	limitazioniFisiche: string;
	contattoEmergenza: string;
	motivazione: string;
	motivazioneCompleta: string;
	privacyAccepted: boolean;
	veridicitaAccepted: boolean;
	impegnoAccepted: boolean;
	sicurezzaAccepted: boolean;
}

export interface AusiliariSubmissionResult {
	ok: boolean;
	message?: string;
	error?: string;
}

export function createEmptyAusiliariState(): AusiliariFormState {
	return {
		introCompleted: false,
		ruoloAccettato: false,
		firstName: '',
		lastName: '',
		email: '',
		phone: '',
		badgeName: '',
		pronouns: '',
		gender: '',
		genderOther: '',
		codiceFiscale: '',
		cfAtipico: false,
		university: '',
		degreeCourse: '',
		studyLevel: '',
		city: '',
		aisfMember: '',
		aisfLc: '',
		dispTipo: '',
		slotDisp: {},
		vincoliDisp: '',
		extraPrimaDopo: [],
		riunioniOnline: '',
		expEventi: '',
		expCisf: '',
		expDettagli: '',
		ruoliScelti: [],
		competenzeScelte: [],
		inglese: '',
		altreCompetenze: '',
		autoDisp: '',
		tipoMezzo: '',
		postiBagagliaio: '',
		anniPatente: '',
		assicurazioneTerzi: '',
		usoAuto: [],
		patenteB: '',
		spostamentiBologna: '',
		dieta: 'Onnivoro',
		allergie: '',
		limitazioniFisiche: '',
		contattoEmergenza: '',
		motivazione: '',
		privacyAccepted: false,
		veridicitaAccepted: false,
		impegnoAccepted: false,
		sicurezzaAccepted: false,
	};
}

export function isValidEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizeCodiceFiscale(cf: string): string {
	return cf.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidCodiceFiscale(cf: string): boolean {
	return CF_REGEX.test(normalizeCodiceFiscale(cf));
}

export function buildMotivazioneCompleta(state: AusiliariFormState): string {
	const extraNotes: string[] = [];
	if (state.motivazione.trim()) extraNotes.push(state.motivazione.trim());
	if (state.ruoliScelti.length > 0) extraNotes.push(`Ruoli: ${state.ruoliScelti.join(', ')}`);
	if (state.competenzeScelte.length > 0) {
		extraNotes.push(`Competenze: ${state.competenzeScelte.join(', ')}`);
	}
	if (state.dispTipo === 'parziale') {
		const attivi = GIORNI_DISP.flatMap((g) =>
			FASCE_DISP.filter((f) => state.slotDisp[`${g}__${f}`]).map((f) => `${g} ${f}`)
		);
		if (attivi.length > 0) extraNotes.push(`Fasce parziali: ${attivi.join(', ')}`);
		if (state.vincoliDisp.trim()) extraNotes.push(`Vincoli: ${state.vincoliDisp.trim()}`);
	}
	if (state.autoDisp && state.autoDisp !== 'no') {
		const autoInfo = [
			state.tipoMezzo,
			state.postiBagagliaio,
			state.usoAuto.length > 0 ? state.usoAuto.join('/') : '',
		]
			.filter(Boolean)
			.join(', ');
		extraNotes.push(`Auto: ${state.autoDisp}${autoInfo ? ` (${autoInfo})` : ''}`);
	}
	if (state.contattoEmergenza.trim()) {
		extraNotes.push(`Emergenza: ${state.contattoEmergenza.trim()}`);
	}
	return extraNotes.join(' | ').slice(0, 600);
}

export function buildAusiliariPayload(
	state: AusiliariFormState,
	turnstileToken?: string
): AusiliariPayload {
	const normalizedCf = normalizeCodiceFiscale(state.codiceFiscale);
	return {
		turnstileToken: turnstileToken || undefined,
		firstName: state.firstName.trim(),
		lastName: state.lastName.trim(),
		email: state.email.trim(),
		phone: state.phone.trim(),
		badgeName: state.badgeName.trim(),
		pronouns: state.pronouns.trim(),
		gender: state.gender,
		genderOther: state.genderOther.trim(),
		codiceFiscale: state.cfAtipico ? '' : normalizedCf,
		cfAtipico: state.cfAtipico,
		university: state.university.trim(),
		degreeCourse: state.degreeCourse.trim(),
		studyLevel: state.studyLevel,
		city: state.city.trim(),
		aisfMember: state.aisfMember,
		aisfLc: state.aisfMember === 'si' ? state.aisfLc.trim() : '',
		dispTipo: state.dispTipo,
		slotDisp: { ...state.slotDisp },
		vincoliDisp: state.vincoliDisp.trim(),
		extraPrimaDopo: [...state.extraPrimaDopo],
		riunioniOnline: state.riunioniOnline,
		expEventi: state.expEventi,
		expCisf: state.expCisf,
		expDettagli: state.expDettagli.trim(),
		ruoliScelti: [...state.ruoliScelti],
		competenzeScelte: [...state.competenzeScelte],
		inglese: state.inglese,
		altreCompetenze: state.altreCompetenze.trim(),
		autoDisp: state.autoDisp,
		tipoMezzo: state.tipoMezzo,
		postiBagagliaio: state.postiBagagliaio.trim(),
		anniPatente: state.anniPatente.trim(),
		assicurazioneTerzi: state.assicurazioneTerzi,
		usoAuto: [...state.usoAuto],
		patenteB: state.patenteB,
		spostamentiBologna: state.spostamentiBologna,
		dieta: state.dieta,
		allergie: state.allergie.trim(),
		limitazioniFisiche: state.limitazioniFisiche.trim(),
		contattoEmergenza: state.contattoEmergenza.trim(),
		motivazione: state.motivazione.trim(),
		motivazioneCompleta: buildMotivazioneCompleta(state),
		privacyAccepted: state.privacyAccepted,
		veridicitaAccepted: state.veridicitaAccepted,
		impegnoAccepted: state.impegnoAccepted,
		sicurezzaAccepted: state.sicurezzaAccepted,
	};
}

export function saveAusiliariDraft(state: AusiliariFormState): void {
	try {
		localStorage.setItem(AUSILIARI_DRAFT_STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Ignora errori di quota o storage non disponibile
	}
}

export function loadAusiliariDraft(): AusiliariFormState | null {
	try {
		const raw = localStorage.getItem(AUSILIARI_DRAFT_STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<AusiliariFormState>;
		const base = createEmptyAusiliariState();
		return {
			...base,
			...parsed,
			slotDisp: parsed.slotDisp ?? {},
			extraPrimaDopo: parsed.extraPrimaDopo ?? [],
			ruoliScelti: parsed.ruoliScelti ?? [],
			competenzeScelte: parsed.competenzeScelte ?? [],
			usoAuto: parsed.usoAuto ?? [],
		};
	} catch {
		return null;
	}
}

export function clearAusiliariDraft(): void {
	try {
		localStorage.removeItem(AUSILIARI_DRAFT_STORAGE_KEY);
	} catch {
		// Ignora errori di storage
	}
}

export async function submitAusiliariRegistration(
	payload: AusiliariPayload
): Promise<AusiliariSubmissionResult> {
	if (!AUSILIARI_SCRIPT_URL) {
		return {
			ok: false,
			error:
				'Endpoint di invio non configurato (PUBLIC_AUSILIARI_SCRIPT_URL o PUBLIC_REGISTRATION_SCRIPT_URL).',
		};
	}

	try {
		const response = await fetch(AUSILIARI_SCRIPT_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			return { ok: false, error: `Errore HTTP ${response.status}` };
		}

		const data = (await response.json()) as {
			status?: string;
			ok?: boolean;
			message?: string;
			error?: string;
		};

		if (data.status === 'ok' || data.ok === true) {
			return { ok: true, message: data.message };
		}

		return { ok: false, error: data.error || data.message || 'Errore durante la registrazione.' };
	} catch (err) {
		const msg = err instanceof Error ? err.message : String(err);
		return { ok: false, error: `Errore di rete: ${msg}` };
	}
}
