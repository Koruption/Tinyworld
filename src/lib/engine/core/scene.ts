import type { Component, ComponentCtor } from './component';
import { Events, EventSystem } from './events';
import { GameObject, type GameObjectCtor } from './game-object';
import { createRandomId } from './utils';

export type SelectComponent = <T extends Component>(component: T) => Component;
export type SelectGameObject = <T extends GameObject>(gameObject: T) => GameObject;

export type SelectType = SelectComponent | SelectGameObject;
export type WhereType = (item: Component | GameObject) => boolean;
export type Clause = SelectType | WhereType;

export class SQRY {
	constructor(private scene: Scene) {}

	getGameObjects<T extends GameObject>(go: GameObjectCtor<T>) {
		return (this.scene.goTypesMap.get(go.name) ?? []).map(
			(indx) => this.scene.gameObjects[indx]
		) as T[];
	}

	getGameObjectByName<T extends GameObject>(name: string) {
		return (this.scene.goNamesMap.get(name) ?? []).map(
			(indx) => this.scene.gameObjects[indx]
		) as T[];
	}

	getGameObjectById<T extends GameObject>(id: string) {
		if (!this.scene.goIdMap.has(id)) throw new Error(`Can't find gameobject: ${id} in world.`);
		const indx = this.scene.goIdMap.get(id)!;
		return this.scene.gameObjects[indx] as T;
	}

	isGidRegistered<T extends GameObject>(id: string) {
		return this.scene.goIdMap.has(id);
	}

	findGameObjects<T extends GameObject>(q: (data: T) => boolean) {
		const gameObjects = Array.from(this.scene.gameObjects).filter((go) => q(go as T));
		return gameObjects as T[];
	}

	findComponents<T extends Component>(q: (component: T) => boolean) {
		const components = [];
		for (const go of this.scene.gameObjects) {
			const cs = go.query(q);
			if (cs) components.push(...cs);
		}
		return components;
	}

	getComponents<T extends Component>(component: ComponentCtor<T>) {
		const components = [];
		for (const go of this.scene.gameObjects) {
			const cs = go.getComponent(component);
			if (cs) components.push(cs);
		}
		return components;
	}

	getComponentsByName<T extends Component>(name: string) {
		const components = [];
		for (const go of this.scene.gameObjects) {
			const cs = go.getComponentByName(name);
			if (cs) components.push(cs);
		}
		return components as T[];
	}
}

export class Scene {
	readonly name: string;
	readonly id: string;
	readonly sqry: SQRY;
	private _gameObjects: GameObject[] = [];
	readonly goIdMap: Map<string, number> = new Map();
	readonly goNamesMap: Map<string, number[]> = new Map();
	readonly goTypesMap: Map<string, number[]> = new Map();
	readonly events: EventSystem = EventSystem.instance();
	private _loaded: boolean = false;
	readonly gameObjectsPendingStarts: Set<string> = new Set();
	private readonly startedGameObjects: Set<string> = new Set();

	constructor(name: string) {
		this.name = name;
		this.id = createRandomId();
		this.sqry = new SQRY(this);
		this.events.on(Events.objects.attached, ({ object, parent }) => {
			if (!this.loaded) return;
			if (!this.goIdMap.has(parent.id)) return;
			this.registerGraph(object);
		});
		this.events.on(Events.objects.detached, ({ object, previousParent }) => {
			if (!this.loaded) return;
			if (!previousParent || !this.goIdMap.has(previousParent.id)) return;
			this.unregisterGraph(object);
		});
	}

	get gameObjects(): readonly GameObject[] {
		return this._gameObjects;
	}

	clearStartsPending() {
		this.gameObjectsPendingStarts.clear();
	}

	markStarted(id: string) {
		this.startedGameObjects.add(id);
		this.gameObjectsPendingStarts.delete(id);
	}

	spawn(gos: GameObject | GameObject[]) {
		const gameObjects = Array.isArray(gos) ? gos : [gos];
		for (const go of gameObjects) this.registerGraph(go, true);
		return this;
	}

	destroy(gameObject: GameObject): void {
		if (!this.goIdMap.has(gameObject.id))
			throw new Error(`The gameobject ${gameObject.id} has not been added to the scene.`);
		const graph = this.collectGraph(gameObject);
		const prevParent = gameObject.parent;
		gameObject.destroy();
		const graphIds = new Set(graph.map((go) => go.id));
		this._gameObjects = this._gameObjects.filter((go) => !graphIds.has(go.id));
		for (const go of graph) {
			this.gameObjectsPendingStarts.delete(go.id);
			this.startedGameObjects.delete(go.id);
			this.events.dispatch(Events.objects.destroyed, {
				object: go,
				previousParent: go === gameObject ? prevParent : undefined
			});
		}
		this.rebuildMaps();
	}

	setHasLoaded(value: boolean) {
		this._loaded = value;
	}

	get loaded() {
		return this._loaded;
	}

	async unload() {
		const gameObjects = [...this._gameObjects];
		for (const go of gameObjects) this.destroy(go);
		this.setHasLoaded(false);
	}

	async load() {
		this.setHasLoaded(true);
	}

	private rebuildMaps() {
		this.goIdMap.clear();
		this.goNamesMap.clear();
		this.goTypesMap.clear();

		for (const [index, go] of this._gameObjects.entries()) {
			if (this.goIdMap.has(go.id))
				throw new Error(`The gameobject ${go.id} has already been added to the scene.`);
			this.goIdMap.set(go.id, index);
			this.goTypesMap.set(go.type(), [...(this.goTypesMap.get(go.type()) ?? []), index]);
			this.goNamesMap.set(go.name, [...(this.goNamesMap.get(go.name) ?? []), index]);
		}
	}

	private collectGraph(root: GameObject) {
		const graph = [root];
		for (const child of root.children) {
			graph.push(...this.collectGraph(child));
		}
		return graph;
	}

	private registerGraph(root: GameObject, emitSpawned = false) {
		const graph = this.collectGraph(root);
		const seen = new Set<string>();
		for (const go of graph) {
			if (seen.has(go.id)) throw new Error(`The gameobject ${go.id} is duplicated in the graph.`);
			seen.add(go.id);
			if (this.goIdMap.has(go.id)) continue;
			this._gameObjects.push(go);
			if (!this.startedGameObjects.has(go.id)) this.gameObjectsPendingStarts.add(go.id);
			if (emitSpawned) {
				this.events.dispatch(Events.objects.spawned, {
					object: go
				});
			}
		}
		this.rebuildMaps();
	}

	private unregisterGraph(root: GameObject) {
		const graphIds = new Set(this.collectGraph(root).map((go) => go.id));
		this._gameObjects = this._gameObjects.filter((go) => !graphIds.has(go.id));
		for (const id of graphIds) {
			this.gameObjectsPendingStarts.delete(id);
		}
		this.rebuildMaps();
	}
}
