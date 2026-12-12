<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import {
		Check,
		ArrowRight,
		ArrowLeft,
		User,
		Mail,
		Phone,
		ClipboardList,
		AlertCircle,
		CalendarDays,
		ShieldCheck,
		IdCard,
	} from '@lucide/svelte';
	import {
		AUSILIARI_ROLI_OPTIONS,
		SUPPORT_TIPOLOGIA_OPTIONS,
		AUSILIARI_STEPS,
		type StepMeta,
	} from '../data/ausiliariData';
	import {
		AUSILIARI_DRAFT_STORAGE_KEY as DF,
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

	const CF = /^[A-Za-z]{6}[0-9]{2}[ABCDEHLMPRST][0-9a-zA-Z][0-9]{3}[A-Z]$/i;
	const MAX_STEP = AUSILIARI_STEPS.length - 1;

	interface AusiliariFormState {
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

	function createEmptyFormState(): AusiliariFormState {
		return {
			firstName: '',
			lastName: '',
			email: '',
			codiceFiscale: '',
			cfAtipico: false,
			phone: '',
			ruolo: '',
			tipoSupporto: '',
			arrivoDa: '',
			partenzaA: '',
			motivazione: '',
			privacyAccepted: false,
			veridicitaAccepted: false,
		};
	}

	let {
		cms,
		contactEmail = 'cisf27@ai-sf.it',
	}: {
		cms?: Record<string, string>;
		contactEmail?: string;
	} = $props();

	function t(key: string): string {
		return cms?.[key] ?? key;
	}

	function getStepLabel(step: StepMeta): string {
		return t(step.shortLabel || step.fullLabel);
	}

	let currentStep: number = $state(0);
	let isSubmitting: boolean = $state(false);
	let submitError: string | null = $state(null);
	let submitSuccess: boolean = $state(false);
	let turnstileContainer = $state<HTMLElement | null>(null);
	let turnstileToken: string = $state('');
	let draft = $state<AusiliariFormState>(createEmptyFormState());

	onMount(() => {
		const raw = localStorage.getItem(DF);
		if (raw) {
			try {
				const parsed = JSON.parse(raw) as Partial<AusiliariFormState>;
				draft = { ...createEmptyFormState(), ...parsed };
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
		const snapshot: AusiliariFormState = {
			firstName: draft.firstName,
			lastName: draft.lastName,
			email: draft.email,
			codiceFiscale: draft.codiceFiscale,
			cfAtipico: draft.cfAtipico,
			phone: draft.phone,
			ruolo: draft.ruolo,
			tipoSupporto: draft.tipoSupporto,
			arrivoDa: draft.arrivoDa,
			partenzaA: draft.partenzaA,
			motivazione: draft.motivazione,
			privacyAccepted: draft.privacyAccepted,
			veridicitaAccepted: draft.veridicitaAccepted,
		};
		localStorage.setItem(DF, JSON.stringify(snapshot));
	});

	let cfError: string | null = $state(null);
	let emailError: string | null = $state(null);
	let firstNameErr = $state(false);
	let lastNameErr = $state(false);
	let ruoloErr = $state(false);
	let tipolErr = $state(false);
	let privacyErr = $state<string | null>(null);
	let veridErr = $state<string | null>(null);

	let nCF = $derived(normalizeCodiceFiscale(draft.codiceFiscale));

	async function nextStep(): Promise<boolean> {
		submitError = null;
		if (currentStep === 0) {
			firstNameErr = !draft.firstName.trim();
			lastNameErr = !draft.lastName.trim();
			emailError =
				!draft.email.trim() || !isValidEmail(draft.email.trim()) ? t('required_field') : null;
			if (firstNameErr || lastNameErr || emailError) return false;
			const cf = nCF;
			if (!draft.cfAtipico && (cf.length !== 16 || !CF.test(cf))) {
				cfError = t('cf_error');
				return false;
			}
			cfError = null;
		}
		if (currentStep === 1) {
			ruoloErr = !draft.ruolo;
			tipolErr = !draft.tipoSupporto;
			if (ruoloErr || tipolErr) return false;
		}
		if (currentStep < MAX_STEP) {
			currentStep += 1;
		}
		return true;
	}

	function handlePrev() {
		if (currentStep > 0) {
			currentStep -= 1;
			submitError = null;
		}
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (isSubmitting) return;
		privacyErr = !draft.privacyAccepted ? t('required_field') : null;
		veridErr = !draft.veridicitaAccepted ? t('required_field') : null;
		if (!draft.privacyAccepted || !draft.veridicitaAccepted) return;

		let token = turnstileToken;
		if (hasTurnstileConfigured() && !token) {
			try {
				token = await obtainTurnstileToken(turnstileContainer, 'ausiliari_registration');
				turnstileToken = token;
			} catch (err) {
				submitError = err instanceof Error ? err.message : 'Errore CAPTCHA';
				return;
			}
		}

		const payload: AusiliariPayload = {
			turnstileToken: token || undefined,
			firstName: draft.firstName.trim(),
			lastName: draft.lastName.trim(),
			email: draft.email.trim(),
			codiceFiscale: nCF,
			cfAtipico: draft.cfAtipico,
			phone: draft.phone.trim(),
			ruolo: draft.ruolo,
			tipoSupporto: draft.tipoSupporto,
			arrivoDa: draft.arrivoDa,
			partenzaA: draft.partenzaA,
			motivazione: draft.motivazione.trim(),
			privacyAccepted: draft.privacyAccepted,
			veridicitaAccepted: draft.veridicitaAccepted,
		};

		isSubmitting = true;
		submitError = null;
		try {
			const res = await submitAusiliariRegistration(payload);
			if (res.ok) {
				submitSuccess = true;
				turnstileToken = '';
				localStorage.removeItem(DF);
			} else {
				submitError = res.error || t('error_message');
			}
		} catch {
			submitError = t('error_message');
		} finally {
			isSubmitting = false;
		}
	}

	onDestroy(() => {
		if (turnstileContainer) cleanupTurnstileContainer(turnstileContainer);
	});
</script>

<form class="max-w-4xl mx-auto" onsubmit={handleSubmit}>
	<!-- Progress Steps -->
	<div class="flex items-center justify-center gap-3 mb-8">
		{#each AUSILIARI_STEPS as step, idx (step.index)}
			<div class="flex items-center gap-2">
				<div
					class="flex w-8 h-8 rounded-full items-center justify-center text-lg transition"
					class:bg-success={idx < currentStep}
					class:bg-primary={idx === currentStep}
					class:text-white={idx < currentStep || idx === currentStep}
					class:bg-base-300={idx > currentStep}
					class:text-base-content={idx > currentStep}
					class:border-2={idx === currentStep}
				>
					{#if idx < currentStep}<Check class="w-4 h-4" />{:else}{step.number}{/if}
				</div>
				<span
					class:hidden={idx !== currentStep}
					class="text-sm font-medium {idx === currentStep
						? 'text-primary'
						: 'text-base-content/60'}">{getStepLabel(step)}</span
				>
			</div>
			{#if idx < AUSILIARI_STEPS.length - 1}
				<div class="w-12 h-0.5 bg-success" class:hidden={currentStep <= idx}></div>
			{/if}
		{/each}
	</div>

	<!-- Step 1: Dati Personali -->
	{#if currentStep === 0}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-4">
				<h2 class="card-title text-2xl">
					<User class="w-6 h-6" />{t('first_name') || 'Dati personali'}
				</h2>
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div class="form-control">
						<label class="label" for="firstName"
							><span class="label-text font-medium">Nome *</span></label
						>
						<input
							id="firstName"
							type="text"
							bind:value={draft.firstName}
							placeholder={t('first_name_placeholder')}
							class={firstNameErr
								? 'input input-bordered input-error w-full'
								: 'input input-bordered w-full focus:border-primary'}
						/>
						{#if firstNameErr}<span class="label-text-alt text-error mt-1">Campo obbligatorio</span
							>{/if}
					</div>
					<div class="form-control">
						<label class="label" for="lastName"
							><span class="label-text font-medium">Cognome *</span></label
						>
						<input
							id="lastName"
							type="text"
							bind:value={draft.lastName}
							placeholder={t('last_name_placeholder')}
							class={lastNameErr
								? 'input input-bordered input-error w-full'
								: 'input input-bordered w-full focus:border-primary'}
						/>
						{#if lastNameErr}<span class="label-text-alt text-error mt-1">Campo obbligatorio</span
							>{/if}
					</div>
					<div class="form-control">
						<label class="label" for="email"
							><span class="label-text font-medium"
								><Mail class="inline w-4 h-4 mr-1" />{t('email')} *</span
							></label
						>
						<input
							id="email"
							type="email"
							bind:value={draft.email}
							placeholder={t('email_placeholder')}
							class={emailError
								? 'input input-bordered input-error w-full'
								: 'input input-bordered w-full focus:border-primary'}
						/>
						{#if emailError}<span class="label-text-alt text-error mt-1">{emailError}</span>{/if}
					</div>
					<div class="form-control">
						<label class="label" for="phone"
							><span class="label-text font-medium"
								><Phone class="inline w-4 h-4 mr-1" />{t('telefono')}</span
							></label
						>
						<input
							id="phone"
							type="tel"
							bind:value={draft.phone}
							placeholder={t('phone_placeholder')}
							class="input input-bordered w-full focus:border-primary"
						/>
					</div>
					<div class="form-control md:col-span-2">
						<label class="label" for="codiceFiscale"
							><span class="label-text font-medium"
								><IdCard class="inline w-4 h-4 mr-1" />{t('cf')} *</span
							></label
						>
						<input
							id="codiceFiscale"
							type="text"
							bind:value={draft.codiceFiscale}
							placeholder={t('cf_placeholder')}
							class={cfError
								? 'input input-bordered input-error w-full uppercase'
								: 'input input-bordered w-full uppercase focus:border-primary'}
						/>
						{#if cfError}<span class="label-text-alt text-error mt-1">{cfError}</span>{/if}
						<div class="flex items-center gap-2 mt-2">
							<input
								id="cfAtipico"
								type="checkbox"
								bind:checked={draft.cfAtipico}
								class="checkbox checkbox-primary"
							/>
							<label for="cfAtipico" class="text-sm cursor-pointer"
								>Codice fiscale non disponibile / Non residente</label
							>
						</div>
					</div>
				</div>
				<div class="card-actions justify-end">
					<button type="button" class="btn btn-primary" onclick={nextStep}
						>Avanti <ArrowRight class="w-4 h-4 ml-1" /></button
					>
				</div>
			</div>
		</div>
	{/if}

	<!-- Step 2: Ruolo e Disponibilità -->
	{#if currentStep === 1}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-4">
				<h2 class="card-title text-2xl">
					<ClipboardList class="w-6 h-6" />{t('ruolo_tipologia_title')}
				</h2>

				<!-- Ruolo Preferito -->
				<div class="form-control">
					<span class="label"
						><span class="label-text font-medium">{t('ruoli_preferiti')} *</span></span
					>
					<div class="grid grid-cols-1 md:grid-cols-2 gap-2">
						{#each AUSILIARI_ROLI_OPTIONS as op (op.value)}
							<label
								class="flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer hover:border-primary transition {draft.ruolo ===
								op.value
									? 'border-primary bg-primary/5'
									: 'border-base-300'}"
							>
								<input
									type="radio"
									name="ruolo"
									bind:group={draft.ruolo}
									value={op.value}
									class="radio radio-primary"
								/>
								<span>{op.label}</span>
							</label>
						{/each}
					</div>
					{#if ruoloErr}<span class="label-text-alt text-error mt-1">{t('ruolo_required')}</span
						>{/if}
				</div>

				<!-- Tipologia Supporto -->
				<div class="form-control">
					<label class="label" for="tipoSupporto"
						><span class="label-text font-medium">{t('tipologia_supporto')} *</span></label
					>
					<select
						id="tipoSupporto"
						bind:value={draft.tipoSupporto}
						class="select select-bordered w-full focus:border-primary"
					>
						<option value="" disabled selected>{t('tipologia_placeholder')}</option>
						{#each SUPPORT_TIPOLOGIA_OPTIONS as opt (opt.value)}
							<option value={opt.value}>{opt.label}</option>
						{/each}
					</select>
					{#if tipolErr}<span class="label-text-alt text-error mt-1">{t('tipologia_required')}</span
						>{/if}
				</div>

				<h3 class="text-lg font-semibold flex items-center gap-2 mt-2">
					<CalendarDays class="w-5 h-5" />{t('disponibilita_title')}
				</h3>
				<p class="text-sm text-base-content/70">{t('disponibilita_intro')}</p>

				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div class="form-control">
						<label class="label" for="arrivoDa"
							><span class="label-text font-medium">{t('arrivo')}:</span></label
						>
						<select id="arrivoDa" bind:value={draft.arrivoDa} class="select select-bordered w-full">
							<option value="" disabled selected>{t('arrivo_placeholder')}</option>
							<option value="17/04">17/04</option>
							<option value="18/04">18/04</option>
							<option value="19/04">19/04</option>
							<option value="20/04">20/04</option>
							<option value="21/04">21/04</option>
						</select>
					</div>
					<div class="form-control">
						<label class="label" for="partenzaA"
							><span class="label-text font-medium">{t('partenza')}:</span></label
						>
						<select
							id="partenzaA"
							bind:value={draft.partenzaA}
							class="select select-bordered w-full"
						>
							<option value="" disabled selected>{t('partenza_placeholder')}</option>
							<option value="21/04">21/04</option>
							<option value="22/04">22/04</option>
							<option value="23/04">23/04</option>
							<option value="24/04">24/04</option>
						</select>
					</div>
				</div>

				<div class="form-control">
					<label class="label" for="motivazione"
						><span class="label-text font-medium">{t('motivazione')}:</span></label
					>
					<textarea
						id="motivazione"
						bind:value={draft.motivazione}
						placeholder={t('motivazione_placeholder')}
						class="textarea textarea-bordered w-full h-24"></textarea>
				</div>

				<div class="card-actions justify-between">
					<button type="button" class="btn btn-ghost" onclick={handlePrev}
						><ArrowLeft class="w-4 h-4 mr-1" />Indietro</button
					>
					<button type="button" class="btn btn-primary" onclick={nextStep}
						>Avanti <ArrowRight class="w-4 h-4 ml-1" /></button
					>
				</div>
			</div>
		</div>
	{/if}

	<!-- Step 3: Riepilogo & Invio -->
	{#if currentStep === 2}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-6">
				<h2 class="card-title text-2xl"><ShieldCheck class="w-6 h-6" />{t('riepilogo_title')}</h2>

				<div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
					<div>
						<span class="font-semibold">{t('nome_cognome')}:</span>
						{draft.firstName}
						{draft.lastName}
					</div>
					<div>
						<span class="font-semibold"><Mail class="inline w-3 h-3 mr-1" />{t('email')}:</span>
						{draft.email}
					</div>
					<div>
						<span class="font-semibold">{t('cf')}:</span>
						{draft.codiceFiscale}{#if draft.cfAtipico}
							<span class="badge badge-outline badge-info text-xs">N/D</span>{/if}
					</div>
					{#if draft.phone}
						<div>
							<span class="font-semibold"
								><Phone class="inline w-3 h-3 mr-1" />{t('telefono')}:</span
							>
							{draft.phone}
						</div>
					{/if}
				</div>

				<div class="divider">{t('ruolo_riepilogo')}</div>
				<div class="text-sm space-y-2">
					<div>
						<span class="font-semibold">{t('ruoli_preferiti')}:</span>
						<span class="badge badge-primary badge-sm ml-1"
							>{AUSILIARI_ROLI_OPTIONS.find((o) => o.value === draft.ruolo)?.label ??
								draft.ruolo}</span
						>
					</div>
					<div>
						<span class="font-semibold">{t('tipologia_supporto')}:</span>
						{SUPPORT_TIPOLOGIA_OPTIONS.find((o) => o.value === draft.tipoSupporto)?.label ??
							draft.tipoSupporto}
					</div>
					{#if draft.arrivoDa || draft.partenzaA}
						<div>
							<span class="font-semibold">{t('disponibilita_title')}:</span>
							{draft.arrivoDa || '—'} → {draft.partenzaA || '—'}
						</div>
					{/if}
					{#if draft.motivazione}
						<div>
							<span class="font-semibold">{t('motivazione')}:</span>
							{draft.motivazione}
						</div>
					{/if}
				</div>

				<div bind:this={turnstileContainer}></div>

				<!-- Dichiarazioni -->
				<div class="space-y-3 mt-4">
					<label class="flex items-start gap-2 cursor-pointer">
						<input
							type="checkbox"
							bind:checked={draft.privacyAccepted}
							class="checkbox checkbox-primary mt-0.5"
						/>
						<span class="text-sm">{t('privacy_dichiarazione')}</span>
					</label>
					{#if privacyErr}<span class="text-error text-xs">{privacyErr}</span>{/if}

					<label class="flex items-start gap-2 cursor-pointer">
						<input
							type="checkbox"
							bind:checked={draft.veridicitaAccepted}
							class="checkbox checkbox-primary mt-0.5"
						/>
						<span class="text-sm">{t('veridicita_dichiarazione')}</span>
					</label>
					{#if veridErr}<span class="text-error text-xs">{veridErr}</span>{/if}
				</div>

				<div class="card-actions justify-between">
					<button type="button" class="btn btn-ghost" onclick={handlePrev}
						><ArrowLeft class="w-4 h-4 mr-1" />Indietro</button
					>
					<button type="submit" class="btn btn-primary" disabled={isSubmitting}>
						{#if isSubmitting}<span class="loading loading-spinner loading-sm"></span>{/if}
						{t('invia_modulo')}
					</button>
				</div>
			</div>
		</div>
	{/if}

	<!-- Submit Error -->
	{#if submitError}
		<div class="alert alert-error mb-6">
			<AlertCircle class="w-5 h-5" /><span>{submitError}</span>
		</div>
	{/if}

	<!-- Success State -->
	{#if submitSuccess}
		<div class="card bg-base-100 shadow-lg border border-success mb-6">
			<div class="card-body items-center text-center gap-4">
				<Check class="w-16 h-16 text-success" />
				<h3 class="text-2xl font-bold text-success">{t('registrazione_inviata')}</h3>
				<p class="text-base-content/70 max-w-lg">{t('riepilogo_email')} {contactEmail}</p>
				<button
					type="button"
					class="btn btn-outline"
					onclick={() => {
						submitSuccess = false;
						currentStep = 0;
						draft = createEmptyFormState();
					}}
				>
					{t('compila_risposta')}
				</button>
			</div>
		</div>
	{/if}

	<!-- Footer info -->
	{#if !submitSuccess}
		<div class="text-center text-sm text-base-content/60 mt-4">
			<p>
				{t('problema')} <a href="mailto:{contactEmail}" class="link link-primary">{contactEmail}</a>
			</p>
		</div>
	{/if}
</form>
```[cite: 3, 4, 5] Rilancia `eslint . && astro check && svelte-check` e dimmi com'è andata!
