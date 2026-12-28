<?php
/**
 * Plugin Name: Bdaylove Widget
 * Description: Widgety bday.love (rezerwacje, wydarzenia, bilety, karnety, wynajem sali, dokumenty) i przycisk „Rezerwuj” na Twojej stronie.
 * Version: 1.1.0
 * Requires at least: 6.3
 * Requires PHP: 7.4
 * Author: bdaylove
 * License: GPLv2 or later
 * Text Domain: bdaylove-widget
 */

namespace Bdaylove\Widget;

defined( 'ABSPATH' ) || exit;

const VERSION            = '1.1.0';
const DEFAULT_SCRIPT_URL = 'https://www.bday.love/embed.js';

/** Widget types understood by embed.js (`data-type`). */
const WIDGET_TYPES = [ 'booking', 'events', 'ticket', 'passes', 'room-rental', 'waiver' ];

require_once plugin_dir_path( __FILE__ ) . 'includes/Settings.php';

new Settings();

/**
 * Load plugin textdomain.
 */
function load_textdomain() {
	load_plugin_textdomain( 'bdaylove-widget', false, dirname( plugin_basename( __FILE__ ) ) . '/languages' );
}
add_action( 'plugins_loaded', __NAMESPACE__ . '\load_textdomain' );

/**
 * Register the blocks.
 */
function register_blocks() {
	register_block_type(
		__DIR__ . '/build',
		[ 'render_callback' => __NAMESPACE__ . '\render_widget_block' ]
	);
	register_block_type(
		__DIR__ . '/build/trigger-button',
		[ 'render_callback' => __NAMESPACE__ . '\render_trigger_block' ]
	);
}
add_action( 'init', __NAMESPACE__ . '\register_blocks' );

/**
 * Address of embed.js.
 *
 * @return string
 */
function get_script_url() {
	return get_option( 'bdaylove_script_url' ) ?: DEFAULT_SCRIPT_URL;
}

/**
 * Accept a bare widget ID or the whole embed code copied from the partner panel.
 *
 * @param mixed $value Pasted value.
 * @return string
 */
function sanitize_widget_id( $value ) {
	$value = (string) $value;
	if ( preg_match( '/data-widget-id=["\']([^"\']+)["\']/', $value, $matches ) ) {
		$value = $matches[1];
	}
	return sanitize_text_field( $value );
}

/**
 * Load the script that opens the booking widget from `.trigger-bday-widget`.
 */
function enqueue_trigger_script() {
	if ( wp_script_is( 'bdaylove-trigger', 'enqueued' ) ) {
		return;
	}
	wp_enqueue_script(
		'bdaylove-trigger',
		plugins_url( 'assets/trigger.js', __FILE__ ),
		[],
		VERSION,
		[
			'in_footer' => true,
			'strategy'  => 'defer',
		]
	);
	wp_add_inline_script(
		'bdaylove-trigger',
		'window.bdayloveWidget = ' . wp_json_encode(
			[
				'scriptUrl' => get_script_url(),
				'widgetId'  => (string) get_option( 'bdaylove_widget_id', '' ),
			]
		) . ';',
		'before'
	);
}

/**
 * With a default widget set, any element with the trigger class works on every page.
 */
function enqueue_default_trigger() {
	if ( get_option( 'bdaylove_widget_id' ) ) {
		enqueue_trigger_script();
	}
}
add_action( 'wp_enqueue_scripts', __NAMESPACE__ . '\enqueue_default_trigger' );

/**
 * Setup hint shown in place of a widget without an ID, never to visitors.
 *
 * @param string $message Hint.
 * @return string
 */
function render_editor_notice( $message ) {
	if ( ! current_user_can( 'edit_posts' ) ) {
		return '';
	}
	return '<p class="bdaylove-widget-notice" style="border:1px dashed currentColor;padding:1em;">' . esc_html( $message ) . '</p>';
}

/**
 * Render a widget container for embed.js.
 *
 * @param array $attributes Attributes: widgetId, widgetMode, widgetType.
 * @return string The rendered HTML.
 */
function render_bday_widget( $attributes ) {
	$type = $attributes['widgetType'] ?? 'booking';
	if ( ! in_array( $type, WIDGET_TYPES, true ) ) {
		$type = 'booking';
	}
	$mode = 'modal' === ( $attributes['widgetMode'] ?? '' ) ? 'modal' : 'inline';

	$widget_id = trim( (string) ( $attributes['widgetId'] ?? '' ) );
	// All widgets of a venue share one ID, except for waivers.
	if ( '' === $widget_id && 'waiver' !== $type ) {
		$widget_id = (string) get_option( 'bdaylove_widget_id', '' );
	}
	if ( '' === $widget_id ) {
		return render_editor_notice(
			'waiver' === $type
				? __( 'Widget Bday Love: podaj identyfikator widgetu dokumentu uczestnika (jest inny niż domyślny).', 'bdaylove-widget' )
				: __( 'Widget Bday Love: ustaw identyfikator w bloku albo w Ustawienia → Widget Bdaylove.', 'bdaylove-widget' )
		);
	}

	wp_enqueue_script(
		'bdaylove-embed',
		get_script_url(),
		[],
		null,
		[
			'in_footer' => true,
			'strategy'  => 'async',
		]
	);

	return sprintf(
		'<div class="bday-widget-container" data-widget-id="%s" data-mode="%s" data-type="%s"></div>',
		esc_attr( $widget_id ),
		esc_attr( $mode ),
		esc_attr( $type )
	);
}

