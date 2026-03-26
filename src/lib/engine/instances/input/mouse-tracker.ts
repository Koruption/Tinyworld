import { Component } from '$lib/engine/core/component';
import { Vec2 } from '$lib/engine/core/math';
import { RenderingSystem } from '../renderers/rendering-system';

export class MouseTracker extends Component {
	position = new Vec2(0, 0);

	private handleMouseMove = (event: MouseEvent) => {
		this.position = RenderingSystem.ScreenCoordinate(new Vec2(event.clientX, event.clientY));
	};

	onStart(): void {
		const viewport = RenderingSystem.viewport();
		this.position = new Vec2(viewport.width / 2, viewport.height / 2);
		window.addEventListener('mousemove', this.handleMouseMove);
	}

	onDestroy(): void {
		window.removeEventListener('mousemove', this.handleMouseMove);
	}
}
