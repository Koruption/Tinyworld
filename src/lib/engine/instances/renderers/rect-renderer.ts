import { RequireComponents } from '$lib/engine/core/decorators';
import { RectangleMesh } from '../meshes/rectangle';
import { MeshRenderer } from './mesh-renderer';
import type { RenderFrame } from './rendering-system';

@RequireComponents([RectangleMesh])
export class RectRenderer extends MeshRenderer {
	render(frame: RenderFrame) {
		const points = this.mesh.points();
		if (!points.length) return;
		const [tl, tr, , bl] = points;
		const width = tr.x - tl.x;
		const height = tl.y - bl.y;
		frame
			.useStyle(this.style)
			.shape((ctx) => {
				ctx.rect(tl.x, tl.y, width, -height);
			})
			.fill(this.style.fill ?? true, this.style.fillColor ?? 'black')
			.stroke(this.style.stroke ?? true, this.style.lineWidth ?? 2, this.style.lineColor ?? 'black')
			.commit();
	}
}
