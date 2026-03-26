import type { IActor, IActorMessageProtocol } from './actor';
import type { Component, ComponentCtor } from './component';
import { getRequiredComponents } from './decorators';
import { Events, EventSystem } from './events';
import { createRandomId } from './utils';

export type GameObjectCtor<T extends GameObject> = abstract new (...args: any[]) => T;

export class GameObject implements IActor {
	readonly components: Component[] = [];
	readonly children: GameObject[] = [];
	private componentIdMap: Map<string, number> = new Map<string, number>();
	private componentNamesMap: Map<string, number> = new Map<string, number>();
	private gameObjectIdsMap: Map<string, number> = new Map<string, number>();
	private gameObjectNamesMap: Map<string, number> = new Map<string, number>();
	private _parent?: GameObject;
	private _active: boolean = true;
	private _hasStarted = false;
	private _isDestroyed = false;
	readonly id: string;
	readonly name: string;

	constructor(name?: string, components: Component[] = [], gameObjects: GameObject[] = []) {
		this.id = createRandomId(14);
		this.name = name ?? this.id;
		this.attachComponents(components);
		this.attachGameObjects(gameObjects);
	}

	onTick(dt: number): void {
		return;
	}

	onStart(): void {}

	onDestroy(): void {
		return;
	}

	start() {
		if (this._hasStarted || this._isDestroyed) return;
		this._hasStarted = true;
		this.onStart();
	}

	private shiftMapIndices(map: Map<string, number>, fromIndex: number, delta: -1 | 1) {
		for (const [key, index] of map.entries()) {
			const shouldShift = delta > 0 ? index >= fromIndex : index > fromIndex;
			if (shouldShift) map.set(key, index + delta);
		}
	}

	private incrementComponentMapIndices(fromIndex: number) {
		this.shiftMapIndices(this.componentIdMap, fromIndex, 1);
		this.shiftMapIndices(this.componentNamesMap, fromIndex, 1);
	}

	private decrementComponentMapIndices(fromIndex: number) {
		this.shiftMapIndices(this.componentIdMap, fromIndex, -1);
		this.shiftMapIndices(this.componentNamesMap, fromIndex, -1);
	}

	private incrementGameObjectMapIndices(fromIndex: number) {
		this.shiftMapIndices(this.gameObjectIdsMap, fromIndex, 1);
		this.shiftMapIndices(this.gameObjectNamesMap, fromIndex, 1);
	}

	private decrementGameObjectMapIndices(fromIndex: number) {
		this.shiftMapIndices(this.gameObjectIdsMap, fromIndex, -1);
		this.shiftMapIndices(this.gameObjectNamesMap, fromIndex, -1);
	}

	private hasComponentTypeAttached<T extends Component>(cctor: ComponentCtor<T>, throws = false) {
		const hasAttached = this.components.find((c) => c instanceof cctor);
		if (hasAttached && throws) throw new Error(``);
		return hasAttached;
	}

	private hasComponentAttached<T extends Component>(component: T, throws = false) {
		const hasAttached =
			this.componentIdMap.has(component.id) || this.componentNamesMap.has(component.name);
		if (hasAttached && throws) throw new Error(``);
		return hasAttached;
	}

	private hasGameObjectAttached(gameObject: GameObject, throws = false) {
		const hasAttached =
			this.gameObjectIdsMap.has(gameObject.id) || this.gameObjectNamesMap.has(gameObject.name);
		if (hasAttached && throws)
			throw new Error(
				`The gameobject ${gameObject.name} has already been attached to gameobject ${this.name}.`
			);
		return hasAttached;
	}

	attachGameObject(gameObject: GameObject) {
		if (gameObject.parent && gameObject.parent !== this) {
			gameObject.parent.detachGameObjectById(gameObject.id);
		}
		if (this.hasGameObjectAttached(gameObject, true)) return;
		this.incrementGameObjectMapIndices(this.children.length);
		gameObject.setParent(this);
		this.children.push(gameObject);
		this.gameObjectIdsMap.set(gameObject.id, this.children.length - 1);
		this.gameObjectNamesMap.set(gameObject.name, this.children.length - 1);
		EventSystem.instance().dispatch(Events.objects.attached, {
			object: gameObject,
			parent: this
		});
		return this;
	}

	attachGameObjects(gameObjects: GameObject[]) {
		for (const go of gameObjects) {
			// added this
			this.attachGameObject(go);
		}
		return this;
	}

	attachComponent(component: Component) {
		if (component.parent && component.parent !== this) {
			component.parent.detachComponentById(component.id);
		}
		this.hasComponentAttached(component, true);
		this.incrementComponentMapIndices(this.components.length);
		component.setParent(this);
		this.components.push(component);
		this.componentIdMap.set(component.id, this.components.length - 1);
		this.componentNamesMap.set(component.name, this.components.length - 1);
		try {
			this.validateComponentRequirements();
		} catch (error) {
			this.removeComponentAtIndex(this.components.length - 1, true);
			throw error;
		}
		return this;
	}

