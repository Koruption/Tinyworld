import type { Scene } from './scene';
import type { ISystem } from './system';

export class World {
	private _sceneMap: Map<string, Scene> = new Map();
	private _scenes: Scene[] = [];
	private sceneChanging = true;
	private _currentScene!: Scene;
	private lastTime!: number;
	private loopId?: number;
	private systems: Map<string, ISystem> = new Map();
	private static _instance: World;
	private hasStarted = false;

	static instance() {
		if (World._instance) return World._instance;
		World._instance = new World();
		return World._instance;
	}

	registerSystems(systems: ISystem[]) {
		if (this.hasStarted) throw new Error(`Cannot register systems post world start().`);
		for (const sys of systems) {
			if (this.systems.has(sys.constructor.name)) continue;
			this.systems.set(sys.constructor.name, sys);
		}
	}

	private loop = (currentTime: number) => {
		if (this.sceneChanging) {
			this.lastTime = currentTime;
			this.loopId = requestAnimationFrame(this.loop);
			return;
		}
		if (this.scene.gameObjectsPendingStarts.size) this.processStarts();
		const dt = (currentTime - this.lastTime) / 1000;
		for (const go of this.scene.gameObjects) {
			if (!go.active) continue;
			go.onTick(dt);
			for (const component of go.components) if (component.active) component.onTick(dt);
		}
		for (const sys of Array.from(this.systems.values())) {
			sys.onTick(dt);
		}
		this.lastTime = currentTime;

		this.loopId = requestAnimationFrame(this.loop);
	};

	get scene(): Readonly<Scene> {
		return this._currentScene;
	}

	async loadScene(name: string) {
		if (!this._sceneMap.has(name))
			throw new Error(`The scene ${name} has not been registered to the world.`);
		const scene = this._sceneMap.get(name)!;
		await scene.load();
		this._currentScene = scene;
	}

	async switchScene(name: string) {
		if (!this._sceneMap.has(name))
			throw new Error(`The scene ${name} has not been registered to the world.`);
		this.sceneChanging = true;
		this.processSystemStops();
		await this._currentScene.unload();
		await this.loadScene(name);
		const newScene = this._sceneMap.get(name)!;
		this._currentScene = newScene;
		this.processStarts();
		this.sceneChanging = false;
		this.processSystemStarts();
	}

	addScene(scene: Scene) {
		if (this._sceneMap.has(scene.name))
			throw new Error(`The scene: ${scene.name} has already been registered to the world.`);
		this._sceneMap.set(scene.name, scene);
		this._scenes.push(scene);
	}

	private processStarts() {
		const pendingStarts = this.scene.gameObjects.filter((go) =>
			this.scene.gameObjectsPendingStarts.has(go.id)
		);
		for (const go of pendingStarts) {
			go.validateComponentRequirements();
			go.start();
			for (const c of go.components) {
				c.start();
			}
			this.scene.markStarted(go.id);
		}
	}

	private processSystemStarts() {
		const systems = Array.from(this.systems.values());
		for (const sys of systems) {
			sys.onStart();
		}
	}

	private processSystemStops() {
		const systems = Array.from(this.systems.values());
		for (const sys of systems) {
			sys.onStop();
		}
	}

	async start(initSceneName?: string) {
		if (this._scenes.length === 0)
			throw new Error(`Your world has no scenes to start. Register scenes to call start().`);
		await this.loadScene(initSceneName ?? this._scenes.at(0)!.name);
		this.hasStarted = true;
		this.sceneChanging = false;
		this.processStarts();
		this.processSystemStarts();
		this.lastTime = performance.now();
		this.loopId = requestAnimationFrame(this.loop);
	}

	async reset() {
		if (this.loopId) {
			this.hasStarted = false;
			this.processSystemStops();
			cancelAnimationFrame(this.loopId);
			this.loopId = undefined;
		}
		if (this._currentScene && this._currentScene.loaded) {
			await this._currentScene.unload();
		}
		this._sceneMap.clear();
		this._scenes = [];
		this.systems.clear();
		this.sceneChanging = true;
	}

	stop() {
		if (!this.loopId)
			throw new Error(
				`You cannot call stop() without having called start() on the world instance.`
			);
		this.hasStarted = false;
		this.processSystemStops();
		cancelAnimationFrame(this.loopId);
		this.loopId = undefined;
	}
}
