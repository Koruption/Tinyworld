import { writable } from "svelte/store";

export type RendererContext = CanvasRenderingContext2D | null;

function createRendererStore() {
	const { subscribe, set } = writable<RendererContext>(null);

	return {
		subscribe,
		setContext: (context: CanvasRenderingContext2D) => set(context),
		reset: () => set(null)
	};
}

export const renderer = createRendererStore();