	attachComponents(components: Component[]) {
		const attachedComponents: Component[] = [];
		try {
			for (const component of components) {
				if (component.parent && component.parent !== this) {
					component.parent.detachComponentById(component.id);
				}
				this.hasComponentAttached(component, true);
				this.incrementComponentMapIndices(this.components.length);
				component.setParent(this);
				this.components.push(component);
				this.componentIdMap.set(component.id, this.components.length - 1);
				this.componentNamesMap.set(component.name, this.components.length - 1);
				attachedComponents.push(component);
			}
			this.validateComponentRequirements();
		} catch (error) {
			for (const component of [...attachedComponents].reverse()) {
				const indx = this.componentIdMap.get(component.id);
				if (indx !== undefined) this.removeComponentAtIndex(indx, true);
			}
			throw error;
		}
		return this;
	}

	detachGameObject<T extends GameObject>(gameobject: GameObjectCtor<T>) {
		const indx = this.children.findIndex((c) => c instanceof gameobject);
		if (indx === -1)
			throw new Error(
				`The gameobject ${gameobject.name} is not a child of gameobject: ${this.name}`
			);
		const go = this.children.splice(indx, 1).pop()!;
		const previousParent = this;
		go.detachParent();
		this.gameObjectIdsMap.delete(go.id);
		this.gameObjectNamesMap.delete(go.name);
		this.decrementGameObjectMapIndices(indx);
		EventSystem.instance().dispatch(Events.objects.detached, {
			object: go,
			previousParent
		});
		return go;
	}

	detachGameObjectById<T extends GameObject>(id: string) {
		if (!this.gameObjectIdsMap.has(id))
			throw new Error(`The gameobject with id: ${id} is not attached to gameobject ${this.name}.`);
		const indx = this.gameObjectIdsMap.get(id)!;
		const go = this.children.splice(indx, 1).pop()!;
		const previousParent = this;
		go.detachParent();
		this.gameObjectIdsMap.delete(go.id);
		this.gameObjectNamesMap.delete(go.name);
		this.decrementGameObjectMapIndices(indx);
		EventSystem.instance().dispatch(Events.objects.detached, {
			object: go,
			previousParent
		});
		return go as T;
	}

	detachGameObjectByName<T extends GameObject>(name: string) {
		if (!this.gameObjectNamesMap.has(name))
			throw new Error(
				`The gameobject with name: ${name} is not attached to gameobject ${this.name}.`
			);
		const indx = this.gameObjectNamesMap.get(name)!;
		const go = this.children.splice(indx, 1).pop()!;
		const previousParent = this;
		go.detachParent();
		this.gameObjectIdsMap.delete(go.id);
		this.gameObjectNamesMap.delete(go.name);
		this.decrementGameObjectMapIndices(indx);
		EventSystem.instance().dispatch(Events.objects.detached, {
			object: go,
			previousParent
		});
		return go;
	}

	detachComponent<T extends Component>(component: ComponentCtor<T>) {
		const indx = this.components.findIndex((c) => c instanceof component);
		if (indx === -1)
			throw new Error(`Component ${component.name} was not found on gameobject ${this.name}`);
		return this.removeComponentAtIndex(indx) as T;
	}

	detachComponentById<T extends Component>(id: string) {
		if (!this.componentIdMap.has(id))
			throw new Error(`Component with id ${id} is not attached to gameobject ${this.name}.`);
		const indx = this.componentIdMap.get(id)!;
		return this.removeComponentAtIndex(indx) as T;
	}

	detachComponentByName<T extends Component>(name: string) {
		const indx = this.components.findIndex((c) => c.name === name);
		if (indx == -1)
			throw new Error(`The component ${name} is not attached to gameobject: ${this.name}`);
		return this.removeComponentAtIndex(indx) as T;
	}

	find<T extends Component>(ctor: ComponentCtor<T>): T | undefined {
		for (const component of this.components) {
			if (component instanceof ctor) return component;
		}
	}

	findAll<T extends Component>(ctor: ComponentCtor<T>): T[] {
		const components: T[] = [];
		for (const component of this.components) {
			if (component instanceof ctor) components.push(component);
		}
		return components;
	}

	hasComponent<T extends Component>(ctor: ComponentCtor<T>) {
		for (const component of this.components) {
			if (component instanceof ctor) return true;
		}
		return false;
	}

