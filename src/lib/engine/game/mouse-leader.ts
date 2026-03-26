import { GameObject } from '../core/game-object';
import { Vec2 } from '../core/math';
import { BoxCollider } from '../instances/colliders/box-collider';
import { Transform } from '../instances/physics/transform';
import { RectRenderer } from '../instances/renderers/rect-renderer';
import { RectangleMesh } from '../instances/meshes/rectangle';
import { MouseTracker } from '../instances/input/mouse-tracker';
import { RenderingSystem } from '../instances/renderers/rendering-system';

export class MouseLeader extends GameObject {
	private transform!: Transform;
	private tracker!: MouseTracker;
	private mesh!: RectangleMesh;

	constructor(
		name = 'mouse-leader',
		private movementSpeed = 720
	) {
		super(name, [
			new Transform(),
			new BoxCollider(28, 28),
			new RectangleMesh(28, 28),
			new RectRenderer({
				fill: true,
				fillColor: '#111827',
				stroke: true,
				lineColor: '#fde68a',
				lineWidth: 3
			}),
			new MouseTracker()
		]);
	}

	onStart(): void {
		this.transform = this.getComponent(Transform)!;
		this.tracker = this.getComponent(MouseTracker)!;
		this.mesh = this.getComponent(RectangleMesh)!;
	}

	onTick(dt: number): void {
		const viewport = RenderingSystem.viewport();
		const width = this.mesh.width * this.transform.scale.x;
		const height = this.mesh.height * this.transform.scale.y;
		const target = RenderingSystem.ScreenCoordinate(this.tracker.position, {
			minX: 0,
			maxX: Math.max(0, viewport.width - width),
			minY: height,
			maxY: viewport.height
		});
		const toTarget = new Vec2(
			target.x - this.transform.position.x,
			target.y - this.transform.position.y
		);
		const distance = toTarget.magnitude();
		if (distance === 0) return;
		const direction = new Vec2(toTarget.x / distance, toTarget.y / distance);
		const step = Math.min(distance, this.movementSpeed * dt);
		this.transform.position = this.transform.position.add(direction.scale(step));
	}
}
