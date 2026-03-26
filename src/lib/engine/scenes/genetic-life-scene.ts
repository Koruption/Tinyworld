import { Scene } from '../core/scene';
import { Vec2 } from '../core/math';
import { GeneticLifeBoard } from '../game/genetic-life-board';

export function createGeneticLifeScene(width: number, height: number) {
	const scene = new Scene('genesis');
	const cols = Math.max(12, Math.floor(width / 42));
	const rows = Math.max(8, Math.floor(height / 42));
	const cellSize = Math.max(22, Math.min(34, Math.floor(Math.min(width / cols, height / rows))));
	const boardWidth = cols * cellSize;
	const boardHeight = rows * cellSize;
	const origin = new Vec2((width - boardWidth) / 2, (height + boardHeight) / 2);

	const board = new GeneticLifeBoard('gene-life-board', cols, rows, cellSize, origin);
	scene.spawn([board, ...board.population]);
	return scene;
}