	hasGameObject<T extends GameObject>(ctor: GameObjectCtor<T>) {
		for (const go of this.children) {
			if (go instanceof ctor) return true;
		}
		return false;
	}

	getComponentById<T extends Component>(id: string) {
		if (!this.componentIdMap.has(id)) return;
		return this.components[this.componentIdMap.get(id)!] as T;
	}

	getComponentByName<T extends Component>(name: string) {
		if (!this.componentNamesMap.has(name)) return;
		return this.components[this.componentNamesMap.get(name)!] as T;
	}

	getComponent<T extends Component>(ctor: ComponentCtor<T>) {
		for (const c of this.components) {
			if (c instanceof ctor) return c as T;
		}
	}

	getGameObjectById<T extends GameObject>(id: string) {
		if (!this.gameObjectIdsMap.has(id)) return;
		return this.children[this.gameObjectIdsMap.get(id)!] as T;
	}

	getGameObjectsByName<T extends GameObject>(name: string) {
		if (!this.gameObjectNamesMap.has(name)) return;
		return this.children[this.gameObjectNamesMap.get(name)!] as T;
	}

	query<T extends Component>(q: (c: T) => boolean) {
		return this.components.filter((c): c is T => q(c as T));
	}

	type() {
		return this.constructor.name;
	}

	activate() {
		this._active = true;
		for (const component of this.components) component.activate();
	}

	deactivate() {
		this._active = false;
		for (const component of this.components) component.deactivate();
	}

	get active() {
		return this._active;
	}

	get hasStarted() {
		return this._hasStarted;
	}

	get destroyed() {
		return this._isDestroyed;
	}

	/**
	 * Set's this gameobject's parent to the argument. If this
	 * gameobject already has a parent, this detached them automatically and
	 * re-assigns.
	 * @param gameObject the candidate parent gameobject
	 */
	setParent(gameObject: GameObject) {
		if (this._parent === gameObject) return;
		this.detachParent();
		this._parent = gameObject;
		this.activate();
	}

	/**
	 * Detaches this gameobject from parent and deactivates this so
	 * tick's wont accumulate.
	 * @returns
	 */
	detachParent() {
		const parent = this._parent;
		this._parent = undefined;
		this.deactivate();
		return parent;
	}

	get parent() {
		return this._parent;
	}

	validateComponentRequirements(component?: Component, excluding?: Component) {
		const components = component ? [component] : this.components;

		for (const current of components) {
			for (const required of getRequiredComponents(current)) {
				const hasRequired = this.components.some(
					(attached) => attached !== excluding && attached instanceof required
				);
				if (!hasRequired) {
					throw new Error(
						`Component ${current.type()} requires component ${required.name} on gameobject ${this.name}.`
					);
				}
			}
		}
	}

	destroy(): void {
		if (this._isDestroyed) return;
		this._isDestroyed = true;
		if (this._hasStarted) this.onDestroy();
		const childGameObjects = [...this.children];
		for (const go of childGameObjects) this.detachGameObjectById(go.id).destroy();
		const childComponents = [...this.components];
		for (const component of childComponents) this.removeComponentAtIndex(0, true).destroy();
		this.detachParent();
	}

	onMessageRecieved<T = any>(data: T): Promise<void> | void {
		return;
	}

	sendMessage<T = any>(payload: IActorMessageProtocol<T>) {
		if (payload.recieverId) {
			const reciever =
				this.getComponentById(payload.recieverId) ?? this.getGameObjectById(payload.recieverId);
			if (!reciever) return;
			reciever.onMessageRecieved(payload);
			return;
		}
		for (const go of this.children) go.onMessageRecieved(payload);
		for (const co of this.components) co.onMessageRecieved(payload);
	}

	private removeComponentAtIndex(indx: number, skipRequirementChecks = false) {
		const component = this.components[indx];
		if (!component)
			throw new Error(`Component at index ${indx} was not found on gameobject ${this.name}.`);
		if (!skipRequirementChecks) this.assertComponentCanDetach(component);
		const removed = this.components.splice(indx, 1).pop()!;
		this.componentNamesMap.delete(removed.name);
		this.componentIdMap.delete(removed.id);
		removed.detachParent();
		this.decrementComponentMapIndices(indx);
		return removed;
	}

	private assertComponentCanDetach(component: Component) {
		for (const attached of this.components) {
			if (attached === component) continue;
			for (const required of getRequiredComponents(attached)) {
				if (component instanceof required) {
					const stillSatisfied = this.components.some(
						(candidate) =>
							candidate !== component && candidate !== attached && candidate instanceof required
					);
					if (!stillSatisfied) {
						throw new Error(
							`Component ${attached.type()} on gameobject ${this.name} requires component ${required.name}, so ${component.type()} cannot be detached.`
						);
					}
				}
			}
		}
	}
}
