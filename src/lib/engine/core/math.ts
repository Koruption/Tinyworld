export class Vec2 {
	constructor(
		readonly x: number,
		readonly y: number
	) {}

	add(vec: Vec2) {
		return new Vec2(this.x + vec.x, this.y + vec.y);
	}

	scale(amount: number) {
		return new Vec2(this.x * amount, this.y * amount);
	}

	translate(vec: Vec2) {
		return new Vec2(this.x + vec.x, this.y + vec.y);
	}

	mult(vec: Vec2) {
		return new Vec2(this.x * vec.x, this.y * vec.y);
	}

	dot(vec: Vec2) {
		return this.x * vec.x + this.y * vec.y;
	}

	dist(vec: Vec2) {
		return Math.sqrt(Math.abs(this.x - vec.x) ** 2 + Math.abs(this.y - vec.y) ** 2);
	}

	magnitude() {
		return Math.sqrt(this.x ** 2 + this.y ** 2);
	}

	cross(vec: Vec2) {
		return this.x * vec.y - this.y * this.x;
	}

	sgnAngle(vec: Vec2) {
		const cross = this.cross(vec);
		const dot = this.dot(vec);
		const angle = Math.atan2(Math.abs(cross), dot);
		return Math.sign(cross) * angle;
	}

	compare(vec: Vec2) {
		return this.x === vec.x && this.y === vec.y;
	}

	static random(min: number = 0, max: number = 200) {
		const x = min + Math.random() * (max - min);
		const y = min + Math.random() * (max - min);
		return new Vec2(x, y);
	}
}

export class TTween {
	start: number;
	target: number;
	duration: number;
	elapsed: number = 0;
	easing: (t: number) => number;

	constructor(start: number, target: number, duration: number, easing: (t: number) => number) {
		this.start = start;
		this.target = target;
		this.duration = duration;
		this.easing = easing;
	}

	update(dt: number): number {
		this.elapsed += dt;
		const t = Math.max(0, Math.min(1, this.elapsed / this.duration));
		const eased = this.easing(t);
		return this.start + eased * (this.target - this.start);
	}
}

export class TVecTween {
	start: Vec2;
	target: Vec2;
	duration: number;
	elapsed: number = 0;
	easing: (t: number) => number;

	constructor(start: Vec2, target: Vec2, duration: number, easing: (t: number) => number) {
		this.start = start;
		this.target = target;
		this.duration = duration;
		this.easing = easing;
	}

	update(dt: number): Vec2 {
		this.elapsed += dt;
		const t = Math.max(0, Math.min(1, this.elapsed / this.duration));
		const eased = this.easing(t);
		return TMath.vlerp(this.start, this.target, eased);
	}
}

export class TMath {
	static lerp(a: number, b: number, t: number) {
		return a * (1 - t) + b * t;
	}

	static vlerp(v1: Vec2, v2: Vec2, t: number) {
		const x = TMath.lerp(v1.x, v2.x, t);
		const y = TMath.lerp(v1.y, v2.y, t);
		return new Vec2(x, y);
	}

	static Tween(start: number, target: number, duration: number, easingFn: (t: number) => number) {
		return new TTween(start, target, duration, easingFn);
	}

	static VecTween(start: Vec2, target: Vec2, duration: number, easingFn: (t: number) => number) {
		return new TVecTween(start, target, duration, easingFn);
	}

	static clamp(value: number, min: number, max: number): number {
		return Math.min(Math.max(value, min), max);
	}
}

export class Tweening {
	static easeLinear(t: number): number {
		return t;
	}
	static easeInQuad(t: number): number {
		return t * t;
	}
	static easeOutQuad(t: number): number {
		return 1 - (1 - t) * (1 - t);
	}
	static easeInOutQuad(t: number): number {
		return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
	}
	static easeInCubic(t: number): number {
		return t * t * t;
	}

	static easeOutCubic(t: number): number {
		return 1 - (1 - t) ** 3;
	}

	static easeInOutCubic(t: number): number {
		return t < 0.5 ? 4 * t * t * t : 1 - 2 * (1 - t) ** 3;
	}
	static smoothStep(t: number): number {
		t = Math.max(Math.min(t, 1), 0);
		return 3 * t * t - 2 * t * t * t;
	}
	static smootherStep(t: number): number {
		t = Math.max(Math.min(t, 1), 0);
		return 6 * t ** 5 - 15 * t ** 4 + 10 * t ** 3;
	}
	static easeInExpo(t: number): number {
		return t === 0 ? 0 : 2 ** (10 * (t - 1));
	}
	static easeOutExpo(t: number): number {
		return t === 1 ? 1 : 1 - 2 ** (-10 * t);
	}
	static easeInOutExpo(t: number): number {
		if (t === 0 || t === 1) return t;
		if (t < 0.5) return 0.5 * 2 ** (20 * t - 10);
		return 1 - 0.5 * 2 ** (-20 * t + 10);
	}
	static easeInSine(t: number): number {
		return 1 - Math.cos((t * Math.PI) / 2);
	}

	static easeOutSine(t: number): number {
		return Math.sin((t * Math.PI) / 2);
	}

	static easeInOutSine(t: number): number {
		return (1 - Math.cos(Math.PI * t)) / 2;
	}
	static easeOutElastic(t: number, magnitude: number = 0.7): number {
		if (t === 0) return 0;
		if (t === 1) return 1;

		const pi = Math.PI;
		const invPi = 1 / pi;

		return (
			2 ** (-10 * t) * Math.sin(((t - magnitude * invPi * Math.asin(1)) * (2 * pi)) / magnitude) + 1
		);
	}
}
