import type { IActor } from './actor';
import type { GameObject } from './game-object';
import { createRandomId } from './utils';

export type ComponentCtor<T extends Component = Component> = abstract new (...args: any[]) => T;

export class Component<T = any> implements IActor {
	readonly id: string;
	readonly name: string;
	private _parent?: GameObject;
	private _active: boolean = true;
	private _hasStarted = false;
	private _isDestroyed = false;

	constructor(name?: string, data?: T) {
		this.id = createRandomId(14);
		this.name = name ?? this.id;
		Object.assign(this, { ...data });
	}

	onMessageRecieved<T = any>(data: T): Promise<void> | void {
		return;
	}

	start() {
		if (this._hasStarted || this._isDestroyed) return;
		this._hasStarted = true;
		this.onStart();
	}

	destroy() {
		if (this._isDestroyed) return;
		this._isDestroyed = true;
		if (this._hasStarted) this.onDestroy();
		this.detachParent();
	}

	get parent() {
		return this._parent;
	}

	setParent(parent: GameObject) {
		if (this._parent === parent) return;
		this.detachParent();
		this._parent = parent;
		this.activate();
	}

	/**
	 * Detaches this component from its parent,
	 * and deactives it so it wont tick.
	 * @returns
	 */
	detachParent() {
		const parent = this._parent;
		this._parent = undefined;
		this.deactivate();
		return parent;
	}

	activate() {
		this._active = true;
	}

	deactivate() {
		this._active = false;
	}

	get active(): boolean {
		return this._active;
	}

	get hasStarted(): boolean {
		return this._hasStarted;
	}

	get destroyed(): boolean {
		return this._isDestroyed;
	}

	onTick(dt: number): void {}

	onStart(): void {}

	onDestroy(): void {}

	type() {
		return this.constructor.name;
	}

	props(): Component<T> & T {
		return this as unknown as Component<T> & T;
	}
}
