import { RequireComponents } from '$lib/engine/core/decorators';
import { CircleMesh } from '../meshes/circle';
import { MeshRenderer } from './mesh-renderer';
import type { RenderFrame } from './rendering-system';

@RequireComponents([CircleMesh])
export class CircleMeshRenderer extends MeshRenderer {
	declare mesh: CircleMesh;

	onStart(): void {
		this.mesh = this.parent!.getComponent(CircleMesh)!;
	}

	render(frame: RenderFrame): void {
		frame
			.useStyle(this.style)
			.shape((ctx) => {
				ctx.arc(
					this.mesh.transform.position.x,
					this.mesh.transform.position.y,
					this.mesh.radius,
					0,
					2 * Math.PI,
					false
				);
			})
			.fill(this.style.fill ?? true, this.style.fillColor ?? 'black')
			.stroke(this.style.stroke ?? true, this.style.lineWidth ?? 2, this.style.lineColor ?? 'black')
			.commit();
	}
}
