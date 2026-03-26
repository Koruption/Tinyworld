import { Component } from '$lib/engine/core/component';
import { Vec2 } from '$lib/engine/core/math';

export type TransformData = {
	position: Vec2;
	rotation: number;
	scale: Vec2;
};

export class Transform extends Component {
	private _local!: TransformData;
	private _parentTransform!: Transform;
	private _inherited!: boolean;

	constructor(position: Vec2 = new Vec2(0, 0), rotation = 0, scale = new Vec2(1, 1)) {
		super('Transform');
		// this.position = position;
		// this.rotation = rotation;
		// this.scale = scale;
		this._local = {
			position,
			rotation,
			scale
		};
	}

	onStart(): void {
		if (this.parent?.parent?.getComponent(Transform)) {
			this._parentTransform = this.parent.parent.getComponent(Transform)!;
			this._inherited = true;
			return;
		}
		this._parentTransform = this;
		this._inherited = false;
	}

	onTick(dt: number): void {}

	private directionFromRotation(rotation: number) {
		return {
			right: new Vec2(Math.cos(rotation), Math.sin(rotation)),
			up: new Vec2(-Math.sin(rotation), Math.cos(rotation))
		};
	}

	private reconcileTransforms() {
		if (this._inherited) {
			const parentWorld = this._parentTransform.world;
			return {
				position: parentWorld.position.add(this._local.position),
				rotation: parentWorld.rotation + this._local.rotation,
				scale: new Vec2(
					parentWorld.scale.x * this._local.scale.x,
					parentWorld.scale.y * this._local.scale.y
				)
			};
		}
		return this._local;
	}

	get local() {
		return this._local;
	}

	get position(): Vec2 {
		return this._local.position;
	}

	set position(position: Vec2) {
		this._local.position = position;
	}

	get rotation(): number {
		return this._local.rotation;
	}

	set rotation(rotation: number) {
		this._local.rotation = rotation;
	}

	get scale(): Vec2 {
		return this._local.scale;
	}

	set scale(scale: Vec2) {
		this._local.scale = scale;
	}

	get world(): TransformData {
		return this.reconcileTransforms();
	}

	get localRight(): Vec2 {
		return this.directionFromRotation(this.rotation).right;
	}

	get localUp(): Vec2 {
		return this.directionFromRotation(this.rotation).up;
	}

	get right(): Vec2 {
		return this.directionFromRotation(this.world.rotation).right;
	}

	get up(): Vec2 {
		return this.directionFromRotation(this.world.rotation).up;
	}
}
