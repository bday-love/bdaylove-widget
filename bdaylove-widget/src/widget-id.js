/**
 * Accepts a bare widget ID or the whole embed code from the partner panel.
 *
 * @param {string} value Pasted value.
 * @return {string} Widget ID.
 */
export function parseWidgetId( value ) {
	const match = value.match( /data-widget-id=["']([^"']+)["']/ );
	return ( match ? match[ 1 ] : value ).trim();
}
