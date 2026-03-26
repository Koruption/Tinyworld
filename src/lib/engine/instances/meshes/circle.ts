import type { Vec2 } from '$lib/engine/core/math';
import { Mesh } from '$lib/engine/core/mesh';
import { Transform } from '../physics/transform';

export class CircleMesh extends Mesh {
	radius: number;
	transform!: Transform;

	constructor(radius: number) {
		super('CircleMesh', []);
		this.radius = radius;
	}

	onStart(): void {
		this.transform = this.parent!.getComponent(Transform)!;
		this._points = [this.transform.position];
	}

	/**
	 * Returns the circle's center position as Vec2
	 * @returns
	 */
	points(): Vec2[] {
		return this._points;
	}
}
