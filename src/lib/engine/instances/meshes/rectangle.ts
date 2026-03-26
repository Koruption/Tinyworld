import { Vec2 } from '$lib/engine/core/math';
import { Mesh } from '$lib/engine/core/mesh';
import { Transform } from '$lib/engine/instances/physics/transform';

export class RectangleMesh extends Mesh {
	width: number;
	height: number;
	private transform!: Transform;
	private prevPosition!: Vec2;
	private prevScale!: Vec2;

	constructor(width: number, height: number) {
		super('RectangeMesh', []);
		this.width = width;
		this.height = height;
	}

	private calcPointsFromTopLeft() {
		this.prevPosition = this.transform.position;
		this.prevScale = this.transform.scale;
		const tl = new Vec2(this.transform.position.x, this.transform.position.y);
		const scaledWidth = this.width * this.transform.scale.x;
		const scaledHeight = this.height * this.transform.scale.y;

		return [
			tl,
			new Vec2(tl.x + scaledWidth, tl.y),
			new Vec2(tl.x + scaledWidth, tl.y - scaledHeight),
			new Vec2(tl.x, tl.y - scaledHeight)
		];
	}

	onTick(dt: number): void {
		if (
			this.prevPosition.compare(this.transform.position) &&
			this.prevScale.compare(this.transform.scale)
		)
			return;
		this._points = this.calcPointsFromTopLeft();
	}

	onStart(): void {
		this.transform = this.parent!.getComponent(Transform)!;
		this._points = this.calcPointsFromTopLeft();
	}

	points() {
		return this._points;
	}
}
