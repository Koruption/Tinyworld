import { BoxCollider } from '../instances/colliders/box-collider';
import { Transform } from '../instances/physics/transform';
import { Vec2 } from '../core/math';
import { GameObject } from '../core/game-object';
import { RectangleMesh } from '../instances/meshes/rectangle';
import { RectRenderer } from '../instances/renderers/rect-renderer';
import { RenderingSystem } from '../instances/renderers/rendering-system';
import { Character } from './character';

export class Hunter extends GameObject {
	collider!: BoxCollider;
	visualMesh!: RectangleMesh;
	preyOwner?: GameObject;
	prey?: Transform;
	transform!: Transform;
	target!: Vec2;
	protected renderer!: RectRenderer;
	private retargetCooldown = 0;
	private lostPreyCooldown = 0;

	constructor(
		name = 'Hunter',
		private speed = 4
	) {
		super(name, [
			new Transform(Vec2.random(0, 400)),
			new BoxCollider(220, 220),
			new RectangleMesh(60, 60),
			new RectRenderer({
				fillColor: 'black'
			})
		]);
	}

	onStart(): void {
		super.onStart();
		this.collider = this.getComponent(BoxCollider)!;
		this.visualMesh = this.getComponent(RectangleMesh)!;
		this.transform = this.getComponent(Transform)!;

		this.collider.onCollisionEnter((payload) => {
			const other = payload.source === this ? payload.target : payload.source;
			if (!(other instanceof Character)) return;
			const preyTransform = other.getComponent(Transform);
			if (!preyTransform) return;
			if (this.preyOwner && this.preyOwner !== other && this.retargetCooldown > 0) return;
			this.preyOwner = other;
			this.prey = preyTransform;
			this.retargetCooldown = 1.4;
			this.lostPreyCooldown = 0.9;
		});

		this.collider.onCollisionLeave((payload) => {
			const other = payload.source === this ? payload.target : payload.source;
			if (this.preyOwner?.id !== other.id) return;
			this.lostPreyCooldown = 0.9;
		});
	}

	onTick(dt: number): void {
		this.retargetCooldown = Math.max(0, this.retargetCooldown - dt);
		if (!this.prey || !this.preyOwner) {
			super.onTick(dt);
			return;
		}
		if (this.collider.stillColliding(this.preyOwner)) this.lostPreyCooldown = 0.9;
		else {
			this.lostPreyCooldown = Math.max(0, this.lostPreyCooldown - dt);
			if (this.lostPreyCooldown === 0) {
				this.prey = undefined;
				this.preyOwner = undefined;
				super.onTick(dt);
				return;
			}
		}

		const width = this.visualMesh.width * this.transform.scale.x;
		const height = this.visualMesh.height * this.transform.scale.y;
		const viewport = RenderingSystem.viewport();
		const screenBounds = {
			minX: 0,
			maxX: Math.max(0, viewport.width - width),
			minY: height,
			maxY: viewport.height
		};

		this.target = RenderingSystem.ScreenCoordinate(this.prey.world.position, screenBounds);
		const toTarget = new Vec2(
			this.target.x - this.transform.position.x,
			this.target.y - this.transform.position.y
		);
		const distance = toTarget.magnitude();
		if (distance === 0) return;
		const direction = new Vec2(toTarget.x / distance, toTarget.y / distance);
		const step = Math.min(distance, this.speed * dt * 240);
		this.transform.position = RenderingSystem.ScreenCoordinate(
			this.transform.position.add(direction.scale(step)),
			screenBounds
		);
	}
}
