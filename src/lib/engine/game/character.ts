import { GameObject } from '../core/game-object';
import { TMath, Vec2 } from '../core/math';
import { BoxCollider } from '../instances/colliders/box-collider';
import { RectangleMesh } from '../instances/meshes/rectangle';
import { Transform } from '../instances/physics/transform';
import type { MeshRendererStyle } from '../instances/renderers/mesh-renderer';
import { RectRenderer } from '../instances/renderers/rect-renderer';
import { RenderingSystem } from '../instances/renderers/rendering-system';

const moverPalette: MeshRendererStyle[] = [
	{ fill: true, fillColor: '#ef4444', stroke: true, lineColor: '#7f1d1d', lineWidth: 2 },
	{ fill: true, fillColor: '#f97316', stroke: true, lineColor: '#7c2d12', lineWidth: 2 },
	{ fill: true, fillColor: '#eab308', stroke: true, lineColor: '#713f12', lineWidth: 2 },
	{ fill: true, fillColor: '#22c55e', stroke: true, lineColor: '#14532d', lineWidth: 2 },
	{ fill: true, fillColor: '#06b6d4', stroke: true, lineColor: '#164e63', lineWidth: 2 },
	{ fill: true, fillColor: '#3b82f6', stroke: true, lineColor: '#1e3a8a', lineWidth: 2 },
	{ fill: true, fillColor: '#a855f7', stroke: true, lineColor: '#581c87', lineWidth: 2 },
	{ fill: true, fillColor: '#ec4899', stroke: true, lineColor: '#831843', lineWidth: 2 }
];

export class Character extends GameObject {
	transform!: Transform;
	target!: Vec2;
	protected renderer!: RectRenderer;
	private colorSwapCooldown = 0;

	constructor(
		name: string,
		public movementSpeed: number = 2
	) {
		super(name, [
			new Transform(Vec2.random(0, 400)),
			new BoxCollider(20, 20),
			new RectangleMesh(20, 20),
			new RectRenderer()
		]);
	}

	onStart(): void {
		this.transform = this.getComponent(Transform)!;
		this.renderer = this.getComponent(RectRenderer)!;
		this.target = RenderingSystem.ScreenCoordinate(Vec2.random(-1000, 1000));
		this.applyRandomColor();
	}

	onTick(dt: number): void {
		this.updateVisuals(dt);
		this.moveRandom(dt);
	}

	protected updateVisuals(dt: number) {
		this.colorSwapCooldown -= dt;
		if (this.colorSwapCooldown > 0) return;
		this.applyRandomColor();
		this.colorSwapCooldown = 0.2 + Math.random() * 1.2;
	}

	private moveRandom(dt: number) {
		if (this.transform.position.dist(this.target) < 200) {
			this.target = RenderingSystem.ScreenCoordinate(Vec2.random(-1000, 1000));
			return;
		}
		this.transform.position = TMath.vlerp(
			this.transform.position,
			this.target,
			dt * this.movementSpeed
		);
		// this.transform.scale = TMath.vlerp(this.transform.scale, Vec2.random(-5, 30), dt * 0.7);
	}

	private applyRandomColor() {
		const style = moverPalette[Math.floor(Math.random() * moverPalette.length)];
		this.renderer.style = { ...style };
	}
}
