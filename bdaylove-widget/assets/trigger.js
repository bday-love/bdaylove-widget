/**
 * Opens the bday.love booking widget from any `.trigger-bday-widget` element.
 *
 * Uses the booking widget already on the page, or adds a hidden one on the
 * first click. The widget opens its calendar on BDAY_WIDGET_OPEN_CALENDAR and
 * embed.js shows it fullscreen on BDAY_WIDGET_OPEN_MODAL.
 */
( function () {
	const config = window.bdayloveWidget;
	if ( ! config || ! config.scriptUrl ) {
		return;
	}

	const OPEN_TIMEOUT_MS = 10000;
	// The closing widget focuses a control of its own first.
	const FOCUS_RETURN_DELAY_MS = 100;
	const isBooking = ( container ) =>
		( container.dataset.type || 'booking' ).toLowerCase() === 'booking';
	const containers = () =>
		Array.from(
			document.querySelectorAll( '.bday-widget-container' )
		).filter( isBooking );

	// The click being served: { trigger, opener, timer, iframe, notified }.
	let pending = null;
	// The widget shown after a click: { iframe, opener }.
	let shown = null;

	function createHiddenContainer( widgetId ) {
		const container = document.createElement( 'div' );
		container.className = 'bday-widget-container';
		container.dataset.widgetId = widgetId;
		container.dataset.mode = 'modal';
		container.dataset.hiddenUntilOpen = 'true';
		// Laid out at full width, so that the widget starts in its final layout.
		container.style.cssText =
			'position:fixed;top:0;left:0;right:0;height:0;overflow:hidden;visibility:hidden';
		document.body.appendChild( container );
		return container;
	}

	// Every run of embed.js renders the containers that are still empty.
	function renderContainers() {
		return new Promise( ( resolve, reject ) => {
			const script = document.createElement( 'script' );
			script.src = config.scriptUrl;
			script.onload = resolve;
			script.onerror = reject;
			document.head.appendChild( script );
		} );
	}

	function requestOpen( iframe ) {
		iframe.contentWindow.postMessage(
			{ type: 'BDAY_WIDGET_OPEN_CALENDAR' },
			new URL( iframe.src ).origin
		);
	}

	function settle() {
		clearTimeout( pending.timer );
		pending.trigger.removeAttribute( 'aria-busy' );
		pending = null;
	}

	async function open( trigger, opener, widgetId ) {
		const fallback = () => {
			settle();
			window.location.href = new URL(
				`/widget/${ encodeURIComponent( widgetId ) }`,
				config.scriptUrl
			).href;
		};
		pending = {
			trigger,
			opener,
			timer: setTimeout( fallback, OPEN_TIMEOUT_MS ),
		};
		trigger.setAttribute( 'aria-busy', 'true' );

		let container = containers().find(
			( item ) => item.dataset.widgetId === widgetId
		);
		if ( ! container ) {
			container = createHiddenContainer( widgetId );
		}

		const current = pending;
		let iframe = container.querySelector( 'iframe' );
		if ( iframe ) {
			// It may be waiting below the fold for lazy loading.
			iframe.loading = 'eager';
			current.iframe = iframe;
			requestOpen( iframe );
			return;
		}

		try {
			await renderContainers();
		} catch {
			if ( pending === current ) {
				fallback();
			}
			return;
		}
		iframe = container.querySelector( 'iframe' );
		if ( iframe ) {
			iframe.loading = 'eager';
			current.iframe = iframe;
		}
	}

	window.addEventListener( 'message', ( event ) => {
		if (
			shown &&
			event.source === shown.iframe.contentWindow &&
			event.data &&
			event.data.type === 'BDAY_WIDGET_CLOSE_MODAL'
		) {
			const { opener } = shown;
			shown = null;
			setTimeout(
				() => opener.focus( { preventScroll: true } ),
				FOCUS_RETURN_DELAY_MS
			);
			return;
		}

		const iframe = pending && pending.iframe;
		if (
			! iframe ||
			event.source !== iframe.contentWindow ||
			event.origin !== new URL( iframe.src ).origin ||
			! event.data
		) {
			return;
		}
		if ( event.data.type === 'BDAY_WIDGET_OPEN_MODAL' ) {
			shown = { iframe, opener: pending.opener };
			settle();
			// After embed.js has saved the styles to restore on close.
			setTimeout( () => {
				if ( iframe.parentElement.dataset.hiddenUntilOpen ) {
					iframe.style.visibility = 'visible';
				}
				iframe.focus( { preventScroll: true } );
			}, 0 );
			return;
		}
		// The first message means that the widget has started listening.
		if ( ! pending.notified ) {
			pending.notified = true;
			requestOpen( iframe );
		}
	} );

	document.addEventListener( 'click', ( event ) => {
		const target = event.target;
		const trigger =
			target.closest && target.closest( '.trigger-bday-widget' );
		if (
			! trigger ||
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		) {
			return;
		}
		const [ firstContainer ] = containers();
		const widgetId =
			trigger.dataset.widgetId ||
			config.widgetId ||
			( firstContainer && firstContainer.dataset.widgetId );
		if ( ! widgetId ) {
			return;
		}
		event.preventDefault();
		if ( pending ) {
			return;
		}
		open( trigger, target.closest( 'a, button' ) || trigger, widgetId );
	} );
} )();
