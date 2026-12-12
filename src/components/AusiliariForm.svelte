<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import {
		Check,
		AlertTriangle,
		ArrowRight,
		ArrowLeft,
		Trash2,
		Calendar,
		ExternalLink,
		FileText,
		Info,
		Car,
		ShieldCheck,
		Sparkles,
		Clock,
		Users,
		Utensils,
		HeartHandshake,
		Send,
		X,
		Mail,
		Briefcase,
		CheckCircle2,
	} from '@lucide/svelte';
	import {
		AUSILIARI_STEPS,
		GENERI_OPTIONS,
		LIVELLI_STUDIO_AUSILIARI_OPTIONS,
		GIORNI_DISP,
		FASCE_DISP,
		EXTRA_PRIMA_DOPO_OPTIONS,
		RIUNIONI_ONLINE_OPTIONS,
		EXP_EVENTI_OPTIONS,
		EXP_CISF_OPTIONS,
		RUOLI_DISPONIBILI,
		COMPETENZE_DISPONIBILI,
		INGLESE_OPTIONS,
		AUTO_DISP_OPTIONS,
		TIPO_MEZZO_OPTIONS,
		ASSICURAZIONE_TERZI_OPTIONS,
		USO_AUTO_OPTIONS,
		SPOSTAMENTI_OPTIONS,
		DIETA_OPTIONS,
	} from '../data/ausiliariData';
	import {
		AUSILIARI_DRAFT_STORAGE_KEY as DF,
		CF_REGEX,
		MOTIVATION_MAX_LENGTH,
		isValidEmail,
		normalizeCodiceFiscale,
		submitAusiliariRegistration,
		type AusiliariPayload,
	} from '../data/ausiliariForm';
	import {
		obtainTurnstileToken,
		hasTurnstileConfigured,
		cleanupTurnstileContainer,
	} from '../utils/turnstile';

	interface AusiliariFormState {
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

	function createEmptyState(): AusiliariFormState {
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

	let {
		conferenceTitle = 'CISF27',
		conferenceLocation = 'Bologna',
		conferenceDates = '19 - 23 Aprile 2027',
		contactEmail = 'cisf27@ai-sf.it',
		accommodationName = 'Combo Bologna',
		ethicsUrl = '/docs/Codice_Etico_CISF27.pdf',
		auxCriteriaPdfUrl = '/docs/Criteri_di_selezione_Ausiliari_CISF27.pdf',
		criteriaPageUrl = '/criteri',
	}: {
		conferenceTitle?: string;
		conferenceLocation?: string;
		conferenceDates?: string;
		contactEmail?: string;
		accommodationName?: string;
		ethicsUrl?: string;
		auxCriteriaPdfUrl?: string;
		criteriaPageUrl?: string;
	} = $props();

	const totalSteps = AUSILIARI_STEPS.length;

	let hydrated = $state(false);
	let draftLoaded = $state(false);
	let draftRestored = $state(false);
	let confirmClearDraft = $state(false);

	let currentStep = $state(0);
	let showRuoloModal = $state(false);
	let isSubmitting = $state(false);
	let submitError = $state<string | null>(null);
	let submitSuccess = $state(false);
	let turnstileContainer = $state<HTMLElement | null>(null);
	let turnstileToken = $state('');
	let draft = $state<AusiliariFormState>(createEmptyState());

	let errors = $state<Record<string, string>>({});
	let stepErrorBanner = $state<string | null>(null);

	let normalizedCf = $derived(normalizeCodiceFiscale(draft.codiceFiscale));
	let progressPct = $derived(`${(currentStep / (totalSteps - 1)) * 100}%`);

	let summaryDisp = $derived(
		draft.dispTipo === 'piena'
			? 'Completa (tutta la conferenza)'
			: draft.dispTipo === 'parziale'
				? 'Parziale (vedi dettagli)'
				: 'Non indicata'
	);

	let summaryAuto = $derived(
		draft.autoDisp === 'si'
			? 'Sì (con rimborso spese)'
			: draft.autoDisp === 'forse'
				? 'Forse / Da concordare'
				: draft.autoDisp === 'no'
					? 'No'
					: 'Non indicato'
	);

	let activeSlotsCount = $derived(Object.values(draft.slotDisp).filter(Boolean).length);

	function clearFieldError(fieldId: string) {
		if (errors[fieldId]) {
			const next = { ...errors };
			delete next[fieldId];
			errors = next;
			if (Object.keys(next).length === 0) {
				stepErrorBanner = null;
			}
		}
	}

	function hasSavedMeaningfulData(parsed: Partial<AusiliariFormState>): boolean {
		return Boolean(
			parsed.introCompleted ||
			parsed.ruoloAccettato ||
			parsed.firstName?.trim() ||
			parsed.lastName?.trim() ||
			parsed.email?.trim() ||
			parsed.motivazione?.trim()
		);
	}

	onMount(() => {
		hydrated = true;
		try {
			const raw = localStorage.getItem(DF);
			if (raw) {
				const parsed = JSON.parse(raw) as Partial<AusiliariFormState>;
				if (parsed && typeof parsed === 'object') {
					draft = {
						...createEmptyState(),
						...parsed,
						slotDisp: parsed.slotDisp ?? {},
						extraPrimaDopo: parsed.extraPrimaDopo ?? [],
						ruoliScelti: parsed.ruoliScelti ?? [],
						competenzeScelte: parsed.competenzeScelte ?? [],
						usoAuto: parsed.usoAuto ?? [],
					};
					if (hasSavedMeaningfulData(parsed)) {
						draftRestored = true;
					}
				}
			}
		} catch {
			localStorage.removeItem(DF);
		} finally {
			draftLoaded = true;
		}

		if (hasTurnstileConfigured()) {
			obtainTurnstileToken(turnstileContainer, 'ausiliari_registration')
				.then((token) => {
					turnstileToken = token;
				})
				.catch(() => {
					turnstileToken = '';
				});
		}
	});

	$effect(() => {
		const snapshot = $state.snapshot(draft);
		if (!draftLoaded || submitSuccess) return;
		try {
			localStorage.setItem(DF, JSON.stringify(snapshot));
		} catch {
			// Ignore storage quota errors
		}
	});

	function clearSavedDraft() {
		try {
			localStorage.removeItem(DF);
		} catch {
			// Ignore
		}
		draft = createEmptyState();
		errors = {};
		stepErrorBanner = null;
		submitError = null;
		currentStep = 0;
		draftRestored = false;
		confirmClearDraft = false;
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	async function startRegistrationForm() {
		errors = {};
		stepErrorBanner = null;
		submitError = null;
		draft.introCompleted = true;
		currentStep = 0;
		await tick();
		window.scrollTo({ top: 80, behavior: 'smooth' });
	}

	async function backToIntro() {
		errors = {};
		stepErrorBanner = null;
		submitError = null;
		draft.introCompleted = false;
		await tick();
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function validateStep(stepIndex: number): Record<string, string> {
		const stepErrors: Record<string, string> = {};

		if (stepIndex === 0) {
			if (!draft.ruoloAccettato) {
				stepErrors.ruolo_accettato =
					'Spunta la casella per confermare di aver letto e compreso l’impegno del ruolo.';
			}
		}

		if (stepIndex === 1) {
			if (!draft.firstName.trim()) {
				stepErrors.first_name = 'Inserisci il nome come da documento.';
			}
			if (!draft.lastName.trim()) {
				stepErrors.last_name = 'Inserisci il cognome come da documento.';
			}
			if (!draft.email.trim()) {
				stepErrors.email = 'Inserisci un indirizzo email per le comunicazioni.';
			} else if (!isValidEmail(draft.email.trim())) {
				stepErrors.email = 'Inserisci un indirizzo email valido.';
			}
			if (!draft.cfAtipico && (normalizedCf.length !== 16 || !CF_REGEX.test(normalizedCf))) {
				stepErrors.codice_fiscale =
					'Inserisci un Codice Fiscale valido (16 caratteri) oppure spunta l’opzione per CF non disponibile / estero.';
			}
		}

		if (stepIndex === 5) {
			if (!draft.privacyAccepted) {
				stepErrors.privacy_accepted = 'Consenso privacy richiesto per procedere.';
			}
			if (!draft.veridicitaAccepted) {
				stepErrors.veridicita_accepted = 'Dichiarazione di veridicità richiesta.';
			}
			if (!draft.impegnoAccepted) {
				stepErrors.impegno_accepted = 'Conferma di impegno richiesta.';
			}
			if (!draft.sicurezzaAccepted) {
				stepErrors.sicurezza_accepted =
					'Adesione alle norme di sicurezza e Codice Etico richiesta.';
			}
		}

		return stepErrors;
	}

	async function scrollToFirstError(stepErrors: Record<string, string>) {
		await tick();
		const firstKey = Object.keys(stepErrors)[0];
		if (!firstKey) return;
		const el = document.querySelector(`[data-field-id="${firstKey}"]`);
		if (el) {
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
		}
	}

	async function goToStep(targetStep: number) {
		if (targetStep < 0 || targetStep >= totalSteps) return;

		if (targetStep <= currentStep) {
			errors = {};
			stepErrorBanner = null;
			currentStep = targetStep;
			await tick();
			window.scrollTo({ top: 80, behavior: 'smooth' });
			return;
		}

		for (let s = currentStep; s < targetStep; s++) {
			const stepErrors = validateStep(s);
			const count = Object.keys(stepErrors).length;
			if (count > 0) {
				currentStep = s;
				errors = stepErrors;
				stepErrorBanner = `Controlla ${count === 1 ? 'il campo evidenziato' : `i ${count} campi evidenziati`} in rosso prima di proseguire.`;
				await scrollToFirstError(stepErrors);
				return;
			}
		}

		errors = {};
		stepErrorBanner = null;
		currentStep = targetStep;
		await tick();
		window.scrollTo({ top: 80, behavior: 'smooth' });
	}

	function buildMotivazioneCompleta(): string {
		const extraNotes: string[] = [];
		if (draft.motivazione.trim()) extraNotes.push(draft.motivazione.trim());
		if (draft.ruoliScelti.length > 0) extraNotes.push(`Ruoli: ${draft.ruoliScelti.join(', ')}`);
		if (draft.competenzeScelte.length > 0)
			extraNotes.push(`Competenze: ${draft.competenzeScelte.join(', ')}`);
		if (draft.dispTipo === 'parziale') {
			const attivi = GIORNI_DISP.flatMap((g) =>
				FASCE_DISP.filter((f) => draft.slotDisp[`${g}__${f}`]).map((f) => `${g} ${f}`)
			);
			if (attivi.length > 0) extraNotes.push(`Fasce parziali: ${attivi.join(', ')}`);
			if (draft.vincoliDisp.trim()) extraNotes.push(`Vincoli: ${draft.vincoliDisp.trim()}`);
		}
		if (draft.autoDisp && draft.autoDisp !== 'no') {
			extraNotes.push(
				`Auto: ${draft.autoDisp} (${[draft.tipoMezzo, draft.postiBagagliaio, draft.usoAuto.join('/')].filter(Boolean).join(', ')})`
			);
		}
		if (draft.contattoEmergenza.trim()) {
			extraNotes.push(`Emergenza: ${draft.contattoEmergenza.trim()}`);
		}
		return extraNotes.join(' | ').slice(0, MOTIVATION_MAX_LENGTH);
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (isSubmitting) return;
		submitError = null;
		stepErrorBanner = null;

		for (let s = 0; s < totalSteps; s++) {
			const stepErrors = validateStep(s);
			const count = Object.keys(stepErrors).length;
			if (count > 0) {
				currentStep = s;
				errors = stepErrors;
				stepErrorBanner = `Prima di inviare, completa ${count === 1 ? 'il campo mancante' : `i ${count} campi mancanti`} nella Sezione 0${s + 1} (${AUSILIARI_STEPS[s].shortLabel}).`;
				await scrollToFirstError(stepErrors);
				return;
			}
		}

		let token = turnstileToken;
		if (hasTurnstileConfigured() && !token) {
			try {
				token = await obtainTurnstileToken(turnstileContainer, 'ausiliari_registration');
				turnstileToken = token;
			} catch (err) {
				submitError = err instanceof Error ? err.message : 'Errore verifica anti-bot.';
				return;
			}
		}

		const payload: AusiliariPayload = {
			turnstileToken: token || undefined,
			firstName: draft.firstName.trim(),
			lastName: draft.lastName.trim(),
			email: draft.email.trim(),
			phone: draft.phone.trim(),
			badgeName: draft.badgeName.trim(),
			pronouns: draft.pronouns.trim(),
			gender: draft.gender,
			genderOther: draft.genderOther.trim(),
			codiceFiscale: draft.cfAtipico ? '' : normalizedCf,
			cfAtipico: draft.cfAtipico,
			university: draft.university.trim(),
			degreeCourse: draft.degreeCourse.trim(),
			studyLevel: draft.studyLevel,
			city: draft.city.trim(),
			aisfMember: draft.aisfMember,
			aisfLc: draft.aisfMember === 'si' ? draft.aisfLc.trim() : '',
			dispTipo: draft.dispTipo || 'parziale',
			slotDisp: { ...draft.slotDisp },
			vincoliDisp: draft.vincoliDisp.trim(),
			extraPrimaDopo: [...draft.extraPrimaDopo],
			riunioniOnline: draft.riunioniOnline,
			expEventi: draft.expEventi,
			expCisf: draft.expCisf,
			expDettagli: draft.expDettagli.trim(),
			ruoliScelti: draft.ruoliScelti.length > 0 ? [...draft.ruoliScelti] : ['jolly'],
			competenzeScelte: [...draft.competenzeScelte],
			inglese: draft.inglese,
			altreCompetenze: draft.altreCompetenze.trim(),
			autoDisp: draft.autoDisp,
			tipoMezzo: draft.tipoMezzo,
			postiBagagliaio: draft.postiBagagliaio.trim(),
			anniPatente: draft.anniPatente.trim(),
			assicurazioneTerzi: draft.assicurazioneTerzi,
			usoAuto: [...draft.usoAuto],
			patenteB: draft.patenteB,
			spostamentiBologna: draft.spostamentiBologna,
			dieta: draft.dieta,
			allergie: draft.allergie.trim(),
			limitazioniFisiche: draft.limitazioniFisiche.trim(),
			contattoEmergenza: draft.contattoEmergenza.trim(),
			motivazione: draft.motivazione.trim(),
			motivazioneCompleta: buildMotivazioneCompleta(),
			privacyAccepted: draft.privacyAccepted,
			veridicitaAccepted: draft.veridicitaAccepted,
			impegnoAccepted: draft.impegnoAccepted,
			sicurezzaAccepted: draft.sicurezzaAccepted,
		};

		isSubmitting = true;
		try {
			const res = await submitAusiliariRegistration(payload);
			if (res.ok) {
				submitSuccess = true;
				turnstileToken = '';
				draftRestored = false;
				localStorage.removeItem(DF);
			} else {
				submitError = res.error || 'Si è verificato un errore durante l’invio.';
			}
		} catch {
			submitError = 'Errore di rete durante l’invio della candidatura.';
		} finally {
			isSubmitting = false;
		}
	}

	onDestroy(() => {
		if (turnstileContainer) cleanupTurnstileContainer(turnstileContainer);
	});
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && showRuoloModal) {
			showRuoloModal = false;
		}
	}}
/>

<div
	class="cisf-ausiliari-root font-nunito text-base-content w-full overflow-x-hidden"
	data-cisf-hydrated={hydrated ? 'true' : 'false'}
>
	<!-- =================================================================== -->
	<!-- HERO BANNER UNIFICATO (INTRO + WIZARD)                              -->
	<!-- =================================================================== -->
	<section class="mx-auto max-w-4xl px-4 pt-8 pb-3 text-center">
		<div class="mb-3 flex flex-wrap items-center justify-center gap-2">
			<span
				class="badge badge-primary badge-soft border-primary/25 text-secondary gap-1.5 rounded-full px-3.5 py-1 text-sm font-bold tracking-wider uppercase"
			>
				<Calendar class="size-3.5 text-primary" />
				{conferenceLocation} • {conferenceDates}
			</span>
			<span
				class="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1 text-sm font-bold tracking-wider text-amber-900 uppercase"
			>
				<Sparkles class="size-3.5 text-amber-700" />
				Squadra Operativa • Quota €50
			</span>
		</div>

		<h1 class="font-serif text-3xl font-extrabold tracking-tight text-secondary sm:text-5xl">
			{#if !draft.introCompleted}
				Ausiliari <span
					class="bg-linear-to-r from-primary via-accent to-warning bg-clip-text text-transparent"
					>{conferenceTitle}</span
				>
			{:else}
				Candidatura <span
					class="bg-linear-to-r from-primary via-accent to-warning bg-clip-text text-transparent"
					>Ausiliari</span
				>
				{conferenceTitle}
			{/if}
		</h1>

		<p class="mx-auto mt-2 max-w-2xl text-base font-medium text-gray-600 sm:text-lg">
			Conferenza Italiana Studenti di Fisica — <span class="font-bold text-gray-800">AISF</span>
		</p>

		<!-- Avviso Lingua Ufficiale -->
		<div
			class="mt-3 inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white/90 px-4 py-2 text-sm text-gray-700 shadow-2xs"
		>
			<span class="font-bold text-primary">🇮🇹 Lingua ufficiale: Italiano</span>
			<span class="hidden text-gray-300 sm:inline">|</span>
			<span>
				La Conferenza è interamente in italiano:
				<strong>è essenziale un’ottima padronanza</strong> almeno passiva.
			</span>
		</div>

		<!-- Pulsanti rapidi quando il form è aperto -->
		{#if draft.introCompleted}
			<div class="mt-4 flex flex-wrap items-center justify-center gap-2.5">
				<button
					type="button"
					onclick={backToIntro}
					class="btn btn-sm min-h-10 rounded-full border border-gray-300 bg-white px-4 text-xs font-bold text-gray-700 shadow-2xs hover:bg-gray-50 sm:text-sm"
				>
					<ArrowLeft class="size-3.5" />
					Info, Etica & Criteri
				</button>
				<button
					type="button"
					onclick={() => (showRuoloModal = true)}
					class="btn btn-sm min-h-10 rounded-full border border-amber-300 bg-amber-50 px-4 text-xs font-bold text-amber-950 shadow-2xs hover:bg-amber-100 sm:text-sm"
				>
					<Info class="size-3.5 text-amber-700" />
					Cosa fa un ausiliario
				</button>
			</div>
		{/if}

		<!-- MINI-BANNER BOZZA LOCALE RIPRISTINATA -->
		{#if draftRestored}
			<div
				class="mx-auto mt-4 flex max-w-3xl flex-col items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/90 px-4 py-3 text-left text-sm text-blue-950 shadow-2xs sm:flex-row sm:items-center"
			>
				<div class="flex items-start gap-2.5 leading-relaxed">
					<span class="shrink-0 text-base leading-none">💾</span>
					<span>
						Bozza locale ripristinata automaticamente su questo browser: puoi riprendere da dove
						avevi interrotto!
					</span>
				</div>
				<div class="flex shrink-0 items-center gap-2 self-end sm:self-center">
					{#if !confirmClearDraft}
						<button
							type="button"
							onclick={() => (confirmClearDraft = true)}
							class="btn btn-xs min-h-9 border border-blue-300 bg-white text-blue-900 hover:bg-blue-100"
						>
							<Trash2 class="size-3.5" />
							Svuota bozza
						</button>
					{:else}
						<span class="font-bold text-red-800">Confermi?</span>
						<button
							type="button"
							onclick={clearSavedDraft}
							class="btn btn-xs btn-error min-h-9 text-white"
						>
							Sì, svuota
						</button>
						<button
							type="button"
							onclick={() => (confirmClearDraft = false)}
							class="btn btn-xs min-h-9 border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
						>
							Annulla
						</button>
					{/if}
				</div>
			</div>
		{/if}

		<!-- STEPPER 6 FASI (VISIBILE NEL WIZARD) -->
		{#if draft.introCompleted}
			<nav aria-label="Avanzamento candidatura Ausiliari" class="mx-auto mt-7 max-w-3xl">
				<div class="relative flex items-center justify-between">
					<div
						class="absolute top-1/2 left-0 z-0 h-1 w-full -translate-y-1/2 rounded bg-gray-200"
					></div>
					<div
						class="absolute top-1/2 left-0 z-0 h-1 -translate-y-1/2 rounded bg-primary transition-all duration-300"
						style="width: {progressPct}"
					></div>

					{#each AUSILIARI_STEPS as step (step.index)}
						<button
							type="button"
							onclick={() => goToStep(step.index)}
							aria-current={currentStep === step.index ? 'step' : undefined}
							class="group relative z-10 flex min-h-11 min-w-11 cursor-pointer flex-col items-center justify-center focus:outline-hidden"
						>
							<div
								class="flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold transition group-hover:scale-105 {currentStep ===
								step.index
									? 'border-base-100 bg-primary text-primary-content shadow-md'
									: step.index < currentStep
										? 'border-white bg-emerald-600 text-white shadow-xs'
										: 'border-gray-300 bg-white text-gray-600 shadow-xs'}"
							>
								{#if step.index < currentStep}
									<Check class="size-4" />
								{:else}
									{step.number}
								{/if}
							</div>
							<span
								class="mt-1.5 hidden text-xs sm:block {currentStep === step.index
									? 'font-bold text-secondary'
									: step.index < currentStep
										? 'font-semibold text-emerald-800'
										: 'font-semibold text-gray-500'}"
							>
								{step.shortLabel}
							</span>
						</button>
					{/each}
				</div>

				<!-- Mobile active step badge -->
				<div class="mt-2.5 flex justify-center sm:hidden">
					<span
						class="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-white px-3.5 py-1 text-sm font-bold text-secondary shadow-2xs"
					>
						Step {currentStep + 1} di {totalSteps} — {AUSILIARI_STEPS[currentStep].shortLabel}
					</span>
				</div>
			</nav>
		{/if}
	</section>

	<!-- =================================================================== -->
	<!-- MAIN CONTENT CONTAINER                                              -->
	<!-- =================================================================== -->
	<main class="mx-auto max-w-4xl px-4 pt-4 pb-20">
		{#if !draft.introCompleted}
			<!-- =============================================================== -->
			<!-- SCHERMATA INTRODUTTIVA: RUOLO, VANTAGGI, DOCUMENTI & AVVIO      -->
			<!-- =============================================================== -->
			<div class="rounded-2xl border border-primary/20 bg-base-100 p-6 shadow-lg sm:p-10">
				<!-- Disclaimer tempo stimato -->
				<div
					class="mb-6 flex items-start gap-3 rounded-xl border border-amber-300/80 bg-linear-to-r from-amber-50/90 to-orange-50/70 p-4 text-sm leading-relaxed text-amber-950 shadow-2xs"
				>
					<Clock class="mt-0.5 size-5 shrink-0 text-amber-700" />
					<p>
						<strong>Tempo stimato di compilazione: ~5–8 minuti.</strong> Le tue risposte vengono salvate
						automaticamente su questo browser man mano che procedi, così puoi compilare con calma.
					</p>
				</div>

				<div class="mb-6 flex items-center gap-3">
					<div
						class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800"
					>
						<Users class="size-6" />
					</div>
					<div>
						<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
							Cosa sono e cosa fanno gli Ausiliari?
						</h2>
						<p class="text-sm text-gray-600">
							Il cuore operativo di {conferenceTitle} a {conferenceLocation}
						</p>
					</div>
				</div>

				<div class="space-y-3.5 text-sm leading-relaxed text-gray-700 sm:text-base">
					<p>
						Gli <strong>Ausiliari</strong> affiancano il Comitato Organizzatore come
						<strong>supporto operativo</strong> durante {conferenceTitle} a {conferenceLocation}:
						accoglienza e registrazione, logistica e allestimenti, sicurezza e stewarding,
						spostamenti e trasporto materiali, supporto agli eventi sociali. In cambio hanno il
						<strong>posto garantito alla Conferenza</strong> (al di fuori del tetto massimo ordinario)
						e partecipano alle attività compatibilmente con i turni assegnati.
					</p>
					<p class="text-sm text-gray-600">
						La quota per gli Ausiliari è di <strong>€50</strong> nella sola formula
						<strong>senza alloggio</strong> (pernottamento a {conferenceLocation} in piena autonomia e
						a proprio carico, presso {accommodationName} o altra struttura). Per chi mette a disposizione
						la propria auto sono rimborsate le spese documentate (carburante, pedaggi, parcheggi) secondo
						le modalità indicate dal CO. È richiesta la maggiore età, un’ottima conoscenza dell’italiano
						e l’iscrizione ad AISF.
					</p>
				</div>

				<!-- 3 Card Pilastri Operativi -->
				<div class="my-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
					<div class="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-2xs">
						<div class="mb-1.5 flex items-center gap-2 text-sm font-bold text-secondary">
							<Briefcase class="size-4 shrink-0 text-primary" />
							Accoglienza & Logistica
						</div>
						<p class="text-sm leading-relaxed text-gray-700">
							Check-in partecipanti e ospiti, allestimento e riordino aule, supporto a coffee break,
							badge e materiali.
						</p>
					</div>

					<div class="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-2xs">
						<div class="mb-1.5 flex items-center gap-2 text-sm font-bold text-secondary">
							<ShieldCheck class="size-4 shrink-0 text-primary" />
							Sicurezza & Turni
						</div>
						<p class="text-sm leading-relaxed text-gray-700">
							Presidio flussi e accessi, disponibilità su fasce orarie concordate, eventuali turni
							serali o mattutini e riunioni pre-evento.
						</p>
					</div>

					<div class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-2xs">
						<div class="mb-1.5 flex items-center gap-2 text-sm font-bold text-emerald-950">
							<Car class="size-4 shrink-0 text-emerald-700" />
							Mezzi & Rimborsi
						</div>
						<p class="text-sm leading-relaxed text-emerald-900">
							Supporto ai trasferimenti tra sedi; spese auto documentate rimborsate dal CO e quota
							da versare entro 7 giorni dall’esito.
						</p>
					</div>
				</div>

				<!-- Documenti di Riferimento -->
				<div class="border-t border-gray-200 pt-6">
					<div class="mb-3 text-xs font-bold tracking-wider text-secondary uppercase">
						Documenti ufficiali di riferimento
					</div>
					<div class="mb-7 flex flex-wrap gap-2.5">
						<a
							href={auxCriteriaPdfUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="btn btn-primary btn-outline btn-sm min-h-11 rounded-xl px-4 text-sm font-bold"
						>
							<FileText class="size-4" />
							Criteri Ausiliari (PDF)
						</a>

						<a
							href={ethicsUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="btn btn-secondary btn-outline btn-sm min-h-11 rounded-xl px-4 text-sm font-bold"
						>
							<FileText class="size-4" />
							Codice Etico (PDF)
						</a>

						<a
							href={criteriaPageUrl}
							class="btn btn-sm min-h-11 rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-700 hover:bg-gray-50"
						>
							<ExternalLink class="size-4" />
							Criteri & Etica sul sito
						</a>
					</div>

					<!-- Call to action finale intro -->
					<div
						class="flex flex-col gap-4 rounded-2xl border border-primary/15 bg-base-200/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
					>
						<div class="text-sm text-gray-700">
							<span>Hai dubbi sul ruolo o sui requisiti? Scrivi a </span>
							<a
								href="mailto:{contactEmail}"
								class="font-bold text-primary underline hover:text-secondary">{contactEmail}</a
							>
						</div>

						<button
							type="button"
							onclick={startRegistrationForm}
							class="btn btn-primary min-h-12 shrink-0 rounded-xl px-7 text-sm font-extrabold text-white shadow-md sm:text-base"
						>
							Compila la candidatura Ausiliari
							<ArrowRight class="size-4" />
						</button>
					</div>
				</div>
			</div>
		{:else}
			<!-- =============================================================== -->
			<!-- WIZARD MULTI-STEP AUSILIARI                                     -->
			<!-- =============================================================== -->
			<form onsubmit={handleSubmit} novalidate>
				<!-- =========================================================== -->
				<!-- STEP 0: IL RUOLO & LA QUOTA                                 -->
				<!-- =========================================================== -->
				{#if currentStep === 0}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-800"
							>
								01
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Il Ruolo & la Quota
								</h2>
								<p class="text-sm text-gray-600">
									Leggi attentamente cosa significa essere Ausiliario prima di candidarti
								</p>
							</div>
						</div>

						<div
							class="mb-6 rounded-2xl border border-amber-200 bg-amber-50/75 p-4 text-sm leading-relaxed text-amber-950 shadow-2xs sm:p-5"
						>
							Gli <strong>Ausiliari</strong> sono persone che affiancano il Comitato Organizzatore
							come <strong>supporto operativo durante la conferenza</strong>: accoglienza,
							logistica, allestimenti, sicurezza e stewarding, spostamenti. In cambio hanno il
							<strong>posto garantito, al di fuori del numero limite di partecipanti</strong>, e
							partecipano alla conferenza compatibilmente con i turni.
						</div>

						<div class="mb-3 text-xs font-bold tracking-wider text-secondary uppercase">
							Quota di partecipazione
						</div>

						<div
							class="flex flex-col gap-4 rounded-2xl border-2 border-amber-600 bg-linear-to-br from-amber-50/60 via-white to-orange-50/40 p-5 shadow-xs sm:flex-row sm:items-center"
						>
							<div class="flex-1">
								<div class="flex flex-wrap items-center gap-2">
									<span
										class="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold tracking-wider text-amber-900 uppercase"
									>
										Posto garantito ✨
									</span>
									<span
										class="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-gray-600 border border-amber-200"
									>
										Formula Unica
									</span>
								</div>
								<div class="mt-2 font-serif text-xl font-bold text-secondary sm:text-2xl">
									Senza Alloggio — Quota Agevolata Ausiliari
								</div>
								<p class="mt-1.5 text-sm leading-relaxed text-gray-600">
									Partecipazione a tutti gli eventi, conferenze e kit. Pernottamento in piena
									autonomia a {conferenceLocation} ({accommodationName} o altra soluzione a carico tuo).
									È l’<strong>unica formula</strong> prevista per gli Ausiliari.
								</p>
							</div>
							<div
								class="flex shrink-0 flex-row items-baseline justify-between border-t border-amber-200/80 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
							>
								<span class="text-xs font-bold tracking-wider text-amber-800 uppercase"
									>Contributo</span
								>
								<span class="text-4xl font-extrabold text-amber-700">€50</span>
							</div>
						</div>

						<!-- Rimborso auto -->
						<div
							class="mt-4 flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50/85 p-4 text-sm leading-relaxed text-emerald-950 shadow-2xs"
						>
							<Car class="mt-0.5 size-5 shrink-0 text-emerald-700" />
							<div>
								<strong>Rimborso spese per chi mette a disposizione l’auto:</strong> chi mette a disposizione
								il proprio mezzo vedrà rimborsate le spese documentate (carburante, pedaggi, parcheggi).
								Le modalità e i massimali verranno comunicati dal CO.
							</div>
						</div>

						<!-- Checkbox accettazione impegno -->
						<div class="mt-6" data-field-id="ruolo_accettato">
							<label
								class="flex min-h-13 cursor-pointer items-start gap-3 rounded-xl border bg-white p-4 shadow-2xs transition hover:bg-gray-50/60 {errors.ruolo_accettato
									? 'border-red-600 ring-1 ring-red-600'
									: draft.ruoloAccettato
										? 'border-primary bg-red-50/15'
										: 'border-gray-200'}"
							>
								<input
									type="checkbox"
									bind:checked={draft.ruoloAccettato}
									onchange={() => clearFieldError('ruolo_accettato')}
									class="checkbox checkbox-primary checkbox-sm mt-0.5 border-gray-400 bg-white checked:border-primary checked:bg-primary"
								/>
								<span class="text-sm leading-relaxed text-gray-800">
									Ho letto la descrizione del ruolo e sono consapevole che l’Ausiliario
									<strong>lavora attivamente per il CO</strong> durante la conferenza, con turni e
									compiti assegnati dal CO, e che il posto è garantito
									<strong>solo a fronte dell’impegno effettivo</strong>.
								</span>
							</label>
							{#if errors.ruolo_accettato}
								<p class="mt-1.5 text-sm font-semibold text-red-700">{errors.ruolo_accettato}</p>
							{/if}
						</div>

						<!-- Avvertenza di Responsabilità -->
						<div
							class="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-sm text-amber-950 shadow-2xs"
						>
							<span class="shrink-0 text-sm font-black text-amber-700">❗</span>
							<div>
								<strong>Avvertenza di Responsabilità:</strong>
								<em
									>qualsiasi dichiarazione non veritiera comporterà il rigetto della candidatura</em
								>. Se commetti un errore involontario, scrivi subito al CO:
								<a
									href="mailto:{contactEmail}"
									class="font-bold text-secondary underline hover:text-primary">{contactEmail}</a
								>.
							</div>
						</div>

						{#if stepErrorBanner}
							<div
								role="alert"
								class="mt-5 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
							>
								<AlertTriangle class="mt-0.5 size-4 shrink-0 text-red-700" />
								<span>{stepErrorBanner}</span>
							</div>
						{/if}

						<div class="mt-8 flex items-center justify-between gap-3">
							<button
								type="button"
								onclick={backToIntro}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Info, Etica & Criteri
							</button>
							<button
								type="button"
								onclick={() => goToStep(1)}
								class="btn btn-primary min-h-12 rounded-xl px-6 text-sm font-bold text-white shadow-md"
							>
								Continua: Chi sei?
								<ArrowRight class="size-4" />
							</button>
						</div>
					</div>
				{/if}

				<!-- =========================================================== -->
				<!-- STEP 1: DATI ANAGRAFICI & AISF                              -->
				<!-- =========================================================== -->
				{#if currentStep === 1}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-sm font-bold text-primary"
							>
								02
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Dati Anagrafici & AISF
								</h2>
								<p class="text-sm text-gray-600">Chi sei, come contattarti e da dove vieni</p>
							</div>
						</div>

						<div class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div data-field-id="first_name">
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-nome">
									Nome (da documento)
								</label>
								<input
									id="aus-nome"
									type="text"
									bind:value={draft.firstName}
									oninput={() => clearFieldError('first_name')}
									autocomplete="given-name"
									class="input input-bordered min-h-11 w-full rounded-xl bg-white text-sm text-gray-900 {errors.first_name
										? 'border-red-600 ring-1 ring-red-600'
										: 'border-gray-300'}"
									placeholder="Es. Laura"
								/>
								{#if errors.first_name}
									<p class="mt-1 text-sm font-semibold text-red-700">{errors.first_name}</p>
								{/if}
							</div>

							<div data-field-id="last_name">
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-cognome">
									Cognome (da documento)
								</label>
								<input
									id="aus-cognome"
									type="text"
									bind:value={draft.lastName}
									oninput={() => clearFieldError('last_name')}
									autocomplete="family-name"
									class="input input-bordered min-h-11 w-full rounded-xl bg-white text-sm text-gray-900 {errors.last_name
										? 'border-red-600 ring-1 ring-red-600'
										: 'border-gray-300'}"
									placeholder="Es. Bassi"
								/>
								{#if errors.last_name}
									<p class="mt-1 text-sm font-semibold text-red-700">{errors.last_name}</p>
								{/if}
							</div>

							<div data-field-id="email">
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-email">
									Email per comunicazioni {conferenceTitle}
								</label>
								<input
									id="aus-email"
									type="email"
									bind:value={draft.email}
									oninput={() => clearFieldError('email')}
									autocomplete="email"
									class="input input-bordered min-h-11 w-full rounded-xl bg-white text-sm text-gray-900 {errors.email
										? 'border-red-600 ring-1 ring-red-600'
										: 'border-gray-300'}"
									placeholder="nome.cognome@studio.unibo.it"
								/>
								{#if errors.email}
									<p class="mt-1 text-sm font-semibold text-red-700">{errors.email}</p>
								{/if}
							</div>

							<div>
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-tel">
									Numero di telefono (per contatto durante l’evento)
								</label>
								<input
									id="aus-tel"
									type="tel"
									bind:value={draft.phone}
									autocomplete="tel"
									class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									placeholder="+39 ..."
								/>
							</div>

							<div data-field-id="codice_fiscale">
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-cf">
									Codice Fiscale
								</label>
								<input
									id="aus-cf"
									type="text"
									bind:value={draft.codiceFiscale}
									oninput={() => clearFieldError('codice_fiscale')}
									disabled={draft.cfAtipico}
									maxlength={16}
									spellcheck="false"
									class="input input-bordered min-h-11 w-full rounded-xl bg-white font-mono text-sm tracking-wider text-gray-900 uppercase disabled:bg-gray-100 disabled:text-gray-400 {errors.codice_fiscale
										? 'border-red-600 ring-1 ring-red-600'
										: 'border-gray-300'}"
									placeholder="RSSMRA90A01A944X"
								/>
								<label
									class="mt-2 flex min-h-9 cursor-pointer items-center gap-2 text-xs text-gray-700"
								>
									<input
										type="checkbox"
										bind:checked={draft.cfAtipico}
										onchange={() => clearFieldError('codice_fiscale')}
										class="checkbox checkbox-primary checkbox-xs border-gray-400 bg-white checked:border-primary checked:bg-primary"
									/>
									<span>Codice fiscale non disponibile / Non residente</span>
								</label>
								{#if errors.codice_fiscale}
									<p class="mt-1 text-sm font-semibold text-red-700">{errors.codice_fiscale}</p>
								{/if}
							</div>

							<div>
								<div class="mb-1 flex items-center justify-between gap-2">
									<label class="block text-sm font-bold text-gray-800" for="aus-badge">
										Soprannome per il Badge (Facoltativo)
									</label>
									<span class="text-xs font-bold text-accent uppercase">Badge</span>
								</div>
								<input
									id="aus-badge"
									type="text"
									bind:value={draft.badgeName}
									class="input input-bordered min-h-11 w-full rounded-xl border-amber-300 bg-white text-sm text-gray-900"
									placeholder="Come vuoi essere chiamatə?"
								/>
							</div>

							<div class="sm:col-span-2">
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-pronomi">
									Pronomi (Facoltativo)
								</label>
								<input
									id="aus-pronomi"
									type="text"
									bind:value={draft.pronouns}
									class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									placeholder="Es. lui, lei, lə, they/them..."
								/>
							</div>
						</div>

						<!-- Genere -->
						<div class="mb-6 rounded-xl border border-gray-200 bg-gray-50/80 p-4">
							<span class="mb-2.5 block text-sm font-bold text-gray-800">
								Genere (Facoltativo)
							</span>
							<div class="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
								{#each GENERI_OPTIONS as g (g)}
									<label
										class="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border bg-white p-2.5 transition {draft.gender ===
										g
											? 'border-primary bg-red-50/25 font-bold text-secondary'
											: 'border-gray-200 text-gray-800 hover:border-gray-400'}"
									>
										<input
											type="radio"
											name="genere"
											value={g}
											bind:group={draft.gender}
											class="radio radio-primary radio-sm border-gray-400 bg-white checked:border-primary"
										/>
										<span>{g}</span>
									</label>
								{/each}
							</div>
							{#if draft.gender === 'Altro'}
								<div class="mt-3">
									<input
										type="text"
										bind:value={draft.genderOther}
										class="input input-bordered min-h-11 w-full rounded-xl border-primary/40 bg-white text-sm text-gray-900"
										placeholder="Specifica (facoltativo)..."
									/>
								</div>
							{/if}
						</div>

						<!-- Percorso di studi / lavoro -->
						<div class="mb-6 border-t border-gray-200 pt-5">
							<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
								Percorso di studi / lavoro
							</h3>
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-uni">
										Ateneo / Università
									</label>
									<input
										id="aus-uni"
										type="text"
										bind:value={draft.university}
										class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
										placeholder="Es. Università di Bologna"
									/>
								</div>
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-corso">
										Corso di Laurea
									</label>
									<input
										id="aus-corso"
										type="text"
										bind:value={draft.degreeCourse}
										class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
										placeholder="Es. Laurea in Fisica..."
									/>
								</div>
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-livello">
										Livello di studio attuale
									</label>
									<select
										id="aus-livello"
										bind:value={draft.studyLevel}
										class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									>
										<option value="">Seleziona...</option>
										{#each LIVELLI_STUDIO_AUSILIARI_OPTIONS as opt (opt.value)}
											<option value={opt.value}>{opt.label}</option>
										{/each}
									</select>
								</div>
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-citta">
										Città di residenza / domicilio durante l’evento
									</label>
									<input
										id="aus-citta"
										type="text"
										bind:value={draft.city}
										class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
										placeholder="Es. Bologna (zona Navile)"
									/>
								</div>
							</div>
						</div>

						<!-- Associazione AISF -->
						<div class="border-t border-gray-200 pt-5">
							<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
								Associazione AISF
							</h3>
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-aisf">
										Sei iscrittə ad AISF?
									</label>
									<select
										id="aus-aisf"
										bind:value={draft.aisfMember}
										class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									>
										<option value="">Seleziona...</option>
										<option value="si">Sì</option>
										<option value="no">No</option>
									</select>
								</div>
								{#if draft.aisfMember === 'si'}
									<div>
										<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-lc">
											Comitato Locale di appartenenza
										</label>
										<input
											id="aus-lc"
											type="text"
											bind:value={draft.aisfLc}
											class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											placeholder="Es. LC Bologna"
										/>
									</div>
								{/if}
							</div>
						</div>

						{#if stepErrorBanner}
							<div
								role="alert"
								class="mt-6 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
							>
								<AlertTriangle class="mt-0.5 size-4 shrink-0 text-red-700" />
								<span>{stepErrorBanner}</span>
							</div>
						{/if}

						<div class="mt-8 flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								onclick={() => goToStep(0)}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Indietro
							</button>
							<button
								type="button"
								onclick={() => goToStep(2)}
								class="btn btn-primary min-h-12 rounded-xl px-6 text-sm font-bold text-white shadow-md"
							>
								Continua: Disponibilità
								<ArrowRight class="size-4" />
							</button>
						</div>
					</div>
				{/if}

				<!-- =========================================================== -->
				<!-- STEP 2: DISPONIBILITÀ DI TEMPO                              -->
				<!-- =========================================================== -->
				{#if currentStep === 2}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-purple-900"
							>
								03
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Disponibilità di Tempo
								</h2>
								<p class="text-sm text-gray-600">
									Serve per costruire i turni: sii realista, preferiamo saperlo ora
								</p>
							</div>
						</div>

						<span class="mb-2.5 block text-sm font-bold text-gray-800">
							Hai <strong>completa disponibilità</strong> dal {conferenceDates} (mattina, pomeriggio e
							sera)?
						</span>

						<div class="mb-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
							<label
								class="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition {draft.dispTipo ===
								'piena'
									? 'border-primary bg-red-50/30 font-bold text-secondary'
									: 'border-gray-200 bg-white text-gray-800 hover:border-primary/60'}"
							>
								<input
									type="radio"
									name="disp"
									value="piena"
									bind:group={draft.dispTipo}
									class="radio radio-primary radio-sm border-gray-400 bg-white checked:border-primary"
								/>
								<span>Sì, completa disponibilità per tutta la conferenza</span>
							</label>

							<label
								class="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition {draft.dispTipo ===
								'parziale'
									? 'border-primary bg-red-50/30 font-bold text-secondary'
									: 'border-gray-200 bg-white text-gray-800 hover:border-primary/60'}"
							>
								<input
									type="radio"
									name="disp"
									value="parziale"
									bind:group={draft.dispTipo}
									class="radio radio-primary radio-sm border-gray-400 bg-white checked:border-primary"
								/>
								<span>No, ho disponibilità parziale</span>
							</label>
						</div>

						{#if draft.dispTipo === 'parziale'}
							<div
								class="mb-6 space-y-4 rounded-2xl border border-purple-200 bg-purple-50/45 p-4 sm:p-5"
							>
								<div class="flex flex-wrap items-center justify-between gap-2">
									<span class="block text-sm font-bold text-secondary">
										In quali giorni e fasce orarie sei disponibile? (spunta tutto ciò che vale)
									</span>
									<span
										class="rounded-full bg-purple-100 px-3 py-0.5 text-xs font-bold text-purple-900"
									>
										{activeSlotsCount}
										{activeSlotsCount === 1 ? 'fascia selezionata' : 'fasce selezionate'}
									</span>
								</div>

								<div class="overflow-x-auto">
									<table class="w-full border-separate border-spacing-1.5 text-center text-sm">
										<thead>
											<tr>
												<th></th>
												{#each FASCE_DISP as fascia (fascia)}
													<th
														class="p-1.5 text-xs font-extrabold tracking-wider text-secondary uppercase"
													>
														{fascia}
													</th>
												{/each}
											</tr>
										</thead>
										<tbody>
											{#each GIORNI_DISP as giorno (giorno)}
												<tr>
													<th
														class="p-1.5 text-left text-sm font-bold whitespace-nowrap text-gray-800"
													>
														{giorno}
													</th>
													{#each FASCE_DISP as fascia (fascia)}
														{@const slotKey = `${giorno}__${fascia}`}
														{@const checked = Boolean(draft.slotDisp[slotKey])}
														<td>
															<label
																class="flex min-h-11 cursor-pointer items-center justify-center rounded-xl border transition {checked
																	? 'border-primary bg-red-50/60 shadow-2xs'
																	: 'border-gray-200 bg-white hover:border-primary/50'}"
															>
																<input
																	type="checkbox"
																	aria-label="{giorno} - {fascia}"
																	bind:checked={draft.slotDisp[slotKey]}
																	class="checkbox checkbox-primary checkbox-sm border-gray-400 bg-white checked:border-primary checked:bg-primary"
																/>
															</label>
														</td>
													{/each}
												</tr>
											{/each}
										</tbody>
									</table>
								</div>

								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-vincoli">
										Quali sono i tuoi vincoli? (lezioni, esami, lavoro, treni di ritorno...)
									</label>
									<textarea
										id="aus-vincoli"
										rows="3"
										bind:value={draft.vincoliDisp}
										class="textarea textarea-bordered w-full rounded-xl border-purple-200 bg-white text-sm text-gray-900"
										placeholder="Es. Giovedì ho un esame al mattino, devo ripartire venerdì alle 18..."
									></textarea>
								</div>
							</div>
						{/if}

						<div class="border-t border-gray-200 pt-5">
							<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
								Prima e dopo l’evento
							</h3>
							<div class="mb-6 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
								{#each EXTRA_PRIMA_DOPO_OPTIONS as item (item)}
									{@const selected = draft.extraPrimaDopo.includes(item)}
									<label
										class="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition {selected
											? 'border-primary bg-red-50/30 font-bold text-secondary'
											: 'border-gray-200 bg-white text-gray-800 hover:border-primary/50'}"
									>
										<input
											type="checkbox"
											value={item}
											bind:group={draft.extraPrimaDopo}
											class="checkbox checkbox-primary checkbox-sm border-gray-400 bg-white checked:border-primary checked:bg-primary"
										/>
										<span>{item}</span>
									</label>
								{/each}
							</div>
						</div>

						<div>
							<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-riunioni">
								Disponibilità a riunioni (online) di preparazione prima dell’evento
							</label>
							<select
								id="aus-riunioni"
								bind:value={draft.riunioniOnline}
								class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
							>
								<option value="">Seleziona...</option>
								{#each RIUNIONI_ONLINE_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>

						<div class="mt-8 flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								onclick={() => goToStep(1)}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Indietro
							</button>
							<button
								type="button"
								onclick={() => goToStep(3)}
								class="btn btn-primary min-h-12 rounded-xl px-6 text-sm font-bold text-white shadow-md"
							>
								Continua: Competenze
								<ArrowRight class="size-4" />
							</button>
						</div>
					</div>
				{/if}

				<!-- =========================================================== -->
				<!-- STEP 3: COMPETENZE & ESPERIENZE                             -->
				<!-- =========================================================== -->
				{#if currentStep === 3}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-900"
							>
								04
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Competenze & Esperienze
								</h2>
								<p class="text-sm text-gray-600">Dove puoi dare il meglio insieme al CO?</p>
							</div>
						</div>

						<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
							Esperienza nella gestione di eventi
						</h3>
						<div class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div>
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-exp-eventi">
									Hai già partecipato all’organizzazione di eventi?
								</label>
								<select
									id="aus-exp-eventi"
									bind:value={draft.expEventi}
									class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
								>
									<option value="">Seleziona...</option>
									{#each EXP_EVENTI_OPTIONS as opt (opt.value)}
										<option value={opt.value}>{opt.label}</option>
									{/each}
								</select>
							</div>
							<div>
								<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-exp-cisf">
									Hai già partecipato / collaborato a edizioni di CISF o eventi AISF?
								</label>
								<select
									id="aus-exp-cisf"
									bind:value={draft.expCisf}
									class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
								>
									<option value="">Seleziona...</option>
									{#each EXP_CISF_OPTIONS as opt (opt.value)}
										<option value={opt.value}>{opt.label}</option>
									{/each}
								</select>
							</div>
						</div>

						{#if draft.expEventi && draft.expEventi !== 'no'}
							<div class="mb-6 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
								<label class="mb-1 block text-sm font-bold text-secondary" for="aus-exp-dettagli">
									Descrivi le tue esperienze (evento, anno, ruolo, cosa facevi, quanti partecipanti
									circa)
								</label>
								<textarea
									id="aus-exp-dettagli"
									rows="4"
									bind:value={draft.expDettagli}
									class="textarea textarea-bordered w-full rounded-xl border-amber-300 bg-white text-sm text-gray-900"
									placeholder="Es. Staff alla Notte dei Ricercatori 2025: accoglienza e gestione code, ~800 persone..."
								></textarea>
							</div>
						{/if}

						<div class="border-t border-gray-200 pt-5">
							<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
								Dove puoi aiutarci? (scegli quanti vuoi)
							</h3>
							<div class="mb-6 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
								{#each RUOLI_DISPONIBILI as ruolo (ruolo)}
									{@const selected = draft.ruoliScelti.includes(ruolo)}
									<label
										class="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition {selected
											? 'border-primary bg-red-50/30 font-bold text-secondary'
											: 'border-gray-200 bg-white text-gray-800 hover:border-primary/50'}"
									>
										<input
											type="checkbox"
											value={ruolo}
											bind:group={draft.ruoliScelti}
											class="checkbox checkbox-primary checkbox-sm border-gray-400 bg-white checked:border-primary checked:bg-primary"
										/>
										<span>{ruolo}</span>
									</label>
								{/each}
							</div>
						</div>

						<div class="border-t border-gray-200 pt-5">
							<h3 class="mb-3 text-sm font-bold tracking-wider text-secondary uppercase">
								Competenze utili per organizzazione e sicurezza
							</h3>
							<div class="mb-5 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
								{#each COMPETENZE_DISPONIBILI as comp (comp)}
									{@const selected = draft.competenzeScelte.includes(comp)}
									<label
										class="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition {selected
											? 'border-primary bg-red-50/30 font-bold text-secondary'
											: 'border-gray-200 bg-white text-gray-800 hover:border-primary/50'}"
									>
										<input
											type="checkbox"
											value={comp}
											bind:group={draft.competenzeScelte}
											class="checkbox checkbox-primary checkbox-sm border-gray-400 bg-white checked:border-primary checked:bg-primary"
										/>
										<span>{comp}</span>
									</label>
								{/each}
							</div>

							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-inglese">
										Livello di inglese (per ospiti / partner internazionali)
									</label>
									<select
										id="aus-inglese"
										bind:value={draft.inglese}
										class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									>
										<option value="">Seleziona...</option>
										{#each INGLESE_OPTIONS as opt (opt.value)}
											<option value={opt.value}>{opt.label}</option>
										{/each}
									</select>
								</div>
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-altre-comp">
										Altre competenze o strumenti utili (Facoltativo)
									</label>
									<input
										id="aus-altre-comp"
										type="text"
										bind:value={draft.altreCompetenze}
										class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
										placeholder="Es. foto/video, grafica, bricolage, elettricista..."
									/>
								</div>
							</div>
						</div>

						<div class="mt-8 flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								onclick={() => goToStep(2)}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Indietro
							</button>
							<button
								type="button"
								onclick={() => goToStep(4)}
								class="btn btn-primary min-h-12 rounded-xl px-6 text-sm font-bold text-white shadow-md"
							>
								Continua: Mezzi & Benessere
								<ArrowRight class="size-4" />
							</button>
						</div>
					</div>
				{/if}

				<!-- =========================================================== -->
				<!-- STEP 4: MEZZI, LOGISTICA & SAFE SPACE                       -->
				<!-- =========================================================== -->
				{#if currentStep === 4}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-sm font-bold text-green-900"
							>
								05
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Mezzi, Logistica & Benessere
								</h2>
								<p class="text-sm text-gray-600">
									Auto a disposizione, patente, alimentazione ed esigenze di sicurezza
								</p>
							</div>
						</div>

						<!-- SEZIONE AUTO / MEZZO DI TRASPORTO -->
						<div class="mb-8">
							<h3
								class="mb-2 flex items-center gap-2 text-sm font-bold tracking-wider text-secondary uppercase"
							>
								<Car class="size-4 text-primary" />
								Auto / mezzo di trasporto
							</h3>
							<span class="mb-2.5 block text-sm font-bold text-gray-800">
								Hai un’auto (o altro mezzo) che puoi mettere a disposizione del CO durante l’evento?
							</span>

							<div class="mb-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
								{#each AUTO_DISP_OPTIONS as op (op.value)}
									<label
										class="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 p-3 transition {draft.autoDisp ===
										op.value
											? 'border-primary bg-red-50/30 font-bold text-secondary'
											: 'border-gray-200 bg-white text-gray-800 hover:border-primary/50'}"
									>
										<input
											type="radio"
											name="auto"
											value={op.value}
											bind:group={draft.autoDisp}
											class="radio radio-primary radio-sm border-gray-400 bg-white checked:border-primary"
										/>
										<span>{op.label}</span>
									</label>
								{/each}
							</div>

							{#if draft.autoDisp && draft.autoDisp !== 'no'}
								<div class="mb-5 rounded-2xl border border-emerald-300 bg-emerald-50/55 p-4 sm:p-5">
									<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
										<div>
											<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-mezzo">
												Tipo di mezzo
											</label>
											<select
												id="aus-mezzo"
												bind:value={draft.tipoMezzo}
												class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											>
												<option value="">Seleziona...</option>
												{#each TIPO_MEZZO_OPTIONS as opt (opt.value)}
													<option value={opt.value}>{opt.label}</option>
												{/each}
											</select>
										</div>
										<div>
											<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-posti">
												Posti disponibili (autista escluso) e capienza bagagliaio
											</label>
											<input
												id="aus-posti"
												type="text"
												bind:value={draft.postiBagagliaio}
												class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
												placeholder="Es. 4 posti, bagagliaio grande"
											/>
										</div>
										<div>
											<label
												class="mb-1 block text-sm font-bold text-gray-800"
												for="aus-anni-patente"
											>
												Da quanti anni hai la patente B?
											</label>
											<input
												id="aus-anni-patente"
												type="number"
												min="0"
												bind:value={draft.anniPatente}
												class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
												placeholder="Es. 3"
											/>
										</div>
										<div>
											<label
												class="mb-1 block text-sm font-bold text-gray-800"
												for="aus-assicurazione"
											>
												La polizza copre guidatori diversi dal proprietario?
											</label>
											<select
												id="aus-assicurazione"
												bind:value={draft.assicurazioneTerzi}
												class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											>
												<option value="">Seleziona...</option>
												{#each ASSICURAZIONE_TERZI_OPTIONS as opt (opt.value)}
													<option value={opt.value}>{opt.label}</option>
												{/each}
											</select>
										</div>
										<div class="sm:col-span-2">
											<span class="mb-1.5 block text-sm font-bold text-gray-800">
												Disponibilità: trasporto materiali, navette tra le sedi, trasferimento
												ospiti?
											</span>
											<div class="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-3">
												{#each USO_AUTO_OPTIONS as uso (uso)}
													{@const checked = draft.usoAuto.includes(uso)}
													<label
														class="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border p-2.5 transition {checked
															? 'border-primary bg-red-50/40 font-bold text-secondary'
															: 'border-gray-200 bg-white text-gray-800 hover:border-primary/50'}"
													>
														<input
															type="checkbox"
															value={uso}
															bind:group={draft.usoAuto}
															class="checkbox checkbox-primary checkbox-sm border-gray-400 bg-white checked:border-primary checked:bg-primary"
														/>
														<span>{uso}</span>
													</label>
												{/each}
											</div>
										</div>
									</div>
									<p class="mt-3 text-xs leading-relaxed text-emerald-950">
										🧾 Le spese documentate (carburante, pedaggi, parcheggio) verranno rimborsate
										dal CO secondo le modalità comunicate in seguito.
									</p>
								</div>
							{/if}

							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-patente">
										Hai la patente B?
									</label>
									<select
										id="aus-patente"
										bind:value={draft.patenteB}
										class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									>
										<option value="">Seleziona...</option>
										<option value="Sì">Sì</option>
										<option value="No">No</option>
									</select>
								</div>
								<div>
									<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-spostamenti">
										Come ti sposterai a {conferenceLocation} durante l’evento?
									</label>
									<select
										id="aus-spostamenti"
										bind:value={draft.spostamentiBologna}
										class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
									>
										<option value="">Seleziona...</option>
										{#each SPOSTAMENTI_OPTIONS as opt (opt.value)}
											<option value={opt.value}>{opt.label}</option>
										{/each}
									</select>
								</div>
							</div>
						</div>

						<!-- WRAPPER VERDE SAFE SPACE (ALIMENTAZIONE + SICUREZZA) -->
						<div
							class="space-y-5 rounded-2xl border-2 border-emerald-400 bg-linear-to-br from-emerald-50/75 via-teal-50/55 to-blue-50/55 p-4 shadow-sm sm:p-6"
						>
							<div class="flex items-start gap-3">
								<div
									class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm"
								>
									<HeartHandshake class="size-5" />
								</div>
								<div>
									<div
										class="mb-1 inline-block rounded-full bg-emerald-200 px-2.5 py-0.5 text-xs font-extrabold tracking-wider text-emerald-950 uppercase"
									>
										SEZIONE TUTELATA • RISERVATEZZA ASSOLUTA
									</div>
									<h3 class="text-lg font-extrabold text-emerald-950">
										Alimentazione, Sicurezza & Benessere Operativo
									</h3>
									<p class="mt-1 text-sm leading-relaxed text-emerald-900">
										Queste informazioni servono esclusivamente a organizzare al meglio i pasti, i
										turni e la tua sicurezza durante l’evento, nel pieno rispetto delle tue
										esigenze.
									</p>
								</div>
							</div>

							<!-- Alimentazione -->
							<div
								class="rounded-xl border border-emerald-200/80 bg-white/95 p-4 shadow-2xs sm:p-5"
							>
								<h4 class="mb-3 flex items-center gap-2 text-base font-bold text-secondary">
									<Utensils class="size-4 text-emerald-700" />
									Alimentazione
								</h4>
								<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
									<div>
										<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-dieta">
											Regime alimentare principale
										</label>
										<select
											id="aus-dieta"
											bind:value={draft.dieta}
											class="select select-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
										>
											{#each DIETA_OPTIONS as opt (opt.value)}
												<option value={opt.value}>{opt.label}</option>
											{/each}
										</select>
									</div>
									<div>
										<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-allergie">
											Allergie o intolleranze alimentari (Facoltativo)
										</label>
										<input
											id="aus-allergie"
											type="text"
											bind:value={draft.allergie}
											class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											placeholder="Es. glutine, frutta a guscio, nichel..."
										/>
									</div>
								</div>
							</div>

							<!-- Sicurezza & Accessibilità -->
							<div
								class="rounded-xl border border-emerald-200/80 bg-white/95 p-4 shadow-2xs sm:p-5"
							>
								<h4 class="mb-3 flex items-center gap-2 text-base font-bold text-secondary">
									<ShieldCheck class="size-4 text-emerald-700" />
									Sicurezza & Accessibilità
								</h4>
								<div class="space-y-4">
									<div>
										<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-limitazioni">
											Eventuali limitazioni fisiche che incidono sui compiti (es. sollevare pesi,
											stare in piedi a lungo) — Facoltativo
										</label>
										<textarea
											id="aus-limitazioni"
											rows="2"
											bind:value={draft.limitazioniFisiche}
											class="textarea textarea-bordered w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											placeholder="Trattate in via confidenziale dal CO per assegnarti turni adeguati..."
										></textarea>
									</div>
									<div>
										<label class="mb-1 block text-sm font-bold text-gray-800" for="aus-emergenza">
											Contatto di emergenza (nome e telefono)
										</label>
										<input
											id="aus-emergenza"
											type="text"
											bind:value={draft.contattoEmergenza}
											class="input input-bordered min-h-11 w-full rounded-xl border-gray-300 bg-white text-sm text-gray-900"
											placeholder="Es. Mario Rossi, +39 ..."
										/>
									</div>
								</div>
							</div>
						</div>

						<div class="mt-8 flex flex-wrap items-center justify-between gap-3">
							<button
								type="button"
								onclick={() => goToStep(3)}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Indietro
							</button>
							<button
								type="button"
								onclick={() => goToStep(5)}
								class="btn btn-primary min-h-12 rounded-xl px-6 text-sm font-bold text-white shadow-md"
							>
								Continua: Riepilogo & Invio
								<ArrowRight class="size-4" />
							</button>
						</div>
					</div>
				{/if}

				<!-- =========================================================== -->
				<!-- STEP 5: MOTIVAZIONE, RIEPILOGO & INVIO                      -->
				<!-- =========================================================== -->
				{#if currentStep === 5}
					<div class="rounded-2xl border border-primary/20 bg-base-100 p-5 shadow-lg sm:p-10">
						<div class="mb-6 flex items-center gap-3">
							<div
								class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-sm font-bold text-red-900"
							>
								06
							</div>
							<div>
								<h2 class="font-serif text-2xl font-bold text-secondary sm:text-3xl">
									Motivazione & Invio Candidatura
								</h2>
								<p class="text-sm text-gray-600">
									Raccontaci la tua energia e sigilla la candidatura
								</p>
							</div>
						</div>

						<!-- Motivazione con contatore caratteri -->
						<div class="mb-6 rounded-2xl border border-amber-200 bg-amber-50/75 p-4 sm:p-5">
							<div class="mb-1.5 flex items-center justify-between gap-2">
								<label class="text-sm font-bold text-secondary" for="aus-motivazione">
									Perché vuoi fare l’Ausiliario? Cosa puoi portare al CO?
								</label>
								<span class="font-mono text-xs font-semibold text-gray-600">
									{draft.motivazione.length} / {MOTIVATION_MAX_LENGTH}
								</span>
							</div>
							<p class="mb-2 text-xs text-gray-600">
								Raccontaci in poche righe cosa ti spinge a metterti in gioco dietro le quinte della
								conferenza.
							</p>
							<textarea
								id="aus-motivazione"
								rows="4"
								maxlength={MOTIVATION_MAX_LENGTH}
								bind:value={draft.motivazione}
								class="textarea textarea-bordered w-full rounded-xl border-amber-300 bg-white text-sm text-gray-900"
								placeholder="Scrivi qui la tua motivazione..."></textarea>
						</div>

						<!-- Mini-Riepilogo -->
						<div class="mb-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
							<h3
								class="mb-3 flex items-center gap-2 text-sm font-bold tracking-wider text-gray-600 uppercase"
							>
								<span>📋</span> Mini-Riepilogo della Candidatura
							</h3>
							<div class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
								<div class="rounded-xl border border-gray-200 bg-white p-3">
									<span class="block text-xs font-medium text-gray-400 uppercase"
										>Candidatə & Contatto</span
									>
									<strong class="text-sm text-secondary">
										{draft.firstName || '—'}
										{draft.lastName || ''}
									</strong>
									<div class="mt-0.5 text-xs text-gray-600">
										{draft.email || '—'}
										{#if draft.phone}
											• {draft.phone}
										{/if}
									</div>
								</div>

								<div class="rounded-xl border border-gray-200 bg-white p-3">
									<span class="block text-xs font-medium text-gray-400 uppercase">Quota</span>
									<strong class="text-sm text-secondary">€50 — Senza alloggio</strong>
									<div class="mt-0.5 text-xs text-gray-600">Posto garantito fuori tetto</div>
								</div>

								<div class="rounded-xl border border-gray-200 bg-white p-3">
									<span class="block text-xs font-medium text-gray-400 uppercase"
										>Disponibilità</span
									>
									<strong class="text-sm text-secondary">{summaryDisp}</strong>
								</div>

								<div class="rounded-xl border border-gray-200 bg-white p-3">
									<span class="block text-xs font-medium text-gray-400 uppercase"
										>Auto a disposizione</span
									>
									<strong class="text-sm text-secondary">{summaryAuto}</strong>
								</div>
							</div>
						</div>

						<!-- Cosa accadrà dopo l'invio -->
						<div class="mb-6 space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
							<h4 class="text-sm font-bold tracking-wider text-gray-500 uppercase">
								Cosa accadrà dopo l’invio?
							</h4>
							<div class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
								<div class="flex items-start gap-2.5">
									<span
										class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content"
										>1</span
									>
									<span
										>Riceverai una <strong>mail di conferma</strong> con il riepilogo delle risposte inviate.</span
									>
								</div>
								<div class="flex items-start gap-2.5">
									<span
										class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content"
										>2</span
									>
									<span
										>Il CO valuterà disponibilità, competenze e mezzi per comporre la squadra
										Ausiliari.</span
									>
								</div>
								<div class="flex items-start gap-2.5">
									<span
										class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-content"
										>3</span
									>
									<span
										>In caso di esito positivo dovrai versare la <strong>quota di €50</strong> entro 7
										giorni dalla comunicazione del CO.</span
									>
								</div>
							</div>
						</div>

						<!-- Consensi obbligatori -->
						<div
							class="mb-6 space-y-2.5 rounded-xl border border-gray-200 bg-white p-4 text-sm shadow-2xs"
						>
							<div data-field-id="privacy_accepted">
								<label
									class="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 transition hover:bg-gray-50 {errors.privacy_accepted
										? 'bg-red-50 ring-1 ring-red-600'
										: ''}"
								>
									<input
										type="checkbox"
										bind:checked={draft.privacyAccepted}
										onchange={() => clearFieldError('privacy_accepted')}
										class="checkbox checkbox-primary checkbox-sm mt-0.5 border-gray-400 bg-white checked:border-primary checked:bg-primary"
									/>
									<span class="leading-relaxed text-gray-700">
										Dichiaro di aver preso visione dell’<strong
											>Informativa sul Trattamento dei Dati Personali di AISF</strong
										>
										(art. 13 GDPR) su
										<a
											href="https://ai-sf.it/Informativa_Privacy_AISF.pdf"
											target="_blank"
											rel="noopener noreferrer"
											onclick={(e) => e.stopPropagation()}
											class="font-bold text-primary underline"
											>ai-sf.it/Informativa_Privacy_AISF.pdf</a
										>
										e acconsento al trattamento dei dati ai soli fini della selezione e gestione della
										{conferenceTitle}.
									</span>
								</label>
								{#if errors.privacy_accepted}
									<p class="mt-1 px-2 text-sm font-semibold text-red-700">
										{errors.privacy_accepted}
									</p>
								{/if}
							</div>

							<div data-field-id="veridicita_accepted">
								<label
									class="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 transition hover:bg-gray-50 {errors.veridicita_accepted
										? 'bg-red-50 ring-1 ring-red-600'
										: ''}"
								>
									<input
										type="checkbox"
										bind:checked={draft.veridicitaAccepted}
										onchange={() => clearFieldError('veridicita_accepted')}
										class="checkbox checkbox-primary checkbox-sm mt-0.5 border-gray-400 bg-white checked:border-primary checked:bg-primary"
									/>
									<span class="leading-relaxed text-gray-700">
										<strong>Veridicità:</strong> dichiaro che le informazioni del modulo
										corrispondono al vero. Sono consapevole che
										<em>dichiarazioni mendaci comporteranno l’esclusione</em> da {conferenceTitle}.
									</span>
								</label>
								{#if errors.veridicita_accepted}
									<p class="mt-1 px-2 text-sm font-semibold text-red-700">
										{errors.veridicita_accepted}
									</p>
								{/if}
							</div>

							<div data-field-id="impegno_accepted">
								<label
									class="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 transition hover:bg-gray-50 {errors.impegno_accepted
										? 'bg-red-50 ring-1 ring-red-600'
										: ''}"
								>
									<input
										type="checkbox"
										bind:checked={draft.impegnoAccepted}
										onchange={() => clearFieldError('impegno_accepted')}
										class="checkbox checkbox-primary checkbox-sm mt-0.5 border-gray-400 bg-white checked:border-primary checked:bg-primary"
									/>
									<span class="leading-relaxed text-gray-700">
										<strong>Impegno:</strong> se selezionatə, mi impegno a rispettare turni e compiti
										assegnati dal CO e a versare la quota di €50 entro il termine indicato. In caso di
										rinuncia tardiva, il CO potrà riassegnare il posto.
									</span>
								</label>
								{#if errors.impegno_accepted}
									<p class="mt-1 px-2 text-sm font-semibold text-red-700">
										{errors.impegno_accepted}
									</p>
								{/if}
							</div>

							<div data-field-id="sicurezza_accepted">
								<label
									class="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg p-2 transition hover:bg-gray-50 {errors.sicurezza_accepted
										? 'bg-red-50 ring-1 ring-red-600'
										: ''}"
								>
									<input
										type="checkbox"
										bind:checked={draft.sicurezzaAccepted}
										onchange={() => clearFieldError('sicurezza_accepted')}
										class="checkbox checkbox-primary checkbox-sm mt-0.5 border-gray-400 bg-white checked:border-primary checked:bg-primary"
									/>
									<span class="leading-relaxed text-gray-700">
										<strong>Sicurezza & Codice Etico:</strong> mi impegno a seguire le indicazioni di
										sicurezza del CO e il Codice Etico AISF durante tutto l’evento.
									</span>
								</label>
								{#if errors.sicurezza_accepted}
									<p class="mt-1 px-2 text-sm font-semibold text-red-700">
										{errors.sicurezza_accepted}
									</p>
								{/if}
							</div>
						</div>

						<div bind:this={turnstileContainer}></div>

						{#if stepErrorBanner}
							<div
								role="alert"
								class="mb-5 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
							>
								<AlertTriangle class="mt-0.5 size-4 shrink-0 text-red-700" />
								<span>{stepErrorBanner}</span>
							</div>
						{/if}

						{#if submitError}
							<div
								role="alert"
								class="mb-5 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm font-semibold text-red-900"
							>
								<AlertTriangle class="mt-0.5 size-4 shrink-0 text-red-700" />
								<span>{submitError}</span>
							</div>
						{/if}

						<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
							<button
								type="button"
								onclick={() => goToStep(4)}
								class="btn min-h-12 rounded-xl border border-gray-300 bg-white px-5 text-sm font-bold text-gray-700 hover:bg-gray-100"
							>
								<ArrowLeft class="size-4" />
								Indietro
							</button>
							<button
								type="submit"
								disabled={isSubmitting}
								class="btn min-h-12 rounded-xl border-0 bg-linear-to-r from-primary via-accent to-warning px-8 text-sm font-extrabold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60 sm:text-base"
							>
								{#if isSubmitting}
									<span class="loading loading-spinner loading-sm"></span>
									Invio in corso...
								{:else}
									<Send class="size-4" />
									Invia Candidatura Ausiliario
								{/if}
							</button>
						</div>
					</div>
				{/if}
			</form>
		{/if}
	</main>

	<!-- =================================================================== -->
	<!-- MODALE SUCCESSO INVIO                                               -->
	<!-- =================================================================== -->
	{#if submitSuccess}
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="modal-success-title"
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		>
			<div
				class="w-full max-w-lg rounded-3xl border border-primary/20 bg-base-100 p-6 text-center shadow-2xl sm:p-8"
			>
				<div
					class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
				>
					<CheckCircle2 class="size-9" />
				</div>
				<h3 id="modal-success-title" class="font-serif text-2xl font-extrabold text-secondary">
					Candidatura Registrata!
				</h3>
				<p class="mt-2 mb-5 text-sm leading-relaxed text-gray-600">
					Grazie per esserti candidatə come
					<strong>Ausiliario {conferenceTitle} {conferenceLocation}</strong>. Ti abbiamo inviato una
					ricevuta di conferma via email e il Comitato Organizzatore ti contatterà con l’esito.
				</p>
				<div
					class="mb-5 flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950"
				>
					<Mail class="size-4 shrink-0 text-amber-700" />
					<span>Per qualsiasi comunicazione: <strong>{contactEmail}</strong></span>
				</div>
				<button
					type="button"
					onclick={() => {
						submitSuccess = false;
						draft = createEmptyState();
						currentStep = 0;
						localStorage.removeItem(DF);
						window.scrollTo({ top: 0, behavior: 'smooth' });
					}}
					class="btn btn-primary min-h-11 w-full rounded-xl text-sm font-bold text-white"
				>
					Torna all’Inizio
				</button>
			</div>
		</div>
	{/if}

	<!-- =================================================================== -->
	<!-- MODALE DESCRIZIONE RUOLO AUSILIARIO                                 -->
	<!-- =================================================================== -->
	{#if showRuoloModal}
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="modal-ruolo-title"
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		>
			<div
				class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-primary/20 bg-base-100 p-6 shadow-2xl sm:p-8"
			>
				<div class="mb-4 flex items-center justify-between border-b border-gray-200 pb-4">
					<h3 id="modal-ruolo-title" class="font-serif text-xl font-bold text-secondary">
						Cosa fa un Ausiliario {conferenceTitle}
					</h3>
					<button
						type="button"
						onclick={() => (showRuoloModal = false)}
						aria-label="Chiudi finestra"
						class="btn btn-sm btn-square rounded-lg border-0 bg-gray-100 text-gray-600 hover:bg-gray-200"
					>
						<X class="size-4" />
					</button>
				</div>
				<div class="space-y-3.5 text-sm leading-relaxed text-gray-700">
					<p>
						{conferenceTitle} si terrà a {conferenceLocation} dal
						<strong>{conferenceDates}</strong>. Gli Ausiliari sono il braccio operativo del Comitato
						Organizzatore.
					</p>
					<ul class="list-inside list-disc space-y-1.5">
						<li>
							<strong>Accoglienza e registrazione</strong> dei partecipanti e degli ospiti.
						</li>
						<li>
							<strong>Logistica e allestimento</strong> di aule, coffee break, materiali, kit.
						</li>
						<li>
							<strong>Sicurezza e stewarding</strong>: gestione dei flussi, supporto in caso di
							emergenza, presidio degli ingressi.
						</li>
						<li>
							<strong>Spostamenti</strong> tra le sedi e trasporto di materiali, con eventuale auto propria
							(spese rimborsate).
						</li>
						<li><strong>Supporto agli eventi sociali</strong> serali.</li>
					</ul>
					<div class="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">
						<strong>In cambio:</strong> posto garantito fuori dal numero limite di partecipanti, quota
						agevolata di €50 (senza alloggio), partecipazione alla conferenza compatibilmente con i turni.
					</div>
				</div>
			</div>
		</div>
	{/if}
</div>
