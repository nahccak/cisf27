import type { SelectOption } from '../data/ausiliariData';

/** Chiave di storage per il bozza del modulo ausiliari */
export const AUSILIARI_DRAFT_STORAGE_KEY = 'cisf27_ausiliari_draft_v1';

/** URL dello script Apps Script per l'invio (legge da env) */
export const AUSILIARI_SCRIPT_URL = import.meta.env.PUBLIC_AUSILIARI_SCRIPT_URL as
	string | undefined;

/** Max dimensione motivazione in bytes (~5 MiB buffer UI) */
export const MOTIVATION_MAX_BYTES = 5 * 1024 * 1024;
export const MOTIVATION_UI_MAX_MB = 5;

// ─────────────────────── Types ───────────────────────

export interface AusiliariGateState {
	status: 'loading' | 'open' | 'closed' | 'error';
	message?: string;
}

export interface AusiliariDraft {
	// Step 1 — Dati personali
	firstName: string;
	lastName: string;
	email: string;
	codiceFiscale: string;
	cfAtipico: boolean;
	phone: string;

	// Step 2 — Ruolo e disponibilità
	ruolo: string;
	tipoSupporto: string;
	arrivoDa: string;
	partenzaA: string;
	motivazione: string;
}

export interface AusiliariPayload {
	turnstileToken?: string;

	firstName: string;
	lastName: string;
	email: string;
	codiceFiscale: string;
	cfAtipico: boolean;
	phone: string;
	ruolo: string;
	tipoSupporto: string;
	arrivoDa: string;
	partenzaA: string;
	motivazione: string;
	privacyAccepted: boolean;
	veridicitaAccepted: boolean;
}

export interface AusiliariSubmissionResult {
	ok: boolean;
	message?: string;
	error?: string;
}

// ─────────────────────── Helpers ───────────────────────

/** Controlla se un'email sembra valida (formato base) */
export function isValidEmail(email: string): boolean {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Controlla se un codice fiscale italiano è valido */
export function isValidCodiceFiscale(cf: string): boolean {
	// Formato base: 16 caratteri alfanumerici, last 2 must be letters
	const trimmed = cf.trim().toUpperCase();
	return /^[A-Z0-9]{16}$/.test(trimmed);
}

/** Normalizza il codice fiscale in uppercase */
export function normalizeCodiceFiscale(cf: string): string {
	return cf.trim().toUpperCase().replace(/\s/g, '');
}

/** Controlla se un URL è valido */
export function isValidHttpUrl(url: string): boolean {
	try {
		const parsed = new URL(url);
		return parsed.protocol === 'http:' || parsed.protocol === 'https:';
	} catch {
		return false;
	}
}

/** Converte un File in base64 (per eventuali allegati) */
export function encodeFileToBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.readAsDataURL(file);
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = (error) => reject(error);
	});
}

/** Formatta bytes in MB per display UI */
export function formatBytesToMB(bytes: number): string {
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─────────────────────── Submission ───────────────────────

/** Invia la candidatura ausiliari allo script backend */
export async function submitAusiliariRegistration(
	payload: AusiliariPayload
): Promise<AusiliariSubmissionResult> {
	const url = AUSILIARI_SCRIPT_URL;
	if (!url) {
		return { ok: false, error: 'AUSILIARI_SCRIPT_URL non configurata' };
	}

	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			return { ok: false, error: `Errore HTTP ${response.status}` };
		}

		const data = (await response.json()) as { status?: string; message?: string; error?: string };
		if (data.status === 'ok') {
			return { ok: true, message: data.message };
		}
		return { ok: false, error: data.error || data.message || 'Errore sconosciuto' };
	} catch (err) {
		return { ok: false, error: `Errore di rete: ${err}` };
	}
}

// ─────────────────────── Draft persistence ───────────────────────

/** Salva il draft in localStorage */
export function saveDraft(draft: AusiliariDraft): void {
	try {
		localStorage.setItem(AUSILIARI_DRAFT_STORAGE_KEY, JSON.stringify(draft));
	} catch {
		// silent fail — storage full or unavailable
	}
}

/** Carica il draft da localStorage */
export function loadDraft(): AusiliariDraft | null {
	try {
		const raw = localStorage.getItem(AUSILIARI_DRAFT_STORAGE_KEY);
		return raw ? (JSON.parse(raw) as AusiliariDraft) : null;
	} catch {
		return null;
	}
}

/** Rimuove il draft salvato */
export function clearDraft(): void {
	try {
		localStorage.removeItem(AUSILIARI_DRAFT_STORAGE_KEY);
	} catch {
		// silent fail
	}
}
