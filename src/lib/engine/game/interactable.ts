import { GameObject } from '../core/game-object';
import { Vec2 } from '../core/math';
import { BoxCollider } from '../instances/colliders/box-collider';
import { RectangleMesh } from '../instances/meshes/rectangle';
import { Transform } from '../instances/physics/transform';
import { RectRenderer } from '../instances/renderers/rect-renderer';

export class Interactable extends GameObject {
	private collider!: BoxCollider;

	constructor(position: Vec2, width = 60, height = 60) {
		super('Interactable', [
			new Transform(position),
			new BoxCollider(width, height),
			new RectangleMesh(width, height),
			new RectRenderer({
				fill: true,
				fillColor: '#0f766e',
				stroke: true,
				lineColor: '#99f6e4',
				lineWidth: 3
			})
		]);
		this.getComponent(BoxCollider)!.collisionBehavior = 'active';
	}

	onStart(): void {
		this.collider = this.getComponent(BoxCollider)!;
		this.collider.onCollisionEnter((payload) => {
			console.log(
				`${payload.source.name} collided with ${payload.target.name} at ${payload.timestamp}`
			);
		});
		this.collider.onCollisionLeave((payload) => {
			console.log(`Left collision`);
		});
	}
}
