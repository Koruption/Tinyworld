import { Vec2 } from '$lib/engine/core/math';
import { Collider } from './collider';

export class BoxCollider extends Collider {
	width: number;
	height: number;

	constructor(width: number, height: number) {
		super('BoxCollider');
		this.width = width;
		this.height = height;
	}

	private minX() {
		return this.transform.world.position.x;
	}
	private maxX() {
		return this.transform.world.position.x + this.width * this.transform.world.scale.x;
	}
	private minY() {
		return this.transform.world.position.y - this.height * this.transform.world.scale.y;
	}
	private maxY() {
		return this.transform.world.position.y;
	}

	private centerX() {
		return (this.minX() + this.maxX()) / 2;
	}

	private centerY() {
		return (this.minY() + this.maxY()) / 2;
	}

	intersects(collider: Collider): boolean {
		if (!(collider instanceof BoxCollider)) return false;
		if (collider.id === this.id) return false;
		return !(
			this.maxX() < collider.minX() ||
			this.minX() > collider.maxX() ||
			this.maxY() < collider.minY() ||
			this.minY() > collider.maxY()
		);
	}

	separationVector(collider: Collider): Vec2 {
		if (!(collider instanceof BoxCollider)) return new Vec2(0, 0);
		if (!this.intersects(collider)) return new Vec2(0, 0);

		const overlapX = Math.min(this.maxX() - collider.minX(), collider.maxX() - this.minX());
		const overlapY = Math.min(this.maxY() - collider.minY(), collider.maxY() - this.minY());

		if (overlapX < overlapY) {
			if (this.centerX() < collider.centerX()) return collider.transform.right.scale(-overlapX);
			return collider.transform.right.scale(overlapX);
		}

		if (this.centerY() > collider.centerY()) return collider.transform.up.scale(overlapY);
		return collider.transform.up.scale(-overlapY);
	}
}