/**
 * Render the widget block.
 *
 * @param array $attributes The block attributes.
 * @return string
 */
function render_widget_block( $attributes ) {
	$html = render_bday_widget( $attributes );
	return '' === $html ? '' : sprintf( '<div %s>%s</div>', get_block_wrapper_attributes(), $html );
}

/**
 * Render a link that opens the booking widget. Without JavaScript it leads to
 * the hosted booking page.
 *
 * @param string $label     Link text; empty for the default one.
 * @param string $widget_id Widget ID; empty for the default one.
 * @param string $extra     Extra, already escaped attributes.
 * @return string
 */
function render_trigger_link( $label = '', $widget_id = '', $extra = '' ) {
	$widget_id = trim( (string) $widget_id );
	if ( '' === $widget_id ) {
		$widget_id = (string) get_option( 'bdaylove_widget_id', '' );
	}
	if ( '' === $widget_id ) {
		return '';
	}
	enqueue_trigger_script();

	$label = trim( wp_strip_all_tags( (string) $label ) );

	return sprintf(
		'<a href="%s" data-widget-id="%s" %s>%s</a>',
		esc_url( dirname( get_script_url() ) . '/widget/' . rawurlencode( $widget_id ) ),
		esc_attr( $widget_id ),
		$extra,
		esc_html( '' !== $label ? $label : __( 'Rezerwuj', 'bdaylove-widget' ) )
	);
}

/**
 * Render a trigger button, or a setup hint for editors.
 *
 * @param string $label     Button text.
 * @param string $widget_id Widget ID.
 * @return string
 */
function render_trigger_button( $label, $widget_id ) {
	$link = render_trigger_link( $label, $widget_id, 'class="trigger-bday-widget wp-block-button__link wp-element-button"' );
	if ( '' !== $link ) {
		// The look of the core Button block; block themes load it on demand.
		wp_enqueue_style( 'wp-block-button' );
		return $link;
	}
	return render_editor_notice( __( 'Przycisk rezerwacji: ustaw identyfikator w bloku albo w Ustawienia → Widget Bdaylove.', 'bdaylove-widget' ) );
}

/**
 * Render the trigger button block.
 *
 * @param array $attributes The block attributes.
 * @return string
 */
function render_trigger_block( $attributes ) {
	$html = render_trigger_button( $attributes['label'] ?? '', $attributes['widgetId'] ?? '' );
	return '' === $html ? '' : sprintf( '<div %s>%s</div>', get_block_wrapper_attributes( [ 'class' => 'wp-block-button' ] ), $html );
}

/**
 * Handle the widget shortcode.
 *
 * @param array|string $atts The shortcode attributes.
 * @return string The widget HTML.
 */
function shortcode_handler( $atts ) {
	$atts = shortcode_atts(
		[
			'id'   => '',
			'mode' => 'inline',
			'type' => 'booking',
		],
		$atts,
		'bday-love'
	);

	return render_bday_widget(
		[
			'widgetId'   => $atts['id'],
			'widgetMode' => $atts['mode'],
			'widgetType' => $atts['type'],
		]
	);
}
add_shortcode( 'bday-love', __NAMESPACE__ . '\shortcode_handler' );
add_shortcode( 'bday-love-widget', __NAMESPACE__ . '\shortcode_handler' );

/**
 * Handle the trigger button shortcode.
 *
 * @param array|string $atts The shortcode attributes.
 * @return string The button HTML.
 */
function button_shortcode_handler( $atts ) {
	$atts = shortcode_atts(
		[
			'id'    => '',
			'label' => '',
		],
		$atts,
		'bday-love-button'
	);
	return render_trigger_button( $atts['label'], $atts['id'] );
}
add_shortcode( 'bday-love-button', __NAMESPACE__ . '\button_shortcode_handler' );

/**
 * Inject Book button into menu.
 *
 * @param string $items The menu items.
 * @param object $args The menu arguments.
 * @return string The filtered menu items.
 */
function bdaylove_inject_menu_button( $items, $args ) {
	if ( ! get_option( 'bdaylove_auto_menu_button', false ) ) {
		return $items;
	}

	$locations = [ 'primary', 'main', 'main-menu', 'header', 'primary-menu', 'menu-1', 'top-bar', 'main-nav' ];
	if ( ! isset( $args->theme_location ) || ! in_array( $args->theme_location, $locations, true ) ) {
		return $items;
	}

	$link = render_trigger_link( '', '', 'class="trigger-bday-widget" style="font-weight: bold; color: #d63638;"' );
	if ( '' === $link ) {
		return $items;
	}
	return $items . '<li class="menu-item bdaylove-menu-item-wrapper">' . $link . '</li>';
}
add_filter( 'wp_nav_menu_items', __NAMESPACE__ . '\bdaylove_inject_menu_button', 10, 2 );
