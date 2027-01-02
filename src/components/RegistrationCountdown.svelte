<script lang="ts">
	import { Clock, Gift, Snowflake } from '@lucide/svelte';

	interface Props {
		reopenIso?: string;
		deadlineIso?: string;
		badgeLabel?: string;
		urgentBadgeLabel?: string;
		subtitle?: string;
		reopenBadgeLabel?: string;
		reopenSubtitle?: string;
		dateLabel?: string;
		timeLabel?: string;
		closedBadgeLabel?: string;
		closedText?: string;
		daysLabel?: string;
		hoursLabel?: string;
		minutesLabel?: string;
		secondsLabel?: string;
	}

	const DEFAULT_REOPEN_ISO = '2026-12-23T15:30:00+01:00';
	const DEFAULT_DEADLINE_ISO = '2026-12-27T23:59:59+01:00';
	const FIVE_DAYS_MS = 5 * 86_400 * 1000;
	const ONE_DAY_MS = 86_400 * 1000;

	const SNOWFLAKES = [
		{
			id: 'sf-1',
			left: '4%',
			size: '0.72rem',
			duration: '9.5s',
			delay: '-2.1s',
			drift: '10px',
			opacity: 0.72,
			glyph: '❄',
		},
		{
			id: 'sf-2',
			left: '11%',
			size: '0.52rem',
			duration: '12.2s',
			delay: '-6.4s',
			drift: '-12px',
			opacity: 0.6,
			glyph: '•',
		},
		{
			id: 'sf-3',
			left: '18%',
			size: '0.68rem',
			duration: '10.8s',
			delay: '-1.5s',
			drift: '14px',
			opacity: 0.66,
			glyph: '✻',
		},
		{
			id: 'sf-4',
			left: '25%',
			size: '0.5rem',
			duration: '13.4s',
			delay: '-8.2s',
			drift: '-8px',
			opacity: 0.56,
			glyph: '•',
		},
		{
			id: 'sf-5',
			left: '31%',
			size: '0.76rem',
			duration: '11.3s',
			delay: '-3.7s',
			drift: '11px',
			opacity: 0.68,
			glyph: '❄',
		},
		{
			id: 'sf-6',
			left: '38%',
			size: '0.58rem',
			duration: '10.1s',
			delay: '-5.2s',
			drift: '-14px',
			opacity: 0.58,
			glyph: '✻',
		},
		{
			id: 'sf-7',
			left: '44%',
			size: '0.46rem',
			duration: '14s',
			delay: '-9.6s',
			drift: '9px',
			opacity: 0.52,
			glyph: '•',
		},
		{
			id: 'sf-8',
			left: '51%',
			size: '0.72rem',
			duration: '11.6s',
			delay: '-0.8s',
			drift: '-10px',
			opacity: 0.64,
			glyph: '❄',
		},
		{
			id: 'sf-9',
			left: '58%',
			size: '0.55rem',
			duration: '12.9s',
			delay: '-4.9s',
			drift: '13px',
			opacity: 0.55,
			glyph: '•',
		},
		{
			id: 'sf-10',
			left: '64%',
			size: '0.68rem',
			duration: '9.8s',
			delay: '-7.3s',
			drift: '-12px',
			opacity: 0.68,
			glyph: '✻',
		},
		{
			id: 'sf-11',
			left: '70%',
			size: '0.48rem',
			duration: '13.6s',
			delay: '-2.6s',
			drift: '8px',
			opacity: 0.54,
			glyph: '•',
		},
		{
			id: 'sf-12',
			left: '76%',
			size: '0.78rem',
			duration: '10.5s',
			delay: '-6.1s',
			drift: '-11px',
			opacity: 0.72,
			glyph: '❄',
		},
		{
			id: 'sf-13',
			left: '82%',
			size: '0.58rem',
			duration: '12.4s',
			delay: '-3.1s',
			drift: '12px',
			opacity: 0.6,
			glyph: '✻',
		},
		{
			id: 'sf-14',
			left: '88%',
			size: '0.5rem',
			duration: '14.2s',
			delay: '-8.8s',
			drift: '-9px',
			opacity: 0.56,
			glyph: '•',
		},
		{
			id: 'sf-15',
			left: '93%',
			size: '0.7rem',
			duration: '11.1s',
			delay: '-1.2s',
			drift: '10px',
			opacity: 0.66,
			glyph: '❄',
		},
		{
			id: 'sf-16',
			left: '15%',
			size: '0.6rem',
			duration: '15s',
			delay: '-10.5s',
			drift: '-7px',
			opacity: 0.48,
			glyph: '❄',
		},
		{
			id: 'sf-17',
			left: '48%',
			size: '0.54rem',
			duration: '12.5s',
			delay: '-7.8s',
			drift: '15px',
			opacity: 0.52,
			glyph: '✻',
		},
		{
			id: 'sf-18',
			left: '79%',
			size: '0.46rem',
			duration: '13.1s',
			delay: '-4.2s',
			drift: '-13px',
			opacity: 0.54,
			glyph: '•',
		},
	] as const;

	const FAIRY_LIGHTS = [
		{ id: 'fl-1', cx: 28, cy: 17, color: 'var(--color-warning)', delay: '0s' },
		{ id: 'fl-2', cx: 78, cy: 23, color: 'var(--color-primary)', delay: '0.35s' },
		{ id: 'fl-3', cx: 128, cy: 17, color: 'var(--color-success)', delay: '0.7s' },
		{ id: 'fl-4', cx: 178, cy: 24, color: 'var(--color-warning)', delay: '1.05s' },
		{ id: 'fl-5', cx: 228, cy: 27, color: 'var(--color-info)', delay: '0.2s' },
		{ id: 'fl-6', cx: 280, cy: 17, color: 'var(--color-primary)', delay: '0.55s' },
		{ id: 'fl-7', cx: 332, cy: 27, color: 'var(--color-warning)', delay: '0.9s' },
		{ id: 'fl-8', cx: 382, cy: 24, color: 'var(--color-success)', delay: '1.25s' },
		{ id: 'fl-9', cx: 432, cy: 17, color: 'var(--color-primary)', delay: '0.45s' },
		{ id: 'fl-10', cx: 482, cy: 23, color: 'var(--color-info)', delay: '0.8s' },
		{ id: 'fl-11', cx: 532, cy: 17, color: 'var(--color-warning)', delay: '1.15s' },
	] as const;

	let {
		reopenIso = DEFAULT_REOPEN_ISO,
		deadlineIso = DEFAULT_DEADLINE_ISO,
		badgeLabel = 'Proroga Natalizia · Chiusura',
		urgentBadgeLabel = 'Regalo di Natale · Candidature Riaperte!',
		subtitle = "Sotto l'albero c'è qualche giorno in più: il CO vi regala una nuova finestra per candidarvi!",
		reopenBadgeLabel = 'Regalo di Natale in arrivo!',
		reopenSubtitle = 'Scartiamo il regalo oggi alle 15:30: candidature di nuovo aperte fino al 27/12!',
		dateLabel = '27/12/2026',
		timeLabel = '23:59:59',
		closedBadgeLabel = 'Candidature Chiuse',
		closedText = 'La finestra straordinaria di Natale si è chiusa il 27/12/2026 alle 23:59:59 (ora italiana). Grazie a tuttə e Buone Feste!',
		daysLabel = 'Giorni',
		hoursLabel = 'Ore',
		minutesLabel = 'Minuti',
		secondsLabel = 'Secondi',
	}: Props = $props();

	// Keep `now` null during SSR so static builds render neutral `--` placeholders instead of stale build-server timestamps
	let now = $state<number | null>(null);

	const reopenMs = $derived(reopenIso ? Date.parse(reopenIso) : NaN);
	const targetMs = $derived(Date.parse(deadlineIso || DEFAULT_DEADLINE_ISO));

	const isBeforeReopen = $derived(
		now !== null &&
			!Number.isNaN(reopenMs) &&
			!Number.isNaN(targetMs) &&
			now < reopenMs &&
			reopenMs < targetMs
	);

	const isClosed = $derived(now !== null && !Number.isNaN(targetMs) && now >= targetMs);

	const activeDiffMs = $derived.by(() => {
		if (now === null || Number.isNaN(targetMs)) return null;
		if (isBeforeReopen) return reopenMs - now;
		return targetMs - now;
	});

	const isLast24h = $derived(
		!isBeforeReopen && activeDiffMs !== null && activeDiffMs > 0 && activeDiffMs <= ONE_DAY_MS
	);

	const activeBadgeLabel = $derived(
		isBeforeReopen
			? reopenBadgeLabel
			: activeDiffMs !== null &&
				  activeDiffMs > 0 &&
				  activeDiffMs <= FIVE_DAYS_MS &&
				  urgentBadgeLabel
				? urgentBadgeLabel
				: badgeLabel
	);

	const activeSubtitle = $derived(isBeforeReopen ? reopenSubtitle : subtitle);

	const reopenDateDisplay = $derived.by(() => {
		if (Number.isNaN(reopenMs)) return '';
		return new Intl.DateTimeFormat('it-IT', {
			timeZone: 'Europe/Rome',
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
		}).format(new Date(reopenMs));
	});

	const reopenTimeDisplay = $derived.by(() => {
		if (Number.isNaN(reopenMs)) return '';
		return new Intl.DateTimeFormat('it-IT', {
			timeZone: 'Europe/Rome',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false,
		}).format(new Date(reopenMs));
	});

	const displayDateLabel = $derived(
		isBeforeReopen && reopenDateDisplay ? reopenDateDisplay : dateLabel
	);

	const displayTimeLabel = $derived(
		isBeforeReopen && reopenTimeDisplay ? reopenTimeDisplay : timeLabel
	);

	const parts = $derived.by(() => {
		if (activeDiffMs === null || activeDiffMs <= 0) {
			return { days: '--', hours: '--', minutes: '--', seconds: '--' };
		}
		const totalSec = Math.floor(activeDiffMs / 1000);
		return {
			days: String(Math.floor(totalSec / 86_400)).padStart(2, '0'),
			hours: String(Math.floor((totalSec % 86_400) / 3_600)).padStart(2, '0'),
			minutes: String(Math.floor((totalSec % 3_600) / 60)).padStart(2, '0'),
			seconds: String(totalSec % 60).padStart(2, '0'),
		};
	});

	const units = $derived([
		{
			key: 'days',
			value: parts.days,
			label: daysLabel,
			valueClass: 'text-secondary',
			accentColor: 'var(--color-success)',
			accentKind: 'pine',
		},
		{
			key: 'hours',
			value: parts.hours,
			label: hoursLabel,
			valueClass: 'text-secondary',
			accentColor: 'var(--color-warning)',
			accentKind: 'star',
		},
		{
			key: 'minutes',
			value: parts.minutes,
			label: minutesLabel,
			valueClass: 'text-secondary',
			accentColor: 'var(--color-info)',
			accentKind: 'snow',
		},
		{
			key: 'seconds',
			value: parts.seconds,
			label: secondsLabel,
			valueClass: 'text-primary',
			accentColor: 'var(--color-primary)',
			accentKind: 'berry',
		},
	]);

	$effect(() => {
		const target = targetMs;
		if (Number.isNaN(target)) {
			now = null;
			return;
		}

		const current = Date.now();
		now = current;
		if (current >= target) return;

		const intervalId = window.setInterval(() => {
			const tickNow = Date.now();
			now = tickNow;
			if (tickNow >= target) {
				window.clearInterval(intervalId);
			}
		}, 1000);

		return () => {
			window.clearInterval(intervalId);
		};
	});
