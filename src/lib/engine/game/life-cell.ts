import { GameObject } from '../core/game-object';
import { Vec2 } from '../core/math';
import { RectangleMesh } from '../instances/meshes/rectangle';
import { Transform } from '../instances/physics/transform';
import { RectRenderer } from '../instances/renderers/rect-renderer';

export type CellGenome = {
	hue: number;
	size: number;
	resilience: number;
	mutation: number;
	vitality: number;
};

export class LifeCell extends GameObject {
	readonly row: number;
	readonly col: number;
	private readonly baseSize: number;
	private transform!: Transform;
	private renderer!: RectRenderer;
	private _alive = false;
	private _genome: CellGenome;

	constructor(row: number, col: number, position: Vec2, size: number, genome: CellGenome) {
		super(`cell-${row}-${col}`, [
			new Transform(position),
			new RectangleMesh(size, size),
			new RectRenderer()
		]);
		this.row = row;
		this.col = col;
		this.baseSize = size;
		this._genome = genome;
	}

	onStart(): void {
		this.transform = this.getComponent(Transform)!;
		this.renderer = this.getComponent(RectRenderer)!;
		this.applyVisuals();
	}

	get alive() {
		return this._alive;
	}

	get genome() {
		return this._genome;
	}

	setState(alive: boolean, genome?: CellGenome) {
		this._alive = alive;
		if (genome) this._genome = genome;
		this.applyVisuals();
	}

	private applyVisuals() {
		if (!this.transform || !this.renderer) return;
		if (!this._alive) {
			this.transform.scale = new Vec2(0.32, 0.32);
			this.renderer.style = {
				fill: true,
				fillColor: 'rgba(148, 163, 184, 0.22)',
				stroke: true,
				lineColor: 'rgba(148, 163, 184, 0.34)',
				lineWidth: 1
			};
			return;
		}

		const scale = 0.45 + this._genome.size * 0.95;
		const saturation = 55 + this._genome.vitality * 35;
		const lightness = 35 + this._genome.resilience * 30;

		this.transform.scale = new Vec2(scale, scale);
		this.renderer.style = {
			fill: true,
			fillColor: `hsl(${Math.round(this._genome.hue)} ${Math.round(saturation)}% ${Math.round(lightness)}%)`,
			stroke: true,
			lineColor: `hsl(${Math.round((this._genome.hue + 30) % 360)} 85% 88%)`,
			lineWidth: 1 + this._genome.vitality * 1.5
		};
	}
}
