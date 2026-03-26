import { Component } from '../../core/component';
import { RequireComponents } from '../../core/decorators';
import { Mesh } from '../../core/mesh';
import type { RenderFrame } from './rendering-system';

export type MeshRendererStyle = {
	lineWidth?: number;
	lineColor?: string;
	stroke?: boolean;
	fill?: boolean;
	fillColor?: string;
};

@RequireComponents([Mesh])
export abstract class MeshRenderer extends Component {
	protected mesh!: Mesh;
	style: MeshRendererStyle = {
		lineWidth: 2,
		lineColor: 'black',
		stroke: true,
		fill: true,
		fillColor: 'black'
	};

	constructor(style?: MeshRendererStyle) {
		super('MeshRenderer');
		if (style) this.style = style;
	}

	onStart(): void {
		this.mesh = this.parent!.getComponent(Mesh)!;
	}

	render(frame: RenderFrame) {}
}
