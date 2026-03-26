import type { Component, ComponentCtor } from './component';

const requiredComponentsKey = Symbol('requiredComponents');

type RequiredComponentMetadata = {
	[requiredComponentsKey]?: readonly ComponentCtor[];
};

export function RequireComponents(components: ComponentCtor[]) {
	return function <T extends ComponentCtor>(target: T) {
		Object.defineProperty(target, requiredComponentsKey, {
			value: [...components],
			configurable: false,
			enumerable: false,
			writable: false
		});
	};
}

export function getRequiredComponents(target: Component | ComponentCtor): readonly ComponentCtor[] {
	const ctor = (typeof target === 'function' ? target : target.constructor) as RequiredComponentMetadata;
	return ctor[requiredComponentsKey] ?? [];
}
