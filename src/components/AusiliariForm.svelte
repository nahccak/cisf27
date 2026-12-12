<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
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

	let currentStep = $state(0);
	let showRuoloModal = $state(false);
	let isSubmitting = $state(false);
	let submitError = $state<string | null>(null);
	let submitSuccess = $state(false);
	let turnstileContainer = $state<HTMLElement | null>(null);
	let turnstileToken = $state('');
	let draft = $state<AusiliariFormState>(createEmptyState());
	let stepError = $state<string | null>(null);

	let normalizedCf = $derived(normalizeCodiceFiscale(draft.codiceFiscale));
	let progressPct = $derived(`${(currentStep / (AUSILIARI_STEPS.length - 1)) * 100}%`);
	let summaryDisp = $derived(
		draft.dispTipo === 'piena'
			? 'Completa'
			: draft.dispTipo === 'parziale'
				? 'Parziale (vedi dettagli)'
				: 'Non indicata'
	);
	let summaryAuto = $derived(
		draft.autoDisp === 'si'
			? 'Sì'
			: draft.autoDisp === 'forse'
				? 'Da concordare'
				: draft.autoDisp === 'no'
					? 'No'
					: 'Non indicato'
	);

	onMount(() => {
		const raw = localStorage.getItem(DF);
		if (raw) {
			try {
				const parsed = JSON.parse(raw) as Partial<AusiliariFormState>;
				draft = {
					...createEmptyState(),
					...parsed,
					slotDisp: parsed.slotDisp ?? {},
					extraPrimaDopo: parsed.extraPrimaDopo ?? [],
					ruoliScelti: parsed.ruoliScelti ?? [],
					competenzeScelte: parsed.competenzeScelte ?? [],
					usoAuto: parsed.usoAuto ?? [],
				};
			} catch {
				localStorage.removeItem(DF);
			}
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
		localStorage.setItem(DF, JSON.stringify($state.snapshot(draft)));
	});

	function startRegistrationForm() {
		stepError = null;
		submitError = null;
		draft.introCompleted = true;
		currentStep = 0;
		window.scrollTo({ top: 120, behavior: 'smooth' });
	}

	function backToIntro() {
		stepError = null;
		submitError = null;
		draft.introCompleted = false;
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}

	function validateStep(target: number): boolean {
		stepError = null;
		if (target <= currentStep) return true;

		if (currentStep === 0 && !draft.ruoloAccettato) {
			stepError = 'Spunta la casella per confermare di aver letto e compreso l’impegno del ruolo.';
			return false;
		}

		if (currentStep === 1) {
			if (!draft.firstName.trim() || !draft.lastName.trim()) {
				stepError = 'Inserisci nome e cognome come da documento.';
				return false;
			}
			if (!draft.email.trim() || !isValidEmail(draft.email.trim())) {
				stepError = 'Inserisci un indirizzo email valido.';
				return false;
			}
			if (!draft.cfAtipico && (normalizedCf.length !== 16 || !CF_REGEX.test(normalizedCf))) {
				stepError =
					'Inserisci un Codice Fiscale valido oppure spunta l’opzione per CF non disponibile / non residente.';
				return false;
			}
		}

		return true;
	}

	function goToStep(index: number) {
		if (index < 0 || index >= AUSILIARI_STEPS.length) return;
		if (!validateStep(index)) return;
		currentStep = index;
		window.scrollTo({ top: 120, behavior: 'smooth' });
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
		stepError = null;

		if (!draft.ruoloAccettato) {
			stepError = 'Spunta la casella per confermare di aver letto e compreso l’impegno del ruolo.';
			currentStep = 0;
			return;
		}

		if (
			!draft.firstName.trim() ||
			!draft.lastName.trim() ||
			!draft.email.trim() ||
			!isValidEmail(draft.email.trim()) ||
			(!draft.cfAtipico && (normalizedCf.length !== 16 || !CF_REGEX.test(normalizedCf)))
		) {
			stepError =
				'Controlla i dati anagrafici obbligatori (nome, cognome, email valida e Codice Fiscale o CF atipico).';
			currentStep = 1;
			return;
		}

		if (
			!draft.privacyAccepted ||
			!draft.veridicitaAccepted ||
			!draft.impegnoAccepted ||
			!draft.sicurezzaAccepted
		) {
			submitError =
				'Devi accettare tutte le dichiarazioni obbligatorie prima di inviare la candidatura.';
			return;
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

<div class="w-full">
	{#if !draft.introCompleted}
		<!-- SCHERMATA INIZIALE: SPIEGAZIONE GENERICA + DOCUMENTI + AVVIO FORM -->
		<div class="mb-8 text-center">
			<div class="mb-3 flex flex-wrap items-center justify-center gap-2">
				<span
					class="text-brand-burgundy inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-100/80 px-3.5 py-1 text-xs font-bold tracking-wider uppercase"
				>
					{conferenceLocation} • {conferenceDates}
				</span>
				<span
					class="text-brand-red border-brand-red/20 inline-flex items-center gap-1.5 rounded-full border bg-red-50 px-3.5 py-1 text-xs font-bold tracking-wider uppercase"
				>
					Supporto Operativo · Quota €50
				</span>
			</div>

			<h1 class="text-brand-burgundy font-serif text-3xl font-extrabold tracking-tight sm:text-5xl">
				Ausiliari <span class="text-brand-red">{conferenceTitle}</span>
			</h1>
			<p class="mx-auto mt-2 max-w-2xl text-base font-medium text-gray-600 sm:text-lg">
				Conferenza Italiana degli Studenti di Fisica — <span class="font-bold text-gray-800"
					>AISF</span
				>
			</p>
		</div>

		<div class="mb-6 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
			<h2 class="text-brand-burgundy mb-3 font-serif text-2xl font-bold sm:text-3xl">
				Cosa sono e cosa fanno gli Ausiliari?
			</h2>
			<p class="mb-4 text-sm leading-relaxed text-gray-700 sm:text-base">
				Gli <strong>Ausiliari</strong> sono persone che affiancano il Comitato Organizzatore come
				<strong>supporto operativo</strong> durante {conferenceTitle} a {conferenceLocation}:
				accoglienza e registrazione, logistica e allestimenti, sicurezza e stewarding, spostamenti e
				trasporto materiali, supporto agli eventi sociali. In cambio hanno il
				<strong>posto garantito alla Conferenza</strong> e partecipano alle attività compatibilmente con
				i turni assegnati.
			</p>
			<p class="mb-6 text-xs leading-relaxed text-gray-600 sm:text-sm">
				La quota per gli Ausiliari è di <strong>€50</strong> nella sola formula
				<strong>senza alloggio</strong> (pernottamento a {conferenceLocation} in autonomia e a proprio
				carico, presso {accommodationName} o altra struttura). Per chi mette a disposizione la propria
				auto sono rimborsate le spese documentate (carburante, pedaggi, parcheggi) secondo le modalità
				indicate dal CO. È richiesta la maggiore età, una buona conoscenza dell’italiano e l’iscrizione
				ad AISF.
			</p>

			<div class="mb-7 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
				<div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
					<div class="text-brand-burgundy mb-1 font-bold">Accoglienza & Logistica</div>
					<p class="text-gray-700">
						Check-in partecipanti e ospiti, allestimento e riordino spazi, supporto a coffee break e
						materiali.
					</p>
				</div>
				<div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
					<div class="text-brand-burgundy mb-1 font-bold">Sicurezza & Turni</div>
					<p class="text-gray-700">
						Presidio flussi e accessi, disponibilità su giorni/fasce indicati, turni serali o
						all’alba e riunioni preparatorie.
					</p>
				</div>
				<div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
					<div class="text-brand-burgundy mb-1 font-bold">Mezzi & Rimborsi</div>
					<p class="text-gray-700">
						Supporto ai trasferimenti tra le sedi; spese auto documentate rimborsate dal CO e
						pagamento entro 7 giorni dalla selezione.
					</p>
				</div>
			</div>

			<div class="border-t border-gray-200 pt-6">
				<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
					Documenti di riferimento
				</div>
				<div class="mb-7 flex flex-col flex-wrap gap-3 sm:flex-row">
					<a
						href={ethicsUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="text-brand-burgundy inline-flex items-center justify-between gap-2 rounded-xl border border-amber-900/30 bg-amber-50/60 px-4 py-2.5 text-xs font-bold transition hover:bg-amber-100/70 sm:justify-start sm:text-sm"
					>
						<span>Etica dell’evento (Codice Etico)</span>
						<span class="opacity-70">↗</span>
					</a>

					<a
						href={auxCriteriaPdfUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="text-brand-red border-brand-red/40 inline-flex items-center justify-between gap-2 rounded-xl border bg-red-50/50 px-4 py-2.5 text-xs font-bold transition hover:bg-red-100/60 sm:justify-start sm:text-sm"
					>
						<span>Criteri di iscrizione Ausiliari (PDF)</span>
						<span class="opacity-70">↗</span>
					</a>

					<a
						href={criteriaPageUrl}
						class="inline-flex items-center justify-between gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-50 sm:justify-start sm:text-sm"
					>
						<span>Criteri & Codice Etico sul sito</span>
						<span class="opacity-70">→</span>
					</a>
				</div>

				<div
					class="flex flex-col gap-4 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-between"
				>
					<div class="text-xs text-gray-600">
						<span>Per domande puoi scrivere a </span>
						<a href="mailto:{contactEmail}" class="text-brand-burgundy font-bold underline"
							>{contactEmail}</a
						>.
					</div>

					<button
						type="button"
						onclick={startRegistrationForm}
						class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-7 py-3.5 text-sm font-extrabold text-white shadow-lg transition sm:text-base"
					>
						Compila la candidatura Ausiliari →
					</button>
				</div>
			</div>
		</div>
	{:else}
		<!-- FORM MULTI-STEP AUSILIARI -->
		<div class="mb-8 text-center">
			<div class="mb-3 flex flex-wrap items-center justify-center gap-2">
				<span
					class="text-brand-burgundy inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-100/80 px-3.5 py-1 text-xs font-bold tracking-wider uppercase"
				>
					{conferenceLocation} • {conferenceDates}
				</span>
				<button
					type="button"
					onclick={backToIntro}
					class="cursor-pointer rounded-full border border-gray-300 bg-white px-3 py-1 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
				>
					← Info, Etica & Criteri
				</button>
				<button
					type="button"
					onclick={() => (showRuoloModal = true)}
					class="cursor-pointer rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 transition hover:bg-amber-100"
				>
					Cosa fa un ausiliario
				</button>
			</div>

			<h1 class="text-brand-burgundy font-serif text-3xl font-extrabold tracking-tight sm:text-5xl">
				Iscrizione <span class="text-brand-red">Ausiliari</span>
				{conferenceTitle}
			</h1>
			<p class="mx-auto mt-2 max-w-2xl text-base font-medium text-gray-600 sm:text-lg">
				Conferenza Italiana degli Studenti di Fisica — <span class="font-bold text-gray-800"
					>AISF</span
				>
			</p>
			<div
				class="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white/90 px-4 py-1.5 text-xs text-gray-600"
			>
				<span class="text-brand-red font-bold">Lingua ufficiale: Italiano</span>
				<span class="text-gray-300">|</span>
				<span>
					La Conferenza è interamente in italiano:
					<strong>è essenziale un’ottima padronanza</strong> almeno passiva.
				</span>
			</div>

			<div class="mx-auto mt-7 max-w-3xl">
				<div class="relative flex items-center justify-between">
					<div
						class="bg-gray-200/80 absolute top-1/2 left-0 -z-10 h-1 w-full -translate-y-1/2 rounded"
					></div>
					<div
						class="bg-brand-red absolute top-1/2 left-0 -z-10 h-1 -translate-y-1/2 rounded transition-all duration-300"
						style="width: {progressPct}"
					></div>

					{#each AUSILIARI_STEPS as step (step.index)}
						<button
							type="button"
							onclick={() => goToStep(step.index)}
							class="group flex cursor-pointer flex-col items-center focus:outline-none"
						>
							<div
								class="flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold shadow-md transition group-hover:scale-105 {step.index ===
								currentStep
									? 'bg-brand-red border-white text-white'
									: step.index < currentStep
										? 'border-white bg-emerald-600 text-white'
										: 'border-gray-300 bg-white text-gray-600'}"
							>
								{step.number}
							</div>
							<span
								class="mt-1.5 hidden text-[11px] sm:block {step.index === currentStep
									? 'text-brand-burgundy font-bold'
									: step.index < currentStep
										? 'font-semibold text-emerald-800'
										: 'font-semibold text-gray-500'}"
							>
								{step.shortLabel}
							</span>
						</button>
					{/each}
				</div>
			</div>
		</div>

		{#if stepError}
			<div class="alert alert-warning mb-6 text-xs shadow-sm sm:text-sm">
				<span>{stepError}</span>
			</div>
		{/if}

		<form onsubmit={handleSubmit}>
			{#if currentStep === 0}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-800"
						>
							01
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Il Ruolo & la Quota
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">
								Leggi cosa significa essere Ausiliario prima di candidarti
							</p>
						</div>
					</div>

					<div
						class="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm leading-relaxed text-amber-950"
					>
						Gli <strong>Ausiliari</strong> sono persone che affiancano il Comitato Organizzatore
						come
						<strong>supporto operativo durante la conferenza</strong>: accoglienza, logistica,
						allestimenti, sicurezza e stewarding, spostamenti. In cambio hanno il
						<strong>posto garantito, al di fuori del numero limite di partecipanti</strong>, e
						partecipano alla conferenza.
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Quota di partecipazione
					</div>
					<div
						class="flex flex-col gap-4 rounded-2xl border-2 border-amber-600 bg-amber-50/20 p-5 shadow-xs sm:flex-row sm:items-center"
					>
						<div class="flex-1">
							<span
								class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold tracking-wider text-amber-800 uppercase"
								>Posto garantito</span
							>
							<div class="text-brand-burgundy mt-2 font-serif text-xl font-bold">
								Senza Alloggio — Quota Agevolata Ausiliari
							</div>
							<p class="mt-1 text-xs text-gray-600">
								Partecipazione a tutti gli eventi, conferenze e kit. Pernottamento in piena
								autonomia a {conferenceLocation} ({accommodationName} o altra soluzione a carico tuo).
								È l’<strong>unica formula</strong> prevista per gli Ausiliari.
							</p>
						</div>
						<div class="text-3xl font-extrabold text-amber-700">€50</div>
					</div>

					<div
						class="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950"
					>
						<div>
							<strong>Rimborso spese per chi mette a disposizione l’auto:</strong> chi ci mette a disposizione
							il proprio mezzo vedrà rimborsate le spese (carburante, pedaggi, parcheggi). Le modalità
							e i massimali verranno comunicati dal CO.
						</div>
					</div>

					<label
						class="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:bg-gray-50/60"
					>
						<input
							type="checkbox"
							bind:checked={draft.ruoloAccettato}
							class="text-brand-red mt-0.5 rounded"
						/>
						<span class="text-xs text-gray-700"
							>Ho letto la descrizione del ruolo e sono consapevole che l’Ausiliario
							<strong>lavora attivamente per il CO</strong> durante la conferenza, con turni e
							compiti assegnati dal CO, e che il posto è garantito
							<strong>solo a fronte dell’impegno effettivo</strong>.</span
						>
					</label>

					<div
						class="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-xs text-amber-950"
					>
						<span class="shrink-0 text-sm font-black text-amber-700">!</span>
						<div>
							<strong>Avvertenza:</strong>
							<em>qualsiasi dichiarazione non veritiera comporterà il rigetto della candidatura</em
							>. Se commetti un errore, scrivi subito al CO:
							<a href="mailto:{contactEmail}" class="text-brand-burgundy font-bold underline"
								>{contactEmail}</a
							>.
						</div>
					</div>

					<div class="mt-8 flex justify-end">
						<button
							type="button"
							onclick={() => goToStep(1)}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-white shadow transition"
						>
							Continua: Chi sei? →
						</button>
					</div>
				</div>
			{/if}

			{#if currentStep === 1}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-900"
						>
							02
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Dati Anagrafici & AISF
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">Chi sei e da dove vieni</p>
						</div>
					</div>

					<div class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-nome"
								>Nome (da documento) *</label
							>
							<input
								id="aus-nome"
								type="text"
								bind:value={draft.firstName}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Laura"
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-cognome"
								>Cognome (da documento) *</label
							>
							<input
								id="aus-cognome"
								type="text"
								bind:value={draft.lastName}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Bassi"
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-email"
								>Email per comunicazioni {conferenceTitle} *</label
							>
							<input
								id="aus-email"
								type="email"
								bind:value={draft.email}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="nome.cognome@studio.unibo.it"
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-tel"
								>Numero di telefono (per contatto durante l’evento)</label
							>
							<input
								id="aus-tel"
								type="tel"
								bind:value={draft.phone}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="+39 ..."
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-cf"
								>Codice Fiscale *</label
							>
							<input
								id="aus-cf"
								type="text"
								bind:value={draft.codiceFiscale}
								disabled={draft.cfAtipico}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs uppercase focus:outline-none disabled:bg-gray-100"
								placeholder="RSSMRA90A01A944X"
							/>
							<label class="mt-2 flex cursor-pointer items-center gap-2 text-xs text-gray-600">
								<input
									type="checkbox"
									bind:checked={draft.cfAtipico}
									class="text-brand-red rounded"
								/>
								<span>Codice fiscale non disponibile / Non residente</span>
							</label>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-badge"
								>Soprannome per il Badge (Facoltativo)</label
							>
							<input
								id="aus-badge"
								type="text"
								bind:value={draft.badgeName}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Come vuoi essere chiamatə?"
							/>
						</div>
						<div class="sm:col-span-2">
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-pronomi"
								>Pronomi (Facoltativo)</label
							>
							<input
								id="aus-pronomi"
								type="text"
								bind:value={draft.pronouns}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. lui, lei, lə, they/them..."
							/>
						</div>
					</div>

					<div class="mb-6">
						<span class="mb-1 block text-xs font-bold text-gray-800">Genere (Facoltativo)</span>
						<div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
							{#each GENERI_OPTIONS as g (g)}
								<label
									class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-2.5 text-xs transition {draft.gender ===
									g
										? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
										: 'hover:border-brand-red border-gray-200'}"
								>
									<input
										type="radio"
										name="genere"
										value={g}
										bind:group={draft.gender}
										class="text-brand-red"
									/>
									<span>{g}</span>
								</label>
							{/each}
						</div>
						{#if draft.gender === 'Altro'}
							<div class="mt-2">
								<input
									type="text"
									bind:value={draft.genderOther}
									class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
									placeholder="Specifica (facoltativo)..."
								/>
							</div>
						{/if}
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Percorso di studi / lavoro
					</div>
					<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-uni"
								>Ateneo / Università</label
							>
							<input
								id="aus-uni"
								type="text"
								bind:value={draft.university}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Università di Bologna"
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-corso"
								>Corso di Laurea</label
							>
							<input
								id="aus-corso"
								type="text"
								bind:value={draft.degreeCourse}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Laurea in Fisica..."
							/>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-livello"
								>Livello di studio attuale</label
							>
							<select
								id="aus-livello"
								bind:value={draft.studyLevel}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								{#each LIVELLI_STUDIO_AUSILIARI_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-citta"
								>Città di residenza / domicilio durante l’evento</label
							>
							<input
								id="aus-citta"
								type="text"
								bind:value={draft.city}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Bologna (zona Navile)"
							/>
						</div>
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Associazione AISF
					</div>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-aisf"
								>Sei iscrittə ad AISF?</label
							>
							<select
								id="aus-aisf"
								bind:value={draft.aisfMember}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								<option value="si">Sì</option>
								<option value="no">No</option>
							</select>
						</div>
						{#if draft.aisfMember === 'si'}
							<div>
								<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-lc"
									>Comitato Locale di appartenenza</label
								>
								<input
									id="aus-lc"
									type="text"
									bind:value={draft.aisfLc}
									class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
									placeholder="Es. LC Bologna"
								/>
							</div>
						{/if}
					</div>

					<div class="mt-8 flex justify-between">
						<button
							type="button"
							onclick={() => goToStep(0)}
							class="cursor-pointer rounded-xl border border-gray-300 px-5 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
						>
							← Indietro
						</button>
						<button
							type="button"
							onclick={() => goToStep(2)}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-white shadow transition"
						>
							Continua: Disponibilità →
						</button>
					</div>
				</div>
			{/if}

			{#if currentStep === 2}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-sm font-bold text-purple-900"
						>
							03
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Disponibilità di Tempo
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">
								Serve per costruire i turni: sii realista, preferiamo saperlo ora
							</p>
						</div>
					</div>

					<span class="mb-2 block text-xs font-bold text-gray-800">
						Hai <strong>completa disponibilità</strong> dal {conferenceDates} 2027 (mattina, pomeriggio
						e sera)?
					</span>
					<div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
						<label
							class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-3 text-xs {draft.dispTipo ===
							'piena'
								? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
								: 'hover:border-brand-red border-gray-200'}"
						>
							<input
								type="radio"
								name="disp"
								value="piena"
								bind:group={draft.dispTipo}
								class="text-brand-red"
							/>
							<span>Sì, completa disponibilità per tutta la conferenza</span>
						</label>
						<label
							class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-3 text-xs {draft.dispTipo ===
							'parziale'
								? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
								: 'hover:border-brand-red border-gray-200'}"
						>
							<input
								type="radio"
								name="disp"
								value="parziale"
								bind:group={draft.dispTipo}
								class="text-brand-red"
							/>
							<span>No, ho disponibilità parziale</span>
						</label>
					</div>

					{#if draft.dispTipo === 'parziale'}
						<div class="mb-4 space-y-4 rounded-2xl border border-purple-200 bg-purple-50/40 p-4">
							<div>
								<span class="mb-2 block text-xs font-bold text-gray-800">
									In quali giorni e fasce orarie sei disponibile? (spunta tutto ciò che vale)
								</span>
								<div class="overflow-x-auto">
									<table class="w-full border-separate border-spacing-1 text-center text-xs">
										<thead>
											<tr>
												<th></th>
												{#each FASCE_DISP as fascia (fascia)}
													<th class="text-brand-burgundy p-1 font-bold">{fascia}</th>
												{/each}
											</tr>
										</thead>
										<tbody>
											{#each GIORNI_DISP as giorno (giorno)}
												<tr>
													<th class="p-1 text-left font-bold whitespace-nowrap text-gray-700"
														>{giorno}</th
													>
													{#each FASCE_DISP as fascia (fascia)}
														{@const slotKey = `${giorno}__${fascia}`}
														<td class="rounded-lg border border-gray-200 bg-white p-2">
															<input
																type="checkbox"
																bind:checked={draft.slotDisp[slotKey]}
																class="text-brand-red rounded"
															/>
														</td>
													{/each}
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							</div>
							<div>
								<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-vincoli">
									Quali sono i tuoi vincoli? (lezioni, esami, lavoro, treni di ritorno...)
								</label>
								<textarea
									id="aus-vincoli"
									rows="3"
									bind:value={draft.vincoliDisp}
									class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
									placeholder="Es. Giovedì ho un esame al mattino, devo ripartire venerdì alle 18..."
								></textarea>
							</div>
						</div>
					{/if}

					<div class="text-brand-burgundy mt-6 mb-3 text-xs font-bold tracking-wider uppercase">
						Prima e dopo l’evento
					</div>
					<div class="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
						{#each EXTRA_PRIMA_DOPO_OPTIONS as item (item)}
							<label
								class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-3 text-xs {draft.extraPrimaDopo.includes(
									item
								)
									? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
									: 'hover:border-brand-red border-gray-200'}"
							>
								<input
									type="checkbox"
									value={item}
									bind:group={draft.extraPrimaDopo}
									class="text-brand-red rounded"
								/>
								<span>{item}</span>
							</label>
						{/each}
					</div>

					<div>
						<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-riunioni">
							Disponibilità a riunioni (online) di preparazione prima dell’evento
						</label>
						<select
							id="aus-riunioni"
							bind:value={draft.riunioniOnline}
							class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
						>
							<option value="">Seleziona...</option>
							{#each RIUNIONI_ONLINE_OPTIONS as opt (opt.value)}
								<option value={opt.value}>{opt.label}</option>
							{/each}
						</select>
					</div>

					<div class="mt-8 flex justify-between">
						<button
							type="button"
							onclick={() => goToStep(1)}
							class="cursor-pointer rounded-xl border border-gray-300 px-5 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
						>
							← Indietro
						</button>
						<button
							type="button"
							onclick={() => goToStep(3)}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-white shadow transition"
						>
							Continua: Competenze →
						</button>
					</div>
				</div>
			{/if}

			{#if currentStep === 3}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-sm font-bold text-red-900"
						>
							04
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Competenze & Esperienze
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">Dove sei più utile al CO?</p>
						</div>
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Esperienza nella gestione di eventi
					</div>
					<div class="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-exp-eventi">
								Hai già partecipato all’organizzazione di eventi?
							</label>
							<select
								id="aus-exp-eventi"
								bind:value={draft.expEventi}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								{#each EXP_EVENTI_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-exp-cisf">
								Hai già partecipato / collaborato a edizioni di CISF o eventi AISF?
							</label>
							<select
								id="aus-exp-cisf"
								bind:value={draft.expCisf}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								{#each EXP_CISF_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
					</div>

					{#if draft.expEventi && draft.expEventi !== 'no'}
						<div class="mb-6">
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-exp-dettagli">
								Descrivi le tue esperienze (evento, anno, ruolo, cosa facevi, quanti partecipanti
								circa)
							</label>
							<textarea
								id="aus-exp-dettagli"
								rows="4"
								bind:value={draft.expDettagli}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Staff alla Notte dei Ricercatori 2025: accoglienza e gestione code, ~800 persone..."
							></textarea>
						</div>
					{/if}

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Dove puoi aiutarci? (scegli quanti vuoi)
					</div>
					<div class="mb-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
						{#each RUOLI_DISPONIBILI as ruolo (ruolo)}
							<label
								class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-2.5 text-xs {draft.ruoliScelti.includes(
									ruolo
								)
									? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
									: 'hover:border-brand-red border-gray-200'}"
							>
								<input
									type="checkbox"
									value={ruolo}
									bind:group={draft.ruoliScelti}
									class="text-brand-red rounded"
								/>
								<span>{ruolo}</span>
							</label>
						{/each}
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Competenze utili per organizzazione e sicurezza
					</div>
					<div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
						{#each COMPETENZE_DISPONIBILI as comp (comp)}
							<label
								class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-2.5 text-xs {draft.competenzeScelte.includes(
									comp
								)
									? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
									: 'hover:border-brand-red border-gray-200'}"
							>
								<input
									type="checkbox"
									value={comp}
									bind:group={draft.competenzeScelte}
									class="text-brand-red rounded"
								/>
								<span>{comp}</span>
							</label>
						{/each}
					</div>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-inglese">
								Livello di inglese (per ospiti / partner internazionali)
							</label>
							<select
								id="aus-inglese"
								bind:value={draft.inglese}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								{#each INGLESE_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-altre-comp">
								Altre competenze o strumenti che ritieni utili (Facoltativo)
							</label>
							<input
								id="aus-altre-comp"
								type="text"
								bind:value={draft.altreCompetenze}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. foto/video, grafica, bricolage, elettricista..."
							/>
						</div>
					</div>

					<div class="mt-8 flex justify-between">
						<button
							type="button"
							onclick={() => goToStep(2)}
							class="cursor-pointer rounded-xl border border-gray-300 px-5 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
						>
							← Indietro
						</button>
						<button
							type="button"
							onclick={() => goToStep(4)}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-white shadow transition"
						>
							Continua: Mezzi & Logistica →
						</button>
					</div>
				</div>
			{/if}

			{#if currentStep === 4}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-sm font-bold text-emerald-900"
						>
							05
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Mezzi, Logistica & Safe
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">
								Auto a disposizione, patente, alimentazione ed esigenze di sicurezza
							</p>
						</div>
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Auto / mezzo di trasporto
					</div>
					<span class="mb-2 block text-xs font-bold text-gray-800">
						Hai un’auto (o altro mezzo) che puoi mettere a disposizione del CO durante l’evento?
					</span>
					<div class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
						{#each AUTO_DISP_OPTIONS as op (op.value)}
							<label
								class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-3 text-xs {draft.autoDisp ===
								op.value
									? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
									: 'hover:border-brand-red border-gray-200'}"
							>
								<input
									type="radio"
									name="auto"
									value={op.value}
									bind:group={draft.autoDisp}
									class="text-brand-red"
								/>
								<span>{op.label}</span>
							</label>
						{/each}
					</div>

					{#if draft.autoDisp && draft.autoDisp !== 'no'}
						<div class="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div>
									<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-mezzo"
										>Tipo di mezzo</label
									>
									<select
										id="aus-mezzo"
										bind:value={draft.tipoMezzo}
										class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
									>
										<option value="">Seleziona...</option>
										{#each TIPO_MEZZO_OPTIONS as opt (opt.value)}
											<option value={opt.value}>{opt.label}</option>
										{/each}
									</select>
								</div>
								<div>
									<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-posti"
										>Posti disponibili (autista escluso) e capienza bagagliaio</label
									>
									<input
										id="aus-posti"
										type="text"
										bind:value={draft.postiBagagliaio}
										class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
										placeholder="Es. 4 posti, bagagliaio grande"
									/>
								</div>
								<div>
									<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-anni-patente"
										>Da quanti anni hai la patente B?</label
									>
									<input
										id="aus-anni-patente"
										type="number"
										min="0"
										bind:value={draft.anniPatente}
										class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
										placeholder="Es. 3"
									/>
								</div>
								<div>
									<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-assicurazione"
										>La polizza assicurativa copre guidatori diversi dal proprietario?</label
									>
									<select
										id="aus-assicurazione"
										bind:value={draft.assicurazioneTerzi}
										class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
									>
										<option value="">Seleziona...</option>
										{#each ASSICURAZIONE_TERZI_OPTIONS as opt (opt.value)}
											<option value={opt.value}>{opt.label}</option>
										{/each}
									</select>
								</div>
								<div class="sm:col-span-2">
									<span class="mb-1 block text-xs font-bold text-gray-800"
										>Disponibilità: trasporto materiali, navette tra le sedi, trasferimento ospiti?</span
									>
									<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
										{#each USO_AUTO_OPTIONS as uso (uso)}
											<label
												class="flex cursor-pointer items-center gap-2 rounded-xl border bg-white p-2.5 text-xs {draft.usoAuto.includes(
													uso
												)
													? 'border-brand-red text-brand-burgundy bg-red-50/50 font-bold'
													: 'hover:border-brand-red border-gray-200'}"
											>
												<input
													type="checkbox"
													value={uso}
													bind:group={draft.usoAuto}
													class="text-brand-red rounded"
												/>
												<span>{uso}</span>
											</label>
										{/each}
									</div>
								</div>
							</div>
							<p class="mt-3 text-[11px] text-emerald-900">
								Le spese documentate (carburante, pedaggi, parcheggio) verranno rimborsate dal CO
								secondo le modalità comunicate in seguito.
							</p>
						</div>
					{/if}

					<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-patente"
								>Hai la patente B?</label
							>
							<select
								id="aus-patente"
								bind:value={draft.patenteB}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								<option value="Sì">Sì</option>
								<option value="No">No</option>
							</select>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-spostamenti"
								>Come ti sposterai a {conferenceLocation} durante l’evento?</label
							>
							<select
								id="aus-spostamenti"
								bind:value={draft.spostamentiBologna}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								<option value="">Seleziona...</option>
								{#each SPOSTAMENTI_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Alimentazione
					</div>
					<div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-dieta"
								>Regime alimentare principale</label
							>
							<select
								id="aus-dieta"
								bind:value={draft.dieta}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
							>
								{#each DIETA_OPTIONS as opt (opt.value)}
									<option value={opt.value}>{opt.label}</option>
								{/each}
							</select>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-allergie"
								>Allergie o intolleranze alimentari (Facoltativo)</label
							>
							<input
								id="aus-allergie"
								type="text"
								bind:value={draft.allergie}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. glutine, frutta a guscio..."
							/>
						</div>
					</div>

					<div class="text-brand-burgundy mb-3 text-xs font-bold tracking-wider uppercase">
						Sicurezza & Accessibilità
					</div>
					<div class="space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-4">
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-limitazioni">
								Eventuali limitazioni fisiche che incidono sui compiti (es. sollevare pesi, stare in
								piedi a lungo) — Facoltativo
							</label>
							<textarea
								id="aus-limitazioni"
								rows="2"
								bind:value={draft.limitazioniFisiche}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Trattate in via confidenziale dal CO..."></textarea>
						</div>
						<div>
							<label class="mb-1 block text-xs font-bold text-gray-800" for="aus-emergenza"
								>Contatto di emergenza (nome e telefono)</label
							>
							<input
								id="aus-emergenza"
								type="text"
								bind:value={draft.contattoEmergenza}
								class="focus:border-brand-red w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs focus:outline-none"
								placeholder="Es. Mario Rossi, +39 ..."
							/>
						</div>
					</div>

					<div class="mt-8 flex justify-between">
						<button
							type="button"
							onclick={() => goToStep(3)}
							class="cursor-pointer rounded-xl border border-gray-300 px-5 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
						>
							← Indietro
						</button>
						<button
							type="button"
							onclick={() => goToStep(5)}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-6 py-3 text-sm font-bold text-white shadow transition"
						>
							Continua: Riepilogo →
						</button>
					</div>
				</div>
			{/if}

			{#if currentStep === 5}
				<div class="mb-8 rounded-3xl border border-amber-900/20 bg-white/95 p-6 shadow-sm sm:p-10">
					<div class="mb-6 flex items-center gap-3">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-sm font-bold text-green-900"
						>
							06
						</div>
						<div>
							<h2 class="text-brand-burgundy font-serif text-2xl font-bold sm:text-3xl">
								Motivazione & Invio Candidatura
							</h2>
							<p class="text-xs text-gray-600 sm:text-sm">Ultimo passo prima di inviare</p>
						</div>
					</div>

					<div class="mb-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
						<div class="mb-1 flex items-center justify-between">
							<label class="text-brand-burgundy text-xs font-bold" for="aus-motivazione">
								Perché vuoi fare l’Ausiliario? Cosa puoi portare al CO?
							</label>
							<span class="font-mono text-[11px] text-gray-500"
								>{draft.motivazione.length} / {MOTIVATION_MAX_LENGTH}</span
							>
						</div>
						<textarea
							id="aus-motivazione"
							rows="4"
							maxlength={MOTIVATION_MAX_LENGTH}
							bind:value={draft.motivazione}
							class="focus:border-brand-red w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs focus:outline-none"
							placeholder="Raccontaci in poche righe la tua motivazione..."></textarea>
					</div>

					<div class="mb-6 rounded-2xl border border-gray-200 bg-gray-50 p-4">
						<h3 class="mb-3 font-sans text-xs font-bold tracking-wider text-gray-600 uppercase">
							Mini-Riepilogo
						</h3>
						<div class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
							<div class="rounded-xl border border-gray-200 bg-white p-3">
								<span class="block text-[10px] text-gray-400 uppercase">Quota</span>
								<strong class="text-brand-burgundy text-sm">€50 — Senza alloggio</strong>
							</div>
							<div class="rounded-xl border border-gray-200 bg-white p-3">
								<span class="block text-[10px] text-gray-400 uppercase">Disponibilità</span>
								<strong class="text-brand-burgundy text-sm">{summaryDisp}</strong>
							</div>
							<div class="rounded-xl border border-gray-200 bg-white p-3">
								<span class="block text-[10px] text-gray-400 uppercase">Auto a disposizione</span>
								<strong class="text-brand-burgundy text-sm">{summaryAuto}</strong>
							</div>
						</div>
					</div>

					<div class="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
						<h4 class="mb-3 text-xs font-bold tracking-wider text-gray-500 uppercase">
							Cosa accadrà dopo l’invio?
						</h4>
						<div class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
							<div class="flex items-start gap-2">
								<span
									class="bg-brand-red flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
									>1</span
								>
								<span
									>Riceverai una <strong>mail di conferma</strong> con il riepilogo delle risposte.</span
								>
							</div>
							<div class="flex items-start gap-2">
								<span
									class="bg-brand-red flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
									>2</span
								>
								<span
									>Il CO valuterà disponibilità, competenze e mezzi per comporre la squadra.</span
								>
							</div>
							<div class="flex items-start gap-2">
								<span
									class="bg-brand-red flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
									>3</span
								>
								<span
									>In caso di esito positivo dovrai versare la <strong>quota di €50</strong> entro 7 giorni
									dalla comunicazione del CO.</span
								>
							</div>
						</div>
					</div>

					<div class="mb-6 space-y-3 rounded-xl border border-gray-200 bg-white p-4 text-xs">
						<label class="flex cursor-pointer items-start gap-2.5">
							<input
								type="checkbox"
								bind:checked={draft.privacyAccepted}
								class="text-brand-red mt-0.5 rounded"
							/>
							<span class="text-gray-700"
								>Dichiaro di aver preso visione dell’<strong
									>Informativa sul Trattamento dei Dati Personali di AISF</strong
								>
								(art. 13 GDPR) su
								<a
									href="https://ai-sf.it/Informativa_Privacy_AISF.pdf"
									target="_blank"
									rel="noopener noreferrer"
									class="text-brand-red font-bold underline"
									>ai-sf.it/Informativa_Privacy_AISF.pdf</a
								>
								e acconsento al trattamento dei dati ai soli fini della selezione e gestione della
								{conferenceTitle}.</span
							>
						</label>
						<label class="flex cursor-pointer items-start gap-2.5">
							<input
								type="checkbox"
								bind:checked={draft.veridicitaAccepted}
								class="text-brand-red mt-0.5 rounded"
							/>
							<span class="text-gray-700"
								><strong>Veridicità:</strong> dichiaro che le informazioni del modulo corrispondono
								al vero. Sono consapevole che
								<em>dichiarazioni mendaci comporteranno l’esclusione</em> da {conferenceTitle}.</span
							>
						</label>
						<label class="flex cursor-pointer items-start gap-2.5">
							<input
								type="checkbox"
								bind:checked={draft.impegnoAccepted}
								class="text-brand-red mt-0.5 rounded"
							/>
							<span class="text-gray-700"
								><strong>Impegno:</strong> se selezionatə, mi impegno a rispettare turni e compiti assegnati
								dal CO e a versare la quota di €50 entro il termine indicato. In caso di rinuncia tardiva,
								il CO potrà riassegnare il posto.</span
							>
						</label>
						<label class="flex cursor-pointer items-start gap-2.5">
							<input
								type="checkbox"
								bind:checked={draft.sicurezzaAccepted}
								class="text-brand-red mt-0.5 rounded"
							/>
							<span class="text-gray-700"
								><strong>Sicurezza:</strong> mi impegno a seguire le indicazioni di sicurezza del CO e
								il Codice Etico AISF durante tutto l’evento.</span
							>
						</label>
					</div>

					<div bind:this={turnstileContainer}></div>

					<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
						<button
							type="button"
							onclick={() => goToStep(4)}
							class="cursor-pointer rounded-xl border border-gray-300 px-5 py-2.5 text-xs font-bold text-gray-700 transition hover:bg-gray-100"
						>
							← Indietro
						</button>
						<button
							type="submit"
							disabled={isSubmitting}
							class="bg-brand-red hover:bg-brand-burgundy cursor-pointer rounded-xl px-8 py-3.5 text-sm font-extrabold text-white shadow-lg transition disabled:opacity-60 sm:text-base"
						>
							{isSubmitting ? 'Invio in corso...' : 'Invia Candidatura Ausiliario'}
						</button>
					</div>
				</div>
			{/if}
		</form>
	{/if}

	{#if submitError}
		<div class="alert alert-error mb-6 text-xs sm:text-sm">
			<span>{submitError}</span>
		</div>
	{/if}

	{#if submitSuccess}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		>
			<div
				class="w-full max-w-lg rounded-3xl border border-amber-900/20 bg-white p-6 text-center shadow-2xl sm:p-8"
			>
				<div
					class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-700"
				>
					✓
				</div>
				<h3 class="mb-2 font-serif text-2xl font-extrabold text-gray-900">
					Candidatura Registrata!
				</h3>
				<p class="mb-4 text-xs text-gray-600 sm:text-sm">
					Grazie per esserti candidatə come
					<strong>Ausiliario {conferenceTitle} {conferenceLocation}</strong>. Ti abbiamo inviato una
					ricevuta di conferma via email e il CO ti contatterà con l’esito.
				</p>
				<button
					type="button"
					onclick={() => {
						submitSuccess = false;
						draft = createEmptyState();
						currentStep = 0;
						localStorage.removeItem(DF);
					}}
					class="bg-brand-red hover:bg-brand-burgundy w-full cursor-pointer rounded-xl py-2.5 text-xs font-bold text-white transition"
				>
					Torna all’Inizio
				</button>
			</div>
		</div>
	{/if}

	{#if showRuoloModal}
		<div
			class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		>
			<div
				class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-900/20 bg-white p-6 shadow-2xl sm:p-8"
			>
				<div class="mb-4 flex items-center justify-between border-b border-gray-200 pb-4">
					<h3 class="text-brand-burgundy font-serif text-xl font-bold">
						Cosa fa un Ausiliario {conferenceTitle}
					</h3>
					<button
						type="button"
						onclick={() => (showRuoloModal = false)}
						class="h-8 w-8 cursor-pointer rounded-lg bg-gray-100 font-bold text-gray-600 hover:bg-gray-200"
						>✕</button
					>
				</div>
				<div class="space-y-3 text-sm leading-relaxed text-gray-700">
					<p>
						{conferenceTitle} si terrà a {conferenceLocation} dal
						<strong>{conferenceDates}</strong>. Gli Ausiliari sono il braccio operativo del Comitato
						Organizzatore.
					</p>
					<ul class="list-inside list-disc space-y-1">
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
					<p class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
						<strong>In cambio:</strong> posto garantito fuori dal numero limite di partecipanti, quota
						agevolata di €50 (senza alloggio), partecipazione alla conferenza compatibilmente con i turni.
					</p>
				</div>
			</div>
		</div>
	{/if}
</div>
