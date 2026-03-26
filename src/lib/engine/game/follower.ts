import { TMath, TVecTween, Tweening } from '../core/math';
import { Transform } from '../instances/physics/transform';
import { RenderingSystem } from '../instances/renderers/rendering-system';
import { Character } from './character';

export class Follower extends Character {
	parentTransform!: Transform;
	tween?: TVecTween;

	onTick(dt: number): void {
		this.updateVisuals(dt);
		this.follow(dt);
	}

	onStart(): void {
		super.onStart();
		this.parentTransform = this.parent!.getComponent(Transform)!;
		this.tween = this.createTween();
	}

	private createTween() {
		return TMath.VecTween(
			this.transform.position,
			this.target,
			1 / this.movementSpeed,
			Tweening.easeOutCubic
		);
	}

	private follow(dt: number) {
		if (this.transform.position.dist(this.target) < 200) {
			this.target = RenderingSystem.ScreenCoordinate(this.parentTransform.world.position);
			this.tween = this.createTween();
		}
		if (!this.tween) this.tween = this.createTween();
		this.transform.position = this.tween.update(dt);
		// this.transform.scale = TMath.vlerp(this.transform.scale, Vec2.random(-5, 30), dt * 0.7);
	}
}