</script>

<div class="relative mx-auto w-full max-w-xl pt-5 sm:pt-6">
	<!-- Perched Santa Hat (berretto) -->
	<svg
		viewBox="0 0 80 68"
		class="pointer-events-none absolute top-0 left-1.5 z-20 w-12 -rotate-12 drop-shadow-md sm:-top-0.5 sm:left-3 sm:w-14"
		aria-hidden="true"
	>
		<defs>
			<linearGradient id="cisf-xmas-hat-red" x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color="var(--color-primary)" />
				<stop offset="100%" stop-color="var(--color-secondary)" />
			</linearGradient>
			<linearGradient id="cisf-xmas-hat-fur" x1="0%" y1="0%" x2="0%" y2="100%">
				<stop offset="0%" stop-color="#ffffff" />
				<stop offset="100%" stop-color="var(--color-base-200)" />
			</linearGradient>
		</defs>
		<!-- Hat crown drooping left -->
		<path
			d="M21 44 C20 22, 34 8, 53 12 C62 14, 67 24, 68 43 Z"
			fill="url(#cisf-xmas-hat-red)"
			stroke="var(--color-secondary)"
			stroke-opacity="0.3"
			stroke-width="1"
		/>
		<path
			d="M23 26 C18 28, 12 31, 10 39 L19 42 C21 35, 25 31, 32 28 Z"
			fill="url(#cisf-xmas-hat-red)"
		/>
		<!-- Golden stitching accent -->
		<path
			d="M25 40 Q46 35 64 40"
			fill="none"
			stroke="var(--color-warning)"
			stroke-width="1.3"
			stroke-dasharray="3 3"
			stroke-linecap="round"
			opacity="0.85"
		/>
		<!-- Highlight fold -->
		<path
			d="M35 16 Q44 13 52 17"
			fill="none"
			stroke="#ffffff"
			stroke-opacity="0.28"
			stroke-width="2.5"
			stroke-linecap="round"
		/>
		<!-- Bobbing Pom-pom -->
		<g class="xmas-hat-bob">
			<circle
				cx="10"
				cy="41"
				r="7"
				fill="url(#cisf-xmas-hat-fur)"
				stroke="var(--color-base-300)"
				stroke-width="1"
			/>
			<circle cx="8" cy="39" r="2" fill="#ffffff" opacity="0.9" />
		</g>
		<!-- Plush fur cuff -->
		<path
			d="M17 44 C17 39, 24 38, 30 40 C36 37, 45 37, 52 40 C58 38, 69 39, 71 45 C72 51, 66 56, 58 55 C50 57, 38 57, 29 55 C21 56, 16 50, 17 44 Z"
			fill="url(#cisf-xmas-hat-fur)"
			stroke="var(--color-base-300)"
			stroke-width="1.1"
		/>
	</svg>

	<!-- Perched Gift Bow (regalo) -->
	<svg
		viewBox="0 0 112 44"
		class="pointer-events-none absolute top-0 left-1/2 z-20 w-24 -translate-x-1/2 drop-shadow-md sm:-top-0.5 sm:w-28"
		aria-hidden="true"
	>
		<defs>
			<linearGradient id="cisf-xmas-bow-gold" x1="0%" y1="0%" x2="100%" y2="100%">
				<stop offset="0%" stop-color="var(--color-warning)" />
				<stop offset="100%" stop-color="var(--color-accent)" />
			</linearGradient>
			<linearGradient id="cisf-xmas-bow-trim" x1="0%" y1="0%" x2="0%" y2="100%">
				<stop offset="0%" stop-color="var(--color-primary)" />
				<stop offset="100%" stop-color="var(--color-secondary)" />
			</linearGradient>
		</defs>
		<!-- Ribbon tails -->
		<path
			d="M49 26 L36 42 L45 38 L52 43 L56 27 Z"
			fill="url(#cisf-xmas-bow-gold)"
			stroke="var(--color-secondary)"
			stroke-opacity="0.25"
			stroke-width="0.9"
		/>
		<path
			d="M63 26 L76 42 L67 38 L60 43 L56 27 Z"
			fill="url(#cisf-xmas-bow-gold)"
			stroke="var(--color-secondary)"
			stroke-opacity="0.25"
			stroke-width="0.9"
		/>
		<!-- Left loop -->
		<path
			d="M52 22 C44 6, 16 2, 14 17 C12 31, 41 28, 52 24 Z"
			fill="url(#cisf-xmas-bow-gold)"
			stroke="var(--color-primary)"
			stroke-opacity="0.35"
			stroke-width="1"
		/>
		<path
			d="M47 21 C38 11, 22 10, 21 17 C21 23, 37 23, 47 22 Z"
			fill="url(#cisf-xmas-bow-trim)"
			opacity="0.24"
		/>
		<!-- Right loop -->
		<path
			d="M60 22 C68 6, 96 2, 98 17 C100 31, 71 28, 60 24 Z"
			fill="url(#cisf-xmas-bow-gold)"
			stroke="var(--color-primary)"
			stroke-opacity="0.35"
			stroke-width="1"
		/>
		<path
			d="M65 21 C74 11, 90 10, 91 17 C91 23, 75 23, 65 22 Z"
			fill="url(#cisf-xmas-bow-trim)"
			opacity="0.24"
		/>
		<!-- Center knot -->
		<rect
			x="49"
			y="15"
			width="14"
			height="13"
			rx="4.5"
			fill="url(#cisf-xmas-bow-trim)"
			stroke="var(--color-warning)"
			stroke-width="1.3"
		/>
		<circle cx="56" cy="19" r="1.5" fill="var(--color-warning)" opacity="0.85" />
	</svg>

	<!-- Main Festive Card -->
	<div
		class="border-primary/40 from-base-100/95 via-base-100/92 to-base-200/90 shadow-primary/15 relative overflow-hidden rounded-2xl border-2 bg-linear-to-b px-4 pt-8 pb-0 text-center shadow-xl backdrop-blur-md sm:px-7 sm:pt-9 {isLast24h
			? 'ring-warning/50 ring-2'
			: ''}"
	>
		<!-- Soft Gift Ribbon Vertical Shimmer -->
		<div
			class="via-warning/10 pointer-events-none absolute inset-y-0 left-1/2 z-0 w-10 -translate-x-1/2 bg-linear-to-r from-transparent to-transparent"
			aria-hidden="true"
		></div>

		<!-- Top Scalloped Snow Rim -->
		<svg
			viewBox="0 0 560 20"
			preserveAspectRatio="none"
			class="pointer-events-none absolute inset-x-0 top-0 z-0 h-4 w-full"
			aria-hidden="true"
		>
			<path
				d="M0 0 H560 V9 C540 16, 515 7, 492 12 C468 18, 444 6, 420 11 C395 17, 368 8, 342 13 C316 19, 286 7, 260 12 C232 17, 206 8, 178 13 C150 18, 126 7, 98 12 C72 17, 46 8, 22 12 C12 14, 5 11, 0 9 Z"
				fill="#ffffff"
				fill-opacity="0.82"
			/>
		</svg>

		<!-- Twinkling Fairy Lights Garland -->
		<svg
			viewBox="0 0 560 36"
			class="pointer-events-none absolute inset-x-0 top-1 z-10 h-7 w-full sm:h-8"
			aria-hidden="true"
		>
			<path
				d="M-6 10 Q28 22 68 14 Q108 26 150 13 Q196 29 242 21 Q280 11 318 21 Q364 29 410 13 Q452 26 492 14 Q532 22 566 10"
				fill="none"
				stroke="var(--color-success)"
				stroke-opacity="0.55"
				stroke-width="1.6"
				stroke-linecap="round"
			/>
			{#each FAIRY_LIGHTS as light (light.id)}
				<g class="xmas-twinkle" style="color: {light.color}; animation-delay: {light.delay};">
					<circle cx={light.cx} cy={light.cy} r="6.5" fill={light.color} opacity="0.22" />
					<rect
						x={light.cx - 1.6}
						y={light.cy - 5.2}
						width="3.2"
						height="2.5"
						rx="0.8"
						fill="var(--color-neutral)"
						opacity="0.7"
					/>
					<circle cx={light.cx} cy={light.cy} r="3.1" fill={light.color} />
					<circle cx={light.cx - 1} cy={light.cy - 1} r="1" fill="#ffffff" opacity="0.85" />
				</g>
			{/each}
		</svg>

		<!-- Falling Snowfall Layer (neve) -->
		<div class="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
			{#each SNOWFLAKES as flake (flake.id)}
				<span
					class="xmas-snowflake"
					style="left: {flake.left}; font-size: {flake.size}; animation-duration: {flake.duration}; animation-delay: {flake.delay}; --xmas-drift: {flake.drift}; --xmas-opacity: {flake.opacity};"
				>
					{flake.glyph}
				</span>
			{/each}
		</div>

		<!-- Foreground Countdown Content -->
		<div class="relative z-10">
			{#if !isClosed}
				<div>
					<div
						class="badge badge-primary badge-soft border-primary/25 gap-2 border px-3.5 py-1.5 text-xs font-extrabold tracking-wider uppercase shadow-2xs sm:text-sm"
					>
						<span class="relative flex size-2.5" aria-hidden="true">
							<span
								class="bg-primary/75 absolute inline-flex h-full w-full animate-ping rounded-full"
							></span>
							<span class="bg-primary relative inline-flex size-2.5 rounded-full"></span>
						</span>
						{#if isLast24h}
							<Clock class="size-4 shrink-0" />
						{:else}
							<Gift class="size-4 shrink-0" />
						{/if}
						<span>{activeBadgeLabel}</span>
					</div>

					{#if activeSubtitle}
						<p
							class="text-base-content/80 mx-auto mt-2.5 max-w-md text-xs leading-relaxed font-semibold sm:text-sm"
						>
							{activeSubtitle}
						</p>
					{/if}

					<div class="mt-2.5 leading-tight">
						<p
							class="from-primary to-secondary bg-linear-to-r bg-clip-text font-mono text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl md:text-4xl"
						>
							{displayDateLabel}
						</p>
						<p
							class="from-primary to-secondary mt-0.5 bg-linear-to-r bg-clip-text font-mono text-xl font-extrabold tracking-tight text-transparent sm:text-2xl md:text-3xl"
						>
							{displayTimeLabel}
						</p>
						{#if isBeforeReopen}
							<p class="text-success mt-1 text-xs font-bold tracking-wide uppercase">
								→ poi aperte fino al {dateLabel}
							</p>
						{/if}
					</div>

					<div class="mt-4 grid grid-cols-4 gap-2 sm:gap-3.5" aria-hidden="true">
						{#each units as unit (unit.key)}
							<div
								class="border-primary/25 bg-base-100/85 relative overflow-hidden rounded-xl border px-2 pt-3.5 pb-2.5 shadow-xs backdrop-blur-xs transition-transform duration-300 hover:-translate-y-0.5 sm:px-3 sm:pt-4 sm:pb-3.5 {unit.key ===
									'seconds' && isLast24h
									? 'ring-primary/35 ring-2'
									: ''}"
							>
								<!-- Tile Snow Cap -->
								<svg
									viewBox="0 0 120 14"
									preserveAspectRatio="none"
									class="pointer-events-none absolute inset-x-0 top-0 h-3 w-full"
								>
									<path
										d="M0 0 H120 V6 C104 12, 88 4, 70 9 C52 13, 36 5, 18 9 C10 11, 4 9, 0 7 Z"
										fill="#ffffff"
										fill-opacity="0.92"
									/>
									<path
										d="M0 7 C4 9, 10 11, 18 9 C36 5, 52 13, 70 9 C88 4, 104 12, 120 6"
										fill="none"
										stroke="var(--color-base-300)"
										stroke-opacity="0.65"
										stroke-width="1"
									/>
								</svg>

								<!-- Tiny corner holiday accent -->
								<span
									class="pointer-events-none absolute top-1 right-1.5 text-[9px] leading-none font-bold opacity-80 sm:text-[10px]"
									style="color: {unit.accentColor};"
								>
									{#if unit.accentKind === 'pine'}
										✦
									{:else if unit.accentKind === 'star'}
										★
									{:else if unit.accentKind === 'snow'}
										❄
									{:else}
										●
									{/if}
								</span>

								<div
									class="{unit.valueClass} font-mono text-2xl leading-none font-extrabold tabular-nums sm:text-4xl"
								>
									{unit.value}
								</div>
								<div
									class="text-base-content/70 mt-1.5 text-[10px] font-bold tracking-wider uppercase sm:text-xs"
								>
									{unit.label}
								</div>
							</div>
						{/each}
					</div>
				</div>
			{:else}
				<div class="py-1">
					<div
						class="badge badge-primary badge-soft border-primary/25 gap-2 border px-3.5 py-1.5 text-xs font-extrabold tracking-wider uppercase sm:text-sm"
					>
						<Snowflake class="size-4 shrink-0" />
						<span>{closedBadgeLabel}</span>
					</div>
					<div class="text-secondary mt-2.5 font-mono leading-tight font-extrabold">
						<p class="text-xl sm:text-2xl">{dateLabel}</p>
						<p class="text-lg sm:text-xl">{timeLabel}</p>
					</div>
					<p class="text-base-content/75 mx-auto mt-2 max-w-md text-sm font-medium">
						{closedText}
					</p>
				</div>
			{/if}
		</div>

		<!-- Bottom Illustrated Winter Bologna Vignette (Due Torri, tree, pupazzo, regalo, babbo) -->
		<div class="relative z-10 -mx-4 mt-5 sm:-mx-7" aria-hidden="true">
			<svg viewBox="0 0 560 94" class="pointer-events-none block h-auto w-full">
				<defs>
					<linearGradient id="cisf-xmas-hill-back" x1="0%" y1="0%" x2="0%" y2="100%">
						<stop offset="0%" stop-color="var(--color-base-200)" stop-opacity="0.95" />
						<stop offset="100%" stop-color="var(--color-base-300)" stop-opacity="0.7" />
					</linearGradient>
					<linearGradient id="cisf-xmas-hill-front" x1="0%" y1="0%" x2="0%" y2="100%">
						<stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
						<stop offset="100%" stop-color="var(--color-base-200)" stop-opacity="0.96" />
					</linearGradient>
					<linearGradient id="cisf-xmas-pine" x1="0%" y1="0%" x2="0%" y2="100%">
						<stop offset="0%" stop-color="var(--color-success)" />
						<stop offset="100%" stop-color="color-mix(in srgb, var(--color-success) 72%, black)" />
					</linearGradient>
				</defs>

				<!-- Subtle Sky Sparkles -->
				<g class="xmas-star-glow" style="animation-delay: 0.2s;">
					<path
						d="M148 22 L150 27 L155 29 L150 31 L148 36 L146 31 L141 29 L146 27 Z"
						fill="var(--color-warning)"
						opacity="0.75"
					/>
				</g>
				<g class="xmas-star-glow" style="animation-delay: 1.1s;">
					<path
						d="M348 16 L349.5 20 L353.5 21.5 L349.5 23 L348 27 L346.5 23 L342.5 21.5 L346.5 20 Z"
						fill="var(--color-warning)"
						opacity="0.7"
					/>
				</g>
				<circle cx="238" cy="24" r="1.6" fill="var(--color-warning)" opacity="0.55" />
				<circle cx="422" cy="18" r="1.5" fill="#ffffff" opacity="0.9" />
				<circle cx="122" cy="16" r="1.4" fill="#ffffff" opacity="0.85" />

				<!-- Background Silhouette: Due Torri di Bologna (Asinelli & Garisenda) -->
				<g fill="var(--color-primary)" opacity="0.14">
					<!-- Torre degli Asinelli -->
					<g transform="translate(274 72) rotate(-1.5)">
						<path d="M-8 0 L-5 -58 L5 -58 L8 0 Z" />
						<rect x="-7" y="-61" width="14" height="4" rx="0.8" />
						<path d="M-7 -61 L-5 -64 L-3 -61 L-1 -64 L1 -61 L3 -64 L5 -61 L7 -64 L7 -61 Z" />
					</g>
					<!-- Torre della Garisenda -->
					<g transform="translate(296 74) rotate(4.2)">
						<path d="M-7 0 L-5.5 -36 L5.5 -36 L7 0 Z" />
						<rect x="-6.5" y="-38.5" width="13" height="3" rx="0.6" />
					</g>
				</g>
				<!-- Tiny snow caps on Due Torri -->
				<path
					d="M266 12 Q272 9 278 12"
					fill="none"
					stroke="#ffffff"
					stroke-width="2"
					stroke-linecap="round"
					opacity="0.85"
				/>
				<path
					d="M292 36 Q298 34 303 37"
					fill="none"
					stroke="#ffffff"
					stroke-width="1.8"
					stroke-linecap="round"
					opacity="0.85"
				/>

				<!-- Back Snow Hill -->
				<path
					d="M0 66 Q95 46 210 62 Q335 76 445 56 Q510 46 560 58 V94 H0 Z"
					fill="url(#cisf-xmas-hill-back)"
				/>

				<!-- Left: Smaller Christmas Tree -->
				<g transform="translate(102 74)">
					<rect x="-3" y="-7" width="6" height="9" rx="1" fill="var(--color-accent)" />
					<path d="M0 -42 L-16 -22 H16 Z" fill="url(#cisf-xmas-pine)" />
					<path d="M0 -30 L-19 -8 H19 Z" fill="url(#cisf-xmas-pine)" />
					<path d="M0 -42 L-7 -33 Q0 -31 7 -33 Z" fill="#ffffff" opacity="0.88" />
					<path d="M0 -30 L-9 -19 Q0 -16 9 -19 Z" fill="#ffffff" opacity="0.55" />
					<circle cx="-6" cy="-14" r="2.1" fill="var(--color-primary)" />
					<circle cx="7" cy="-12" r="2" fill="var(--color-warning)" />
					<circle cx="3" cy="-24" r="1.9" fill="var(--color-secondary)" />
					<circle cx="0" cy="-43" r="2.6" fill="var(--color-warning)" />
				</g>

				<!-- Left: Tall Christmas Tree with Glowing Star Topper -->
				<g transform="translate(58 76)">
					<rect x="-4" y="-9" width="8" height="12" rx="1.2" fill="var(--color-accent)" />
					<path d="M0 -56 L-17 -35 H17 Z" fill="url(#cisf-xmas-pine)" />
					<path d="M0 -43 L-22 -20 H22 Z" fill="url(#cisf-xmas-pine)" />
					<path d="M0 -30 L-26 -7 H26 Z" fill="url(#cisf-xmas-pine)" />
					<!-- Snow dusted boughs -->
					<path d="M0 -56 L-7 -47 Q0 -44 7 -47 Z" fill="#ffffff" opacity="0.92" />
					<path
						d="M-11 -35 Q-5 -32 0 -35 Q6 -32 11 -35"
						fill="none"
						stroke="#ffffff"
						stroke-width="2"
						stroke-linecap="round"
						opacity="0.85"
					/>
					<path
						d="M-16 -20 Q-8 -16 0 -19 Q8 -16 16 -20"
						fill="none"
						stroke="#ffffff"
						stroke-width="2.2"
						stroke-linecap="round"
						opacity="0.85"
					/>
					<!-- Baubles -->
					<circle cx="-9" cy="-12" r="2.5" fill="var(--color-primary)" />
					<circle cx="11" cy="-11" r="2.4" fill="var(--color-warning)" />
					<circle cx="1" cy="-15" r="2.2" fill="var(--color-base-100)" />
					<circle cx="-7" cy="-26" r="2.2" fill="var(--color-warning)" />
					<circle cx="8" cy="-25" r="2.3" fill="var(--color-primary)" />
					<circle cx="-2" cy="-38" r="2" fill="var(--color-secondary)" />
					<circle cx="5" cy="-42" r="1.8" fill="var(--color-warning)" />
					<!-- Glowing Star Topper -->
					<g class="xmas-star-glow" transform="translate(0 -59)">
						<circle cx="0" cy="0" r="8" fill="var(--color-warning)" opacity="0.28" />
						<path
							d="M0 -6.5 L1.8 -2 L6.5 -1.8 L2.8 1.2 L4 5.8 L0 3.2 L-4 5.8 L-2.8 1.2 L-6.5 -1.8 L-1.8 -2 Z"
							fill="var(--color-warning)"
						/>
					</g>
				</g>

				<!-- Foreground Snow Hill -->
				<path
					d="M0 76 Q115 62 230 74 Q360 86 468 70 Q518 64 560 72 V94 H0 Z"
					fill="url(#cisf-xmas-hill-front)"
				/>

				<!-- Center-Left: Snowman (pupazzo) with Bologna Crimson Scarf -->
				<g transform="translate(186 77)">
					<!-- Shadow -->
					<ellipse cx="0" cy="2" rx="18" ry="4" fill="var(--color-base-300)" opacity="0.7" />
					<!-- Stick arms -->
					<path
						d="M-12 -22 L-25 -32 M-21 -29 L-24 -36 M-22 -30 L-28 -29"
						stroke="var(--color-accent)"
						stroke-width="2"
						stroke-linecap="round"
					/>
					<path
						d="M12 -22 L24 -33 M20 -29 L23 -36 M21 -30 L28 -31"
						stroke="var(--color-accent)"
						stroke-width="2"
						stroke-linecap="round"
					/>
					<!-- Lower & middle bodies -->
					<circle
						cx="0"
						cy="-11"
						r="14"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="1.2"
					/>
					<circle
						cx="0"
						cy="-28"
						r="10.5"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="1.2"
					/>
					<!-- Coal buttons -->
					<circle cx="0" cy="-23" r="1.5" fill="var(--color-neutral)" />
					<circle cx="0" cy="-16" r="1.6" fill="var(--color-neutral)" />
					<circle cx="0" cy="-9" r="1.6" fill="var(--color-neutral)" />
					<!-- Head -->
					<circle
						cx="0"
						cy="-44"
						r="8.5"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="1.2"
					/>
					<!-- Eyes, cheeks & smile -->
					<circle cx="-3" cy="-46" r="1.25" fill="var(--color-neutral)" />
					<circle cx="3" cy="-46" r="1.25" fill="var(--color-neutral)" />
					<circle cx="-4.8" cy="-43" r="1.3" fill="var(--color-primary)" opacity="0.32" />
					<circle cx="4.8" cy="-43" r="1.3" fill="var(--color-primary)" opacity="0.32" />
					<!-- Carrot nose -->
					<path d="M0 -44.2 L9 -42.5 L0 -41.6 Z" fill="var(--color-accent)" />
					<path
						d="M-3.2 -40 Q0 -38 3.2 -40"
						fill="none"
						stroke="var(--color-neutral)"
						stroke-width="1.1"
						stroke-linecap="round"
					/>
					<!-- Bologna Crimson Knitted Scarf -->
					<path
						d="M-9.5 -36.5 Q0 -33 9.5 -36.5 L9.5 -32.2 Q0 -29 -9.5 -32.2 Z"
						fill="var(--color-primary)"
					/>
					<path d="M4.5 -34 L9 -21 L14 -23 L9.5 -35 Z" fill="var(--color-primary)" />
					<path
						d="M6.5 -28 L11.5 -29.8 M8 -24 L13 -25.8"
						stroke="var(--color-warning)"
						stroke-width="1.3"
						stroke-linecap="round"
					/>
					<!-- Cozy Santa Beanie on Snowman -->
					<path
						d="M-7.5 -50 C-6 -61, 4 -62, 8.5 -53 L12 -49 L7 -49.5 Z"
						fill="var(--color-primary)"
					/>
					<rect
						x="-8.5"
						y="-51.5"
						width="17"
						height="4"
						rx="2"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
					<circle
						cx="13"
						cy="-48.5"
						r="2.7"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
				</g>

				<!-- Center-Right: Gift Boxes (regalo) -->
				<g transform="translate(362 79)">
					<ellipse cx="18" cy="2" rx="34" ry="4" fill="var(--color-base-300)" opacity="0.65" />
					<!-- Box 1: Bologna Crimson -->
					<rect
						x="-12"
						y="-22"
						width="26"
						height="22"
						rx="2.5"
						fill="var(--color-primary)"
						stroke="var(--color-secondary)"
						stroke-opacity="0.3"
						stroke-width="1"
					/>
					<rect x="-14" y="-26" width="30" height="6" rx="1.8" fill="var(--color-secondary)" />
					<rect x="-1.5" y="-26" width="5" height="26" fill="var(--color-warning)" />
					<rect x="-12" y="-12" width="26" height="4" fill="var(--color-warning)" />
					<path
						d="M1 -26 C-6 -33, -12 -27, -2 -25 Z M1 -26 C8 -33, 14 -27, 4 -25 Z"
						fill="var(--color-warning)"
					/>

					<!-- Box 2: Evergreen Pine -->
					<rect x="18" y="-17" width="22" height="17" rx="2.2" fill="var(--color-success)" />
					<rect
						x="16.5"
						y="-20.5"
						width="25"
						height="5"
						rx="1.5"
						fill="color-mix(in srgb, var(--color-success) 82%, black)"
					/>
					<rect x="27" y="-20.5" width="4" height="20.5" fill="var(--color-base-100)" />
					<path
						d="M29 -20.5 C23 -26, 18 -21, 27 -20 Z M29 -20.5 C35 -26, 40 -21, 31 -20 Z"
						fill="var(--color-warning)"
					/>

					<!-- Box 3: Small Gold Parcel -->
					<rect x="7" y="-11" width="14" height="11" rx="1.8" fill="var(--color-warning)" />
					<rect x="12.5" y="-11" width="3" height="11" fill="var(--color-primary)" />
					<path
						d="M14 -11 C10 -15.5, 7 -12, 12.5 -10.8 Z M14 -11 C18 -15.5, 21 -12, 15.5 -10.8 Z"
						fill="var(--color-primary)"
					/>
				</g>

				<!-- Right: Jolly Waving Santa Claus (babbo) -->
				<g transform="translate(476 79)">
					<!-- Shadow -->
					<ellipse cx="0" cy="2" rx="22" ry="4" fill="var(--color-base-300)" opacity="0.65" />
					<!-- Waving Right Arm -->
					<g class="xmas-wave">
						<path
							d="M-12 -24 L-26 -35"
							stroke="var(--color-primary)"
							stroke-width="8"
							stroke-linecap="round"
						/>
						<circle cx="-26" cy="-35" r="4.5" fill="#ffffff" />
						<circle cx="-29.5" cy="-39.5" r="4.2" fill="var(--color-secondary)" />
					</g>
					<!-- Left Arm -->
					<path
						d="M12 -24 L21 -14"
						stroke="var(--color-primary)"
						stroke-width="8"
						stroke-linecap="round"
					/>
					<circle cx="21" cy="-14" r="4.2" fill="#ffffff" />
					<circle cx="23.5" cy="-11" r="3.8" fill="var(--color-secondary)" />
					<!-- Crimson Coat Body -->
					<path
						d="M-18 2 C-18 -16, -13 -31, 0 -31 C13 -31, 18 -16, 18 2 Z"
						fill="var(--color-primary)"
					/>
					<!-- Coat vertical fur trim & hem -->
					<rect x="-3" y="-30" width="6" height="32" fill="#ffffff" opacity="0.95" />
					<rect
						x="-18"
						y="-3"
						width="36"
						height="5"
						rx="2.5"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
					<!-- Belt & Golden Buckle -->
					<rect x="-16.5" y="-14" width="33" height="5" rx="1.5" fill="var(--color-neutral)" />
					<rect
						x="-5"
						y="-15.5"
						width="10"
						height="8"
						rx="1.6"
						fill="var(--color-warning)"
						stroke="var(--color-neutral)"
						stroke-width="1"
					/>
					<rect x="-2.2" y="-12.8" width="4.4" height="2.6" rx="0.6" fill="var(--color-neutral)" />
					<!-- Head & Rosy Face -->
					<circle
						cx="0"
						cy="-41"
						r="10.5"
						fill="#f7d6bf"
						stroke="var(--color-accent)"
						stroke-opacity="0.25"
						stroke-width="1"
					/>
					<!-- Fluffy Beard -->
					<path
						d="M-10.5 -39 C-12 -28, -5 -22, 0 -22 C5 -22, 12 -28, 10.5 -39 C7 -35, 3 -34, 0 -36 C-3 -34, -7 -35, -10.5 -39 Z"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
					<!-- Eyes, Cheeks, Nose & Moustache -->
					<circle cx="-3.6" cy="-42.5" r="1.3" fill="var(--color-neutral)" />
					<circle cx="3.6" cy="-42.5" r="1.3" fill="var(--color-neutral)" />
					<circle cx="-6" cy="-39.5" r="1.8" fill="var(--color-primary)" opacity="0.28" />
					<circle cx="6" cy="-39.5" r="1.8" fill="var(--color-primary)" opacity="0.28" />
					<path
						d="M-6.5 -37.2 Q-2.8 -39.8 0 -37.4 Q2.8 -39.8 6.5 -37.2 Q2.5 -34.2 0 -35.8 Q-2.5 -34.2 -6.5 -37.2 Z"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.6"
					/>
					<circle cx="0" cy="-39.4" r="2.2" fill="var(--color-primary)" opacity="0.72" />
					<!-- Santa Hat -->
					<path
						d="M-10.5 -47 C-8 -61, 8 -63, 13 -50 L20 -44 L11 -45.5 Z"
						fill="var(--color-primary)"
					/>
					<rect
						x="-11.5"
						y="-49.5"
						width="23"
						height="4.8"
						rx="2.4"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
					<circle
						cx="21"
						cy="-43.5"
						r="3.2"
						fill="#ffffff"
						stroke="var(--color-base-300)"
						stroke-width="0.9"
					/>
				</g>
			</svg>
		</div>
	</div>
</div>

<style>
	@keyframes xmas-snowfall {
		0% {
			transform: translate3d(0, -14%, 0) rotate(0deg);
			opacity: 0;
		}
		10% {
			opacity: var(--xmas-opacity, 0.65);
		}
		50% {
			transform: translate3d(var(--xmas-drift, 10px), 215px, 0) rotate(140deg);
			opacity: var(--xmas-opacity, 0.65);
		}
		90% {
			opacity: var(--xmas-opacity, 0.65);
		}
		100% {
			transform: translate3d(calc(var(--xmas-drift, 10px) * -0.5), 430px, 0) rotate(280deg);
			opacity: 0;
		}
	}

	@keyframes xmas-twinkle {
		0%,
		100% {
			opacity: 1;
			filter: drop-shadow(0 0 2px currentColor);
		}
		50% {
			opacity: 0.45;
			filter: none;
		}
	}

	@keyframes xmas-hat-bob {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(1.8px);
		}
	}

	@keyframes xmas-star-glow {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.58;
		}
	}

	@keyframes xmas-wave {
		0%,
		100% {
			transform: rotate(0deg);
		}
		25% {
			transform: rotate(-10deg);
		}
		60% {
			transform: rotate(8deg);
		}
	}

	.xmas-snowflake {
		position: absolute;
		top: -1rem;
		color: #ffffff;
		text-shadow: 0 0 4px color-mix(in srgb, var(--color-info) 45%, white);
		animation-name: xmas-snowfall;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
		will-change: transform, opacity;
		user-select: none;
	}

	.xmas-twinkle {
		animation: xmas-twinkle 2.6s ease-in-out infinite;
	}

	.xmas-hat-bob {
		animation: xmas-hat-bob 3.2s ease-in-out infinite;
	}

	.xmas-star-glow {
		animation: xmas-star-glow 2.4s ease-in-out infinite;
	}

	.xmas-wave {
		transform-box: fill-box;
		transform-origin: 90% 88%;
		animation: xmas-wave 2.8s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.xmas-snowflake,
		.xmas-twinkle,
		.xmas-hat-bob,
		.xmas-star-glow,
		.xmas-wave {
			animation: none !important;
		}

		.xmas-snowflake {
			display: none;
		}
	}
</style>
