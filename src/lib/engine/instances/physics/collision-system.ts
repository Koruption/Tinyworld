import { Events } from '$lib/engine/core/events';
import { Vec2 } from '$lib/engine/core/math';
import type { ISystem } from '$lib/engine/core/system';
import { World } from '$lib/engine/core/world';
import { BoxCollider } from '../colliders/box-collider';

export class CollisionSystem implements ISystem {
	onStart(): void {}

	onTick(dt: number): void {
		const colliders = World.instance()
			.scene.sqry.getComponents(BoxCollider)
			.filter((c) => c.active);
		for (let i = 0; i < colliders.length - 1; i += 1) {
			for (let j = i + 1; j < colliders.length; j += 1) {
				if (
					colliders[i].stillColliding(colliders[j].parent!) &&
					!colliders[i].intersects(colliders[j])
				) {
					colliders[i].clearCollision(colliders[j].parent!);
					colliders[j].clearCollision(colliders[i].parent!);
					World.instance().scene.events.dispatch(Events.collision.leave, {
						source: colliders[i].parent!,
						target: colliders[j].parent!
					});
					continue;
				}
				if (!colliders[i].intersects(colliders[j])) continue;
				World.instance().scene.events.dispatch(Events.collision.enter, {
					source: colliders[i].parent!,
					target: colliders[j].parent!
				});
				this.resolveBoundaryCollision(colliders[i], colliders[j]);
			}
		}
	}
	onStop(): void {}

	private resolveBoundaryCollision(a: BoxCollider, b: BoxCollider) {
		if (!a.isActiveCollider && !b.isActiveCollider) return;

		if (a.isActiveCollider && !b.isActiveCollider) {
			this.translate(b, b.separationVector(a));
			return;
		}

		if (!a.isActiveCollider && b.isActiveCollider) {
			this.translate(a, a.separationVector(b));
			return;
		}

		const correction = a.separationVector(b);
		this.translate(a, correction.scale(0.5));
		this.translate(b, correction.scale(-0.5));
	}

	private translate(collider: BoxCollider, amount: Vec2) {
		if (amount.compare(new Vec2(0, 0))) return;
		collider.transform.position = collider.transform.position.add(amount);
	}
}
