<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Check,
		ArrowRight,
		ArrowLeft,
		User,
		Mail,
		Phone,
		MapPin,
		ClipboardList,
		AlertCircle,
		FileText,
		CalendarDays,
		ShieldCheck,
		Handshake,
		Wrench,
		Headphones,
		Camera,
		Briefcase,
		UtensilsCrossed,
		Megaphone,
		Paperclip,
		IdCard,
	} from '@lucide/svelte';
	import {
		AUSILIARI_ROLI_OPTIONS,
		SUPPORT_TIPOLOGIA_OPTIONS,
		AUSILIARI_STEPS,
	} from '../data/ausiliariData';
	import { normalizeCodiceFiscale } from '../utils/codiceFiscale';
	import {
		isValidEmail,
		submitAusiliariRegistration,
		DRAFT_STORAGE_KEY as DF,
		type AusiliariPayload,
	} from '../utils/ausiliariForm';
	import {
		obtainTurnstileToken,
		hasTurnstileConfigured,
		cleanupTurnstileContainer,
	} from '../utils/turnstile';
	const CF = /^[A-Za-z]{6}[0-9]{2}[ABCDEHLMPRST][0-9a-zA-Z][0-9]{3}[A-Z]$/i;
	const EV = [
		{ k: 'setup_prima', l: 'Montaggio/setup (17 aprile)' },
		{ k: 'setup_seconda', l: 'Montaggio/setup (18 aprile)' },
		{ k: 'evento_19', l: 'Evento (19 aprile)' },
		{ k: 'evento_20', l: 'Evento (20 aprile)' },
		{ k: 'evento_21', l: 'Evento (21 aprile)' },
		{ k: 'evento_22', l: 'Evento (22 aprile)' },
		{ k: 'evento_23', l: 'Evento (23 aprile)' },
		{ k: 'post_evento', l: 'Smontaggio/post-evento (24 aprile)' },
	];
	let {
		cms,
		conferenceTitle = 'CISF27',
		conferenceLocation = 'Bologna',
		conferenceDates = '19-23 aprile 2027',
		contactEmail = 'cisf27@ai-sf.it',
	} = $props();
	function t(key: string): string {
		return cms[key] ?? key;
	}
	let currentStep: number = $state(0);
	let isSubmitting: boolean = $state(false);
	let submitError: string | null = $state(null);
	let submitSuccess: boolean = $state(false);
	let turnstileContainer: HTMLDivElement | undefined;
	let turnstileReady: boolean = $state(false);
	let draft = $state<AusiliariPayload>({
		firstName: '',
		lastName: '',
		email: '',
		codiceFiscale: '',
		atipico: false,
		phone: '',
		ruoloPreferito: [],
		tipologiaSupporto: '',
		motivazione: '',
		disponibilitaArrivo: '',
		disponibilitaPartenza: '',
		conferenceDays: {},
		privacyAccepted: false,
		veridicitaDichiarata: false,
		attachments: [] as File[],
	});
	onMount(() => {
		const s = localStorage.getItem(DF);
		if (s) {
			try {
				const p = JSON.parse(s);
				draft = { ...draft, ...p };
				if (!draft.conferenceDays) draft.conferenceDays = {};
			} catch {
				localStorage.removeItem(DF);
			}
		}
		if (hasTurnstileConfigured())
			obtainTurnstileToken(turnstileContainer)
				.then(() => {
					turnstileReady = true;
				})
				.catch(() => {
					turnstileReady = false;
				});
	});
	$effect(() => {
		const x = { ...draft };
		delete (x as any).attachments;
		localStorage.setItem(DF, JSON.stringify(x));
	});
	let cfError: string | number | null = $state(null),
		emailError: string | null = $state(null);
	let firstNameErr = $state(false),
		lastNameErr = $state(false),
		ruoloErr = $state(false),
		tipolErr = $state(false);
	let privacyErr = $state(false),
		veridErr = $state(false);
	$: nCF = normalizeCodiceFiscale(draft.codiceFiscale);
	function toggleRuolo(v: string) {
		const i = draft.ruoloPreferito.indexOf(v);
		if (i >= 0) draft.ruoloPreferito.splice(i, 1);
		else draft.ruoloPreferito.push(v);
		ruoloErr = false;
	}
	function toggleDay(k: string, c: boolean) {
		if (!draft.conferenceDays) draft.conferenceDays = {};
		draft.conferenceDays[k] = c;
	}
	async function nextStep(): Promise<boolean> {
		submitError = null;
		if (currentStep === 0) {
			firstNameErr = !draft.firstName.trim();
			lastNameErr = !draft.lastName.trim();
			emailError =
				!draft.email.trim() || !isValidEmail(draft.email.trim()) ? t('required_field') : null;
			if (firstNameErr || lastNameErr || emailError) return false;
			const cf = nCF;
			if (!draft.atipico && (cf.length !== 16 || !CF.test(cf))) {
				cfError = t('cf_error');
				return false;
			}
			cfError = null;
		}
		if (currentStep === 1) {
			ruoloErr = draft.ruoloPreferito.length === 0;
			tipolErr = !draft.tipologiaSupporto;
			if (ruoloErr || tipolErr) return false;
		}
		currentStep += 1;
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
		veridErr = !draft.veridicitaDichiarata ? t('required_field') : null;
		if (!draft.privacyAccepted || !draft.veridicitaDichiarata) return;
		if (!turnstileReady) {
			try {
				await obtainTurnstileToken(turnstileContainer);
				turnstileReady = true;
			} catch {
				submitError = 'Errore CAPTCHA';
				return;
			}
		}
		const days = EV.filter((d) => draft.conferenceDays?.[d.k]).map((d) => d.l);
		const p: AusiliariPayload = {
			firstName: draft.firstName.trim(),
			lastName: draft.lastName.trim(),
			email: draft.email.trim(),
			codiceFiscale: nCF,
			atipico: draft.atipico,
			phone: draft.phone.trim(),
			ruoloPreferito: draft.ruoloPreferito,
			tipologiaSupporto: draft.tipologiaSupporto,
			disponibilitaArrivo: draft.disponibilitaArrivo || undefined,
			disponibilitaPartenza: draft.disponibilitaPartenza || undefined,
			motivazione: draft.motivazione.trim() || undefined,
			conferenceDays: days.length > 0 ? days : undefined,
		};
		isSubmitting = true;
		submitError = null;
		try {
			const r = await submitAusiliariRegistration(p);
			if (r.ok) {
				submitSuccess = true;
				localStorage.removeItem(DF);
			} else {
				submitError = r.error || t('error_message');
			}
		} catch {
			submitError = t('error_message');
		} finally {
			isSubmitting = false;
		}
	}
	$onDestroy(() => {
		if (turnstileContainer) cleanupTurnstileContainer(turnstileContainer);
	});
