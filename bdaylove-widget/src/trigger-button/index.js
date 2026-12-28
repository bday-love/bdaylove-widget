import { __ } from '@wordpress/i18n';
import { registerBlockType } from '@wordpress/blocks';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import { PanelBody, TextControl } from '@wordpress/components';
import { parseWidgetId } from '../widget-id';
import metadata from './block.json';

function Edit( { attributes, setAttributes } ) {
	const { label, widgetId } = attributes;

	return (
		<div { ...useBlockProps( { className: 'wp-block-button' } ) }>
			<InspectorControls>
				<PanelBody title={ __( 'Ustawienia', 'bdaylove-widget' ) }>
					<TextControl
						label={ __(
							'Identyfikator Widgetu',
							'bdaylove-widget'
						) }
						value={ widgetId || '' }
						onChange={ ( val ) =>
							setAttributes( { widgetId: parseWidgetId( val ) } )
						}
						help={ __(
							'Pozostaw puste, aby użyć domyślnego ID.',
							'bdaylove-widget'
						) }
					/>
				</PanelBody>
			</InspectorControls>
			<RichText
				tagName="span"
				className="wp-block-button__link wp-element-button"
				aria-label={ __( 'Tekst przycisku', 'bdaylove-widget' ) }
				placeholder={ __( 'Rezerwuj', 'bdaylove-widget' ) }
				value={ label }
				allowedFormats={ [] }
				onChange={ ( val ) => setAttributes( { label: val } ) }
			/>
		</div>
	);
}

registerBlockType( metadata.name, {
	edit: Edit,
	save: () => null,
	deprecated: [
		{
			// 1.0.0 saved a static link that nothing opened.
			apiVersion: 1,
			attributes: {},
			supports: {},
			save: () => (
				// eslint-disable-next-line jsx-a11y/anchor-is-valid
				<a href="#" className="trigger-bday-widget wp-element-button">
					Rezerwuj
				</a>
			),
		},
	],
} );
