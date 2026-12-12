export interface SelectOption {
	value: string;
	label: string;
}

export interface StepMeta {
	index: number;
	number: number;
	shortLabel: string;
	fullLabel: string;
}

export const AUSILIARI_STEPS: readonly StepMeta[] = [
	{ index: 0, number: 1, shortLabel: 'Ruolo & Quota', fullLabel: 'Il Ruolo & la Quota' },
	{ index: 1, number: 2, shortLabel: 'Dati & AISF', fullLabel: 'Dati Anagrafici & AISF' },
	{ index: 2, number: 3, shortLabel: 'Disponibilità', fullLabel: 'Disponibilità di Tempo' },
	{ index: 3, number: 4, shortLabel: 'Competenze', fullLabel: 'Competenze & Esperienze' },
	{ index: 4, number: 5, shortLabel: 'Mezzi & Safe', fullLabel: 'Mezzi, Logistica & Safe' },
	{ index: 5, number: 6, shortLabel: 'Riepilogo & Invio', fullLabel: 'Motivazione & Invio' },
] as const;

export const GENERI_OPTIONS: readonly string[] = [
	'Donna',
	'Uomo',
	'Non-binario',
	'Altro',
	'Preferisco non dirlo',
] as const;

export const LIVELLI_STUDIO_AUSILIARI_OPTIONS: readonly SelectOption[] = [
	{ value: 'Triennale', label: 'Triennale' },
	{ value: 'Magistrale', label: 'Magistrale' },
	{ value: 'Ciclo unico', label: 'Ciclo unico' },
	{ value: 'Dottorato', label: 'Dottorato' },
	{ value: 'Laureato/a / Altro', label: 'Laureatə / Altro' },
] as const;

export const GIORNI_DISP: readonly string[] = [
	'Lun 19',
	'Mar 20',
	'Mer 21',
	'Gio 22',
	'Ven 23',
] as const;

export const FASCE_DISP: readonly string[] = ['Mattina', 'Pomeriggio', 'Sera'] as const;

export const EXTRA_PRIMA_DOPO_OPTIONS: readonly string[] = [
	'Disponibile per allestimento nei giorni precedenti',
	'Disponibile per smontaggio a fine evento',
	'Disponibile a turni serali / notturni (evento sociale)',
	'Disponibile a turni molto presto la mattina (prima delle 7:30)',
] as const;

export const RIUNIONI_ONLINE_OPTIONS: readonly SelectOption[] = [
	{ value: 'settimanali', label: 'Sì, anche settimanali' },
	{ value: 'mensili', label: 'Sì, ma poche (mensili)' },
	{ value: 'finale', label: 'Solo una riunione finale' },
	{ value: 'no', label: 'No' },
] as const;

export const EXP_EVENTI_OPTIONS: readonly SelectOption[] = [
	{ value: 'no', label: 'Nessuna esperienza' },
	{ value: 'poca', label: 'Poca (1-2 eventi, piccoli)' },
	{ value: 'media', label: 'Media (più eventi o eventi medi)' },
	{ value: 'molta', label: 'Molta (eventi grandi / ruoli di responsabilità)' },
] as const;

export const EXP_CISF_OPTIONS: readonly SelectOption[] = [
	{ value: 'Mai', label: 'Mai' },
	{ value: 'Come partecipante', label: 'Come partecipante' },
	{ value: 'Come staff / ausiliario', label: 'Come staff / ausiliario' },
	{ value: 'Come membro di un CO', label: 'Come membro di un CO' },
] as const;

export const RUOLI_DISPONIBILI: readonly string[] = [
	'🙋 Accoglienza e registrazione',
	'📦 Logistica e allestimento aule',
	'🛡️ Sicurezza e stewarding / controllo accessi',
	'🚗 Autista / trasporto materiali e persone',
	'🎤 Supporto tecnico (audio, video, proiezioni)',
	'☕ Coffee break e catering',
	'🎉 Supporto eventi sociali serali',
	'📸 Foto, video e social',
	'🧹 Riordino e smontaggio',
	'🔁 Jolly: ovunque serva',
] as const;

export const COMPETENZE_DISPONIBILI: readonly string[] = [
	'⛑️ Formazione primo soccorso / BLSD',
	'🔥 Corso antincendio / sicurezza sul lavoro (D.Lgs. 81/08)',
	'💪 Posso sollevare e spostare carichi pesanti',
	'🗣️ Gestione di gruppi e situazioni di conflitto',
	'🧑‍🔧 Competenze pratiche (bricolage, elettrico, montaggio)',
	'🌍 Conosco bene Bologna e i trasporti locali',
] as const;

export const INGLESE_OPTIONS: readonly SelectOption[] = [
	{ value: 'Base', label: 'Base' },
	{ value: 'Intermedio', label: 'Intermedio' },
	{ value: 'Avanzato', label: 'Avanzato' },
	{ value: 'Madrelingua / C1-C2', label: 'Madrelingua / C1-C2' },
] as const;

export const AUTO_DISP_OPTIONS: readonly SelectOption[] = [
	{ value: 'si', label: 'Sì, con rimborso spese' },
	{ value: 'forse', label: 'Forse / da concordare' },
	{ value: 'no', label: 'No' },
] as const;

export const TIPO_MEZZO_OPTIONS: readonly SelectOption[] = [
	{ value: 'Utilitaria / berlina', label: 'Utilitaria / berlina' },
	{ value: 'Station wagon / SUV', label: 'Station wagon / SUV' },
	{ value: 'Monovolume', label: 'Monovolume' },
	{ value: 'Furgone / van', label: 'Furgone / van' },
	{ value: 'Altro', label: 'Altro' },
] as const;

export const ASSICURAZIONE_TERZI_OPTIONS: readonly SelectOption[] = [
	{ value: 'Sì', label: 'Sì' },
	{ value: 'No', label: 'No' },
	{ value: 'Non so', label: 'Non so' },
] as const;

export const USO_AUTO_OPTIONS: readonly string[] = [
	'Materiali',
	'Navette partecipanti',
	'Ospiti / relatori',
] as const;

export const SPOSTAMENTI_OPTIONS: readonly SelectOption[] = [
	{ value: 'A piedi / bici', label: 'A piedi / bici' },
	{ value: 'Mezzi pubblici', label: 'Mezzi pubblici' },
	{ value: 'Auto propria', label: 'Auto propria' },
	{ value: 'Altro', label: 'Altro' },
] as const;

export const DIETA_OPTIONS: readonly SelectOption[] = [
	{ value: 'Onnivoro', label: 'Onnivoro' },
	{ value: 'Vegetariano', label: 'Vegetariano' },
	{ value: 'Vegano', label: 'Vegano' },
	{ value: 'Kosher', label: 'Kosher' },
	{ value: 'Halal', label: 'Halal' },
	{ value: 'Altro', label: 'Altro' },
] as const;
