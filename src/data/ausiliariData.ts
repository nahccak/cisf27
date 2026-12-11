export interface SelectOption {
	value: string;
	label: string;
}

/** Ruoli disponibili per gli ausiliari CISF27 */
export const AUSILIARI_ROLI_OPTIONS: readonly SelectOption[] = [
	{ value: 'accoglienza', label: 'Accoglienza e accreditamento' },
	{ value: 'logistica', label: 'Logistica e montaggio' },
	{ value: 'assistenza_tecnica', label: 'Assistenza tecnica (audio/video)' },
	{ value: 'sorveglianza_sedi', label: 'Sorveglianza delle sedi' },
	{ value: 'supporto_conferenze', label: 'Supporto durante le conferenze/talk' },
	{ value: 'ospitalita_pranzi', label: 'Ospitalità e gestione pranzi' },
	{ value: 'comunicazione_social', label: 'Comunicazione e social media on-site' },
	{ value: 'qualsiasi_disponibile', label: 'Qualsiasi ruolo disponibile' },
] as const;

/** Tipologie di supporto */
export const SUPPORT_TIPOLOGIA_OPTIONS: readonly SelectOption[] = [
	{ value: 'full_event', label: 'Intero evento (19–23 aprile)' },
	{ value: 'partial_setup', label: 'Solo fase di montaggio/setup (17–18 aprile)' },
	{ value: 'partial_during', label: "Solo durante l'evento (19–23 aprile)" },
	{ value: 'partial_cleanup', label: 'Solo fase di smontaggio/post-evento (24 aprile)' },
	{ value: 'any_available', label: 'Qualsiasi giorno disponibile' },
] as const;

export interface StepMeta {
	index: number;
	number: number;
	shortLabel: string;
	fullLabel: string;
}

export const AUSILIARI_STEPS: readonly StepMeta[] = [
	{ index: 0, number: 1, shortLabel: 'Dati personali', fullLabel: 'Dati personali' },
	{ index: 1, number: 2, shortLabel: 'Ruolo e disponibilità', fullLabel: 'Ruolo e disponibilità' },
	{ index: 2, number: 3, shortLabel: 'Riepilogo & Invio', fullLabel: 'Riepilogo & Invio' },
] as const;
