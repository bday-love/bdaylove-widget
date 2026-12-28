import { __ } from '@wordpress/i18n';
import { useBlockProps, InspectorControls } from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	Placeholder,
} from '@wordpress/components';
import { parseWidgetId } from './widget-id';

const TYPES = [
	{
		label: __( 'Rezerwacja urodzin', 'bdaylove-widget' ),
		value: 'booking',
	},
	{ label: __( 'Wydarzenia', 'bdaylove-widget' ), value: 'events' },
	{ label: __( 'Bilety', 'bdaylove-widget' ), value: 'ticket' },
	{ label: __( 'Karnety', 'bdaylove-widget' ), value: 'passes' },
	{ label: __( 'Wynajem sali', 'bdaylove-widget' ), value: 'room-rental' },
	{ label: __( 'Dokument uczestnika', 'bdaylove-widget' ), value: 'waiver' },
];

const MODES = [
	{ label: __( 'Widget w treści', 'bdaylove-widget' ), value: 'inline' },
	{ label: __( 'Przycisk (Modal)', 'bdaylove-widget' ), value: 'modal' },
];

const labelOf = ( options, value ) =>
	( options.find( ( option ) => option.value === value ) || options[ 0 ] )
		.label;

export default function Edit( { attributes, setAttributes } ) {
	const { widgetId, widgetMode, widgetType } = attributes;
	// Waivers have their own IDs, so the default one does not fit.
	const isWaiver = widgetType === 'waiver';
	const emptyId = isWaiver
		? __( '(Wymagane – uzupełnij w pasku bocznym)', 'bdaylove-widget' )
		: __( '(Domyślne)', 'bdaylove-widget' );

	return (
		<div { ...useBlockProps() }>
			<InspectorControls>
				<PanelBody title={ __( 'Ustawienia', 'bdaylove-widget' ) }>
					<SelectControl
						label={ __( 'Typ widgetu', 'bdaylove-widget' ) }
						value={ widgetType }
						options={ TYPES }
						onChange={ ( val ) =>
							setAttributes( { widgetType: val } )
						}
					/>
					<SelectControl
						label={ __( 'Tryb wyświetlania', 'bdaylove-widget' ) }
						value={ widgetMode }
						options={ MODES }
						onChange={ ( val ) =>
							setAttributes( { widgetMode: val } )
						}
					/>
					<TextControl
						label={ __(
							'Identyfikator Widgetu',
							'bdaylove-widget'
						) }
						value={ widgetId || '' }
						onChange={ ( val ) =>
							setAttributes( { widgetId: parseWidgetId( val ) } )
						}
						help={
							isWaiver
								? __(
										'Wklej kod widgetu dokumentu z panelu bday.love.',
										'bdaylove-widget'
								  )
								: __(
										'Pozostaw puste, aby użyć domyślnego ID. Możesz wkleić cały kod widgetu.',
										'bdaylove-widget'
								  )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<Placeholder
				icon="calendar"
				label={ __( 'Widget Bday Love', 'bdaylove-widget' ) }
				instructions={ __(
					'Skonfiguruj widget w pasku bocznym. Pojawi się na opublikowanej stronie.',
					'bdaylove-widget'
				) }
			>
				<div>
					<strong>{ __( 'Typ:', 'bdaylove-widget' ) }</strong>{ ' ' }
					{ labelOf( TYPES, widgetType ) }
					<br />
					<strong>{ __( 'Tryb:', 'bdaylove-widget' ) }</strong>{ ' ' }
					{ labelOf( MODES, widgetMode ) }
					<br />
					<strong>
						{ __( 'Wybrane ID:', 'bdaylove-widget' ) }
					</strong>{ ' ' }
					{ widgetId || emptyId }
				</div>
			</Placeholder>
		</div>
	);
}
