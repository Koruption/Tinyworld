import { Component } from '$lib/engine/core/component';
import { RequireComponents } from '$lib/engine/core/decorators';
import { Events, type SubscriptionHandle } from '$lib/engine/core/events';
import type { GameObject } from '$lib/engine/core/game-object';
import { Mesh } from '$lib/engine/core/mesh';
import { World } from '$lib/engine/core/world';
import { Transform } from '../physics/transform';

type CollisionPayload = {
	source: GameObject;
	target: GameObject;
	timestamp: Date;
};
type CollisionEventHandler = (payload: CollisionPayload) => void;
export type CollisionBehavior = 'active' | 'passive';

@RequireComponents([Transform, Mesh])
export abstract class Collider extends Component {
	private _transform!: Transform;
	private _mesh!: Mesh;
	private collisionInHandler?: CollisionEventHandler;
	private collisionOutHandler?: CollisionEventHandler;
	private subscriptionInHandle?: SubscriptionHandle<'collision.enter'>;
	private subscriptionOutHandle?: SubscriptionHandle<'collision.leave'>;
	private currentCollisions: Set<string> = new Set();
	collisionBehavior: CollisionBehavior = 'passive';

	onStart() {
		this._transform = this.parent!.getComponent(Transform)!;
		this._mesh = this.parent!.getComponent(Mesh)!;
		this.subscriptionInHandle = World.instance().scene.events.on(
			Events.collision.enter,
			this.handleInCollision
		);
		this.subscriptionOutHandle = World.instance().scene.events.on(
			Events.collision.leave,
			this.handleOutCollision
		);
	}

	onDestroy(): void {
		this.subscriptionInHandle?.unsubscribe();
		this.subscriptionOutHandle?.unsubscribe();
	}

	get transform(): Transform {
		return this._transform;
	}

	get mesh(): Readonly<Mesh> {
		return this._mesh;
	}

	private shouldIgnore(payload: CollisionPayload): boolean {
		const parent = this.parent;
		return (
			(payload.source !== parent && payload.target !== parent) ||
			this.currentCollisions.has(this.buildCollisionKey(payload.source, payload.target))
		);
	}

	private buildCollisionKey(a: GameObject, b: GameObject) {
		return [a.id, b.id].sort().join('::');
	}
	private handleInCollision = (payload: CollisionPayload) => {
		if (this.shouldIgnore(payload)) return;
		this.currentCollisions.add(this.buildCollisionKey(payload.source, payload.target));
		this.collisionInHandler?.(payload);
	};

	private handleOutCollision = (payload: CollisionPayload) => {
		const parent = this.parent;
		if (payload.source !== parent && payload.target !== parent) return;

		this.currentCollisions.delete(this.buildCollisionKey(payload.source, payload.target));
		this.collisionOutHandler?.(payload);
	};

	onCollisionEnter(handler: CollisionEventHandler) {
		this.collisionInHandler = handler;
	}

	onCollisionLeave(handler: CollisionEventHandler) {
		this.collisionOutHandler = handler;
	}

	stillColliding(target: GameObject) {
		return this.currentCollisions.has(this.buildCollisionKey(this.parent!, target));
	}

	clearCollision(target: GameObject) {
		this.currentCollisions.delete(this.buildCollisionKey(this.parent!, target));
	}

	get isActiveCollider() {
		return this.collisionBehavior === 'active';
	}

	abstract intersects(collider: Collider): boolean;
}
