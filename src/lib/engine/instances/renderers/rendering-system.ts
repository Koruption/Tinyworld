import type { ISystem } from '$lib/engine/core/system';
import { Vec2 } from '$lib/engine/core/math';
import { World } from '$lib/engine/core/world';
import { MeshRenderer, type MeshRendererStyle } from './mesh-renderer';

type RenderCommand =
	| { type: 'save' }
	| { type: 'restore' }
	| { type: 'start' }
	| { type: 'stop' }
	| { type: 'style'; style: MeshRendererStyle }
	| { type: 'path'; draw: (ctx: CanvasRenderingContext2D) => void }
	| { type: 'fill'; color: string }
	| { type: 'stroke'; size: number; color: string }
	| { type: 'scale'; scale: [number, number] };

type ScreenCoordinateBounds = {
	minX?: number;
	maxX?: number;
	minY?: number;
	maxY?: number;
};

export class RenderFrame {
	private _commands: RenderCommand[] = [];
	private _drawCommand?: RenderCommand;
	private _tailCommands: RenderCommand[] = [];

	constructor(private commandBuffer: RenderCommand[]) {
		this._commands.push({ type: 'save' }, { type: 'start' });
	}

	useStyle(style: MeshRendererStyle) {
		this._commands.push({ type: 'style', style });
		return this;
	}

	fill(enabled = true, color = 'black') {
		if (!enabled) return this;
		this._tailCommands.push({ type: 'fill', color });
		return this;
	}

	stroke(enabled = true, size = 2, color = 'black') {
		if (!enabled) return this;
		this._tailCommands.push({ type: 'stroke', size, color });
		return this;
	}

	scale(x: number, y: number) {
		this._commands.push({ type: 'scale', scale: [x, y] });
		return this;
	}

	shape(draw: (ctx: CanvasRenderingContext2D) => void) {
		// need to consider how to handle this for different
		// types of shapes, easiest is let renderer
		// implementations pass their own render method here
		// implement for each type shape (rect, circ, etc)

		this._drawCommand = { type: 'path', draw };
		return this;
	}

	// commit commands to render system's command buffer in block
	commit() {
		if (!this._drawCommand) return;
		this._commands.push(this._drawCommand, ...this._tailCommands, { type: 'stop' }, { type: 'restore' });
		this.commandBuffer.push(...this._commands);
	}
}

export class RenderFrameCommandParser {
	parseCommand(ctx: CanvasRenderingContext2D, command: RenderCommand) {
		switch (command.type) {
			case 'save':
				ctx.save();
				break;
			case 'restore':
				ctx.restore();
				break;
			case 'start':
				ctx.beginPath();
				break;
			case 'style':
				ctx.lineWidth = command.style.lineWidth ?? 2;
				ctx.strokeStyle = command.style.lineColor ?? 'black';
				ctx.fillStyle = command.style.fillColor ?? 'black';
				break;
			case 'path':
				command.draw(ctx);
				break;
			case 'fill':
				ctx.fillStyle = command.color;
				ctx.fill();
				break;
			case 'scale':
				ctx.scale(command.scale[0], command.scale[1]);
				break;
			case 'stroke':
				ctx.strokeStyle = command.color;
				ctx.lineWidth = command.size;
				ctx.stroke();
				break;
			case 'stop':
				ctx.closePath();
				break;
		}
	}
}

export class RenderingSystem implements ISystem {
	private static canvasRef: HTMLCanvasElement;
	private static ctx: CanvasRenderingContext2D;
	private commandBuffer: RenderCommand[] = [];
	private commandParser = new RenderFrameCommandParser();

	constructor(canvas: HTMLCanvasElement) {
		RenderingSystem.canvasRef = canvas;
		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Could not get 2D canvas context.');
		RenderingSystem.ctx = ctx;
	}

	static viewport() {
		return {
			width: RenderingSystem.canvasRef.width,
			height: RenderingSystem.canvasRef.height
		};
	}

	static ScreenCoordinate(vec: Vec2, bounds: ScreenCoordinateBounds = {}) {
		const x = Math.max(
			bounds.minX ?? 0,
			Math.min(vec.x, bounds.maxX ?? RenderingSystem.canvasRef.width)
		);
		const y = Math.max(
			bounds.minY ?? 0,
			Math.min(vec.y, bounds.maxY ?? RenderingSystem.canvasRef.height)
		);
		return new Vec2(x, y);
	}

	onStart(): void {
		return;
	}

	clearBuffer() {
		this.commandBuffer = [];
	}

	onTick(dt: number): void {
		RenderingSystem.ctx.clearRect(
			0,
			0,
			RenderingSystem.canvasRef.width,
			RenderingSystem.canvasRef.height
		);
		const meshRenderers = World.instance().scene.sqry.getComponents(MeshRenderer);
		for (const mr of meshRenderers) if (mr.active) mr.render(new RenderFrame(this.commandBuffer));
		for (const cmd of this.commandBuffer) this.commandParser.parseCommand(RenderingSystem.ctx, cmd);
		this.clearBuffer();
	}

	onStop(): void {
		return;
	}
}
