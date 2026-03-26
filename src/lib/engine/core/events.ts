import { createRandomId } from './utils';
import type { Component } from './component';
import type { GameObject } from './game-object';

export const Events = {
	components: {
		destroyed: 'components.destroyed',
		spawned: 'components.spawned',
		attached: 'components.attached',
		detached: 'components.detached',
		dactivated: 'components.deactivated'
	},
	objects: {
		destroyed: 'objects.destroyed',
		spawned: 'objects.spawned',
		attached: 'objects.attached',
		detached: 'objects.detached'
	},
	collision: {
		enter: 'collision.enter',
		leave: 'collision.leave'
	},
	custom: {}
} as const;

export type WithTimestamp<T> = T & { timestamp: Date };

export interface EventInputPayloads {
	[Events.components.destroyed]: {
		component: Component;
		previousParent?: GameObject;
	};
	[Events.components.spawned]: {
		component: Component;
	};
	[Events.components.attached]: {
		component: Component;
	};
	[Events.components.detached]: {
		component: Component;
		previousParent?: GameObject;
	};
	[Events.components.dactivated]: {
		component: Component;
	};
	[Events.objects.destroyed]: {
		object: GameObject;
		previousParent?: GameObject;
	};
	[Events.objects.spawned]: {
		object: GameObject;
	};
	[Events.objects.attached]: {
		object: GameObject;
		parent: GameObject;
	};
	[Events.objects.detached]: {
		object: GameObject;
		previousParent?: GameObject;
	};
	[Events.collision.enter]: {
		source: GameObject;
		target: GameObject;
	};
	[Events.collision.leave]: {
		source: GameObject;
		target: GameObject;
	};
}

export type EventPayloads = {
	[K in keyof EventInputPayloads]: WithTimestamp<EventInputPayloads[K]>;
};

export type EventType = keyof EventInputPayloads;
export type EventHandler<T extends EventType> = (payload: EventPayloads[T]) => void | Promise<void>;
export type Listener<T extends EventType> = {
	handler: EventHandler<T>;
	once: boolean;
	hid: string;
	unsubscribe: () => Listener<T>;
};
export type SubscriptionHandle<T extends EventType> = Pick<Listener<T>, 'hid' | 'unsubscribe'>;

export type DispatchHandle<T extends EventType> = {
	failed: { listner: Listener<T>; err: string }[];
	unsubs: Listener<T>[];
};

export class EventSystem {
	static _instance: EventSystem;

	static instance() {
		if (EventSystem._instance) return EventSystem._instance;
		EventSystem._instance = new EventSystem();
		return EventSystem._instance;
	}

	private listnerMap: Map<EventType, Listener<any>[]> = new Map();

	private emitPayload<T extends EventType>(data: EventInputPayloads[T]): EventPayloads[T] {
		return {
			...data,
			timestamp: new Date()
		} as EventPayloads[T];
	}

	on<T extends EventType>(key: T, handler: EventHandler<T>, once = false): SubscriptionHandle<T> {
		const id = createRandomId();

		const listner: Listener<T> = {
			handler,
			once,
			hid: id,
			unsubscribe: () => {
				const listeners = this.listnerMap.get(key);
				if (!listeners) throw new Error('');
				const indx = listeners.findIndex((ls) => ls.hid === id);
				if (indx === -1) throw new Error('');
				const ls = listeners.splice(indx, 1).pop()!;
				this.listnerMap.set(key, listeners);
				return ls as Listener<T>;
			}
		};
		if (this.listnerMap.has(key)) this.listnerMap.get(key)!.push(listner);
		else this.listnerMap.set(key, [listner]);
		return listner;
	}

	async dispatchAsync<T extends EventType>(
		event: T,
		data: EventInputPayloads[T]
	): Promise<DispatchHandle<T>> {
		const listeners = this.listnerMap.get(event);
		const payload = this.emitPayload(data);
		const failed: { listner: Listener<T>; err: string }[] = [];
		if (!listeners)
			return {
				failed: [],
				unsubs: []
			};
		const unsubs: Listener<T>[] = [];
		for (const ls of listeners) {
			try {
				await ls.handler(payload);
				if (ls.once) unsubs.push(ls);
			} catch (err) {
				failed.push({
					listner: ls,
					err: String(err)
				});
			}
		}
		return { unsubs: unsubs.map((ls) => ls.unsubscribe()), failed: failed };
	}

	dispatch<T extends EventType>(event: T, data: EventInputPayloads[T]): DispatchHandle<T> {
		const listeners = this.listnerMap.get(event);
		const payload = this.emitPayload(data);
		if (!listeners)
			return {
				unsubs: [],
				failed: []
			};
		const failed: { listner: Listener<T>; err: string }[] = [];
		const unsubs: Listener<T>[] = [];
		for (const ls of listeners) {
			try {
				ls.handler(payload);
				if (ls.once) unsubs.push(ls);
			} catch (err) {
				failed.push({
					listner: ls,
					err: String(err)
				});
			}
		}
		return { unsubs: unsubs.map((ls) => ls.unsubscribe()), failed: failed };
	}
}