</script>

<form class="max-w-4xl mx-auto" onSubmit={handleSubmit}>
	<!-- Progress Steps -->
	<div class="flex items-center justify-center gap-3 mb-8">
		{#each AUSILIARI_STEPS as step, idx}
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
					{#if idx < currentStep}<Check class="w-4 h-4" />{:else}{idx + 1}{/if}
				</div>
				<span
					class:hidden={idx !== currentStep}
					class:text-sm
					class:font-medium
					class={idx === currentStep ? 'text-primary' : 'text-base-content/60'}>{step.label}</span
				>
			</div>
			{#if idx < AUSILIARI_STEPS.length - 1}<div
					class:hidden={currentStep <= idx + 1}
					class:w-12
					class:h-0.5
					class:bg-success
				></div>{/if}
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
						<label class="label"><span class="label-text font-medium">Nome *</span></label>
						<input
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
						<label class="label"><span class="label-text font-medium">Cognome *</span></label>
						<input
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
						<label class="label"
							><span class="label-text font-medium"
								><Mail class="inline w-4 h-4 mr-1" />{t('email')} *</span
							></label
						>
						<input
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
						<label class="label"
							><span class="label-text font-medium"
								><IdCard class="inline w-4 h-4 mr-1" />{t('cf')} *</span
							></label
						>
						<input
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
								type="checkbox"
								bind:checked={draft.atipico}
								class="checkbox checkbox-primary"
							/>
							<span class="text-sm">Codice fiscale non disponibile / Non residente</span>
						</div>
					</div>
				</div>
				<div class="card-actions justify-end">
					<button type="button" class="btn btn-primary" on:click={nextStep}
						>Avanti <ArrowRight class="w-4 h-4 ml-1" /></button
					>
				</div>
			</div>
		</div>
	{/if}
	<!-- Step 2: Ruolo e Tipologia -->
	{#if currentStep === 1}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-4">
				<h2 class="card-title text-2xl">
					<ClipboardList class="w-6 h-6" />{t('ruolo_tipologia_title')}
				</h2>

				<!-- Ruoli Preferiti -->
				<div class="form-control">
					<label class="label"
						><span class="label-text font-medium">{t('ruoli_preferiti')} *</span></label
					>
					<div class="grid grid-cols-1 md:grid-cols-2 gap-2">
						{#each AUSILIARI_ROLI_OPTIONS as op}
							<label
								class="flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer hover:border-primary transition {draft.ruoloPreferito.includes(
									op.value
								)
									? 'border-primary bg-primary/5'
									: 'border-base-300'}"
							>
								<input
									type="checkbox"
									bind:group={draft.ruoloPreferito}
									value={op.value}
									class="checkbox checkbox-primary"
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
					<label class="label"
						><span class="label-text font-medium">{t('tipologia_supporto')} *</span></label
					>
					<select
						bind:value={draft.tipologiaSupporto}
						class="select select-bordered w-full focus:border-primary"
					>
						<option value="" disabled selected>{t('tipologia_placeholder')}</option>
						{#each SUPPORT_TIPOLOGIA_OPTIONS as opt}<option value={opt.value}>{opt.label}</option
							>{/each}
					</select>
					{#if tipolErr}<span class="label-text-alt text-error mt-1">{t('tipologia_required')}</span
						>{/if}
				</div>

				<div class="card-actions justify-between">
					<button type="button" class="btn btn-ghost" on:click={handlePrev}
						><ArrowLeft class="w-4 h-4 mr-1" />Indietro</button
					>
					<button type="button" class="btn btn-primary" on:click={nextStep}
						>Avanti <ArrowRight class="w-4 h-4 ml-1" /></button
					>
				</div>
			</div>
		</div>
	{/if}

	<!-- Step 3: Disponibilità -->
	{#if currentStep === 2}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-4">
				<h2 class="card-title text-2xl">
					<CalendarDays class="w-6 h-6" />{t('disponibilita_title')}
				</h2>

				<p class="text-sm text-base-content/70">{t('disponibilita_intro')}</p>

				<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
					<div class="form-control">
						<label class="label"><span class="label-text font-medium">{t('arrivo')}:</span></label>
						<select bind:value={draft.disponibilitaArrivo} class="select select-bordered w-full">
							<option value="" disabled selected>{t('arrivo_placeholder')}</option>
							<option>17/04</option><option>18/04</option><option>19/04</option><option
								>20/04</option
							><option>21/04</option>
						</select>
					</div>
					<div class="form-control">
						<label class="label"><span class="label-text font-medium">{t('partenza')}:</span></label
						>
						<select bind:value={draft.disponibilitaPartenza} class="select select-bordered w-full">
							<option value="" disabled selected>{t('partenza_placeholder')}</option>
							<option>21/04</option><option>22/04</option><option>23/04</option><option
								>24/04</option
							>
						</select>
					</div>
				</div>

				<div class="form-control">
					<label class="label"
						><span class="label-text font-medium">{t('giornate_presenza')}:</span></label
					>
					<div class="grid grid-cols-1 md:grid-cols-2 gap-2">
						{#each EV as ev}
							<label
								class="flex items-center gap-3 p-2 rounded-lg border border-base-300 cursor-pointer hover:border-primary"
							>
								<input
									type="checkbox"
									bind:checked={draft.conferenceDays[ev.k]}
									value={ev.k}
									class="checkbox checkbox-primary"
								/>
								<span class="text-sm">{ev.l}</span>
							</label>
						{/each}
					</div>
				</div>

				<div class="form-control">
					<label class="label"
						><span class="label-text font-medium">{t('motivazione')}:</span></label
					>
					<textarea
						bind:value={draft.motivazione}
						placeholder={t('motivazione_placeholder')}
						class="textarea textarea-bordered w-full h-24"></textarea>
				</div>

				<div class="card-actions justify-between">
					<button type="button" class="btn btn-ghost" on:click={handlePrev}
						><ArrowLeft class="w-4 h-4 mr-1" />Indietro</button
					>
					<button type="button" class="btn btn-primary" on:click={nextStep}
						>Avanti <ArrowRight class="w-4 h-4 ml-1" /></button
					>
				</div>
			</div>
		</div>
	{/if}
	<!-- Step 4: Riepilogo -->
	{#if currentStep === 3}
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
						{draft.codiceFiscale}{#if draft.atipico}
							<span class="badge badge-outline badge-info text-xs">N/D</span>{/if}
					</div>
					{#if draft.phone}<div>
							<span class="font-semibold"
								><Phone class="inline w-3 h-3 mr-1" />{t('telefono')}:</span
							>
							{draft.phone}
						</div>{/if}
				</div>

				<div class="divider">{t('ruolo_riepilogo')}</div>
				<div class="text-sm space-y-2">
					<div><span class="font-semibold">{t('ruoli_preferiti')}:</span></div>
					<div class="flex flex-wrap gap-1">
						{#each draft.ruoloPreferito as r}<span class="badge badge-primary badge-sm"
								>{AUSILIARI_ROLI_OPTIONS.find((o) => o.value === r)?.label ?? r}</span
							>{/each}
					</div>
					<div class="mt-2">
						<span class="font-semibold">{t('tipologia_supporto')}:</span>
						{SUPPORT_TIPOLOGIA_OPTIONS.find((o) => o.value === draft.tipologiaSupporto)?.label ??
							draft.tipologiaSupporto}
					</div>
				</div>

				{#if draft.conferenceDays && Object.keys(draft.conferenceDays).length > 0}
					<div class="divider">{t('giornate_presenza')}:</div>
					<div class="flex flex-wrap gap-1">
						{#each EV as ev}
							{#if draft.conferenceDays[ev.k]}<span
									class="badge badge-soft badge-primary badge-sm text-xs">{ev.l}</span
								>{/if}
						{/each}
					</div>
				{/if}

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
							bind:checked={draft.veridicitaDichiarata}
							class="checkbox checkbox-primary mt-0.5"
						/>
						<span class="text-sm">{t('veridicita_dichiarazione')}</span>
					</label>
					{#if veridErr}<span class="text-error text-xs">{veridErr}</span>{/if}
				</div>

				<div class="card-actions justify-between">
					<button type="button" class="btn btn-ghost" on:click={handlePrev}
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
					on:click={(_) => {
						submitSuccess = false;
						currentStep = 0;
						draft.firstName = '';
						draft.lastName = '';
						draft.email = '';
						draft.codiceFiscale = '';
						draft.atipico = false;
						draft.phone = '';
						draft.ruoloPreferito = [];
						draft.tipologiaSupporto = '';
						draft.motivazione = '';
						draft.disponibilitaArrivo = '';
						draft.disponibilitaPartenza = '';
						draft.conferenceDays = {};
						draft.privacyAccepted = false;
						draft.veridicitaDichiarata = false;
					}}
				>
					{t('compila_risposta')}
				</button>
			</div>
		</div>
	{/if}

	<!-- Attachments Section -->
	{#if currentStep < 3 && !submitSuccess}
		<div class="card bg-base-100 shadow-lg border border-base-300 mb-6">
			<div class="card-body gap-4">
				<h2 class="card-title text-xl"><Paperclip class="w-5 h-5" />{t('allegati')}</h2>
				<p class="text-sm text-base-content/70">{t('allegati_desc')}</p>
				<input
					type="file"
					multiple
					class="file-input file-input-bordered w-full"
					accept=".pdf,.doc,.docx,.jpg,.png"
					on:change={async (e) => {
						const files = Array.from((e.target as HTMLInputElement).files || []);
						draft.attachments = [...draft.attachments, ...files];
					}}
				/>
				{#if draft.attachments.length > 0}
					<div class="space-y-1">
						{#each draft.attachments as f, i}
							<div class="flex items-center justify-between p-2 bg-base-200 rounded text-sm">
								<span><FileText class="inline w-4 h-4 mr-1" />{f.name}</span>
								<button
									type="button"
									class="text-error"
									on:click={(_) => {
										draft.attachments.splice(i, 1);
									}}>X</button
								>
							</div>
						{/each}
					</div>
				{/if}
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
