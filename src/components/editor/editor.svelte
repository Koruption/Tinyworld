<script lang="ts">
	import { World } from '$lib/engine/core/world';
	import { createGeneticLifeScene } from '$lib/engine/scenes/genetic-life-scene';
	import { CollisionSystem } from '$lib/engine/instances/physics/collision-system';
	import { RenderingSystem } from '$lib/engine/instances/renderers/rendering-system';
	import { onMount } from 'svelte';

	let canvas = $state<HTMLCanvasElement>();
	const engine = World.instance();

	onMount(() => {
		const boot = async () => {
			canvas = document.getElementById('canvas') as HTMLCanvasElement;
			canvas.width = canvas.clientWidth;
			canvas.height = canvas.clientHeight;
			await engine.reset();
			const scene = createGeneticLifeScene(canvas.width, canvas.height);
			engine.registerSystems([new CollisionSystem(), new RenderingSystem(canvas)]);
			engine.addScene(scene);
			await engine.start('genesis');
		};

		void boot();

		return () => {
			void engine.reset();
		};
	});
</script>

<canvas id="canvas" class="h-full w-full border-2 border-black bg-black"> </canvas>
