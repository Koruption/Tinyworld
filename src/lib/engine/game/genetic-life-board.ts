import { GameObject } from '../core/game-object';
import { Vec2 } from '../core/math';
import { LifeCell, type CellGenome } from './life-cell';

export class GeneticLifeBoard extends GameObject {
	private readonly cells: LifeCell[][];
	private elapsed = 0;
	private generation = 0;
	private stagnantGenerations = 0;
	private lastSignature = '';

	constructor(
		name: string,
		private readonly cols: number,
		private readonly rows: number,
		private readonly cellSize: number,
		origin: Vec2
	) {
		super(name);
		this.cells = this.buildCells(origin);
		this.seed();
	}

	get population() {
		return this.cells.flat();
	}

	onTick(dt: number): void {
		this.elapsed += dt;
		if (this.elapsed < 0.16) return;
		this.elapsed = 0;
		this.step();
	}

	private buildCells(origin: Vec2) {
		const cells: LifeCell[][] = [];
		for (let row = 0; row < this.rows; row += 1) {
			const current: LifeCell[] = [];
			for (let col = 0; col < this.cols; col += 1) {
				const x = origin.x + col * this.cellSize;
				const y = origin.y - row * this.cellSize;
				current.push(
					new LifeCell(row, col, new Vec2(x, y), this.cellSize - 4, this.randomGenome())
				);
			}
			cells.push(current);
		}
		return cells;
	}

	private seed() {
		const centerRow = this.rows / 2;
		const centerCol = this.cols / 2;
		for (const row of this.cells) {
			for (const cell of row) {
				const distFromCenter = Math.hypot(cell.row - centerRow, cell.col - centerCol);
				const chance = distFromCenter < Math.min(this.rows, this.cols) * 0.32 ? 0.62 : 0.22;
				cell.setState(Math.random() < chance, this.randomGenome());
			}
		}
		this.generation = 0;
		this.stagnantGenerations = 0;
		this.lastSignature = this.signature();
	}

	private step() {
		const nextAlive: boolean[][] = [];
		const nextGenome: (CellGenome | undefined)[][] = [];

		for (let row = 0; row < this.rows; row += 1) {
			nextAlive[row] = [];
			nextGenome[row] = [];
			for (let col = 0; col < this.cols; col += 1) {
				const cell = this.cells[row][col];
				const neighbors = this.neighbors(row, col);
				const livingNeighbors = neighbors.filter((neighbor) => neighbor.alive);
				const livingCount = livingNeighbors.length;

				if (cell.alive) {
					const surviveNormally = livingCount === 2 || livingCount === 3;
					const resilientBonus =
						livingCount === 4 && cell.genome.resilience > 0.82 && Math.random() < 0.45;
					const survives = surviveNormally || resilientBonus;
					nextAlive[row][col] = survives;
					nextGenome[row][col] = survives
						? this.mutateGenome(this.mixGenomes([cell, ...livingNeighbors].map((it) => it.genome)))
						: undefined;
					continue;
				}

				const fertility = this.averageGene(livingNeighbors, 'vitality');
				const shouldBirth =
					livingCount === 3 || (livingCount === 2 && fertility > 0.87 && Math.random() < 0.7);
				nextAlive[row][col] = shouldBirth;
				nextGenome[row][col] = shouldBirth
					? this.mutateGenome(this.mixGenomes(livingNeighbors.map((it) => it.genome)))
					: undefined;
			}
		}

		for (let row = 0; row < this.rows; row += 1) {
			for (let col = 0; col < this.cols; col += 1) {
				this.cells[row][col].setState(nextAlive[row][col], nextGenome[row][col]);
			}
		}

		this.generation += 1;
		const aliveCount = this.population.filter((cell) => cell.alive).length;
		const signature = this.signature();
		this.stagnantGenerations = signature === this.lastSignature ? this.stagnantGenerations + 1 : 0;
		this.lastSignature = signature;

		if (aliveCount < 8 || this.stagnantGenerations > 20 || this.generation > 220) {
			this.seed();
		}
	}

	private neighbors(row: number, col: number) {
		const cells: LifeCell[] = [];
		for (let r = row - 1; r <= row + 1; r += 1) {
			for (let c = col - 1; c <= col + 1; c += 1) {
				if (r === row && c === col) continue;
				if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) continue;
				cells.push(this.cells[r][c]);
			}
		}
		return cells;
	}

	private randomGenome(): CellGenome {
		return {
			hue: Math.random() * 360,
			size: 0.25 + Math.random() * 0.75,
			resilience: Math.random(),
			mutation: 0.02 + Math.random() * 0.16,
			vitality: 0.35 + Math.random() * 0.65
		};
	}

	private mixGenomes(genomes: CellGenome[]): CellGenome {
		if (genomes.length === 0) return this.randomGenome();
		const baseHue = genomes.reduce((sum, genome) => sum + genome.hue, 0) / genomes.length;
		return {
			hue: baseHue % 360,
			size: this.averageValue(genomes.map((genome) => genome.size)),
			resilience: this.averageValue(genomes.map((genome) => genome.resilience)),
			mutation: this.averageValue(genomes.map((genome) => genome.mutation)),
			vitality: this.averageValue(genomes.map((genome) => genome.vitality))
		};
	}

	private mutateGenome(genome: CellGenome): CellGenome {
		const intensity = genome.mutation;
		return {
			hue: (genome.hue + this.randomDelta(90 * intensity) + 360) % 360,
			size: this.clamp01(genome.size + this.randomDelta(intensity)),
			resilience: this.clamp01(genome.resilience + this.randomDelta(intensity * 0.8)),
			mutation: this.clampRange(genome.mutation + this.randomDelta(0.03), 0.01, 0.2),
			vitality: this.clamp01(genome.vitality + this.randomDelta(intensity * 0.7))
		};
	}

	private averageGene(cells: LifeCell[], key: keyof CellGenome) {
		if (cells.length === 0) return 0;
		return this.averageValue(cells.map((cell) => cell.genome[key] as number));
	}

	private averageValue(values: number[]) {
		if (values.length === 0) return 0;
		return values.reduce((sum, value) => sum + value, 0) / values.length;
	}

	private randomDelta(intensity: number) {
		return (Math.random() * 2 - 1) * intensity;
	}

	private clamp01(value: number) {
		return Math.max(0, Math.min(1, value));
	}

	private clampRange(value: number, min: number, max: number) {
		return Math.max(min, Math.min(max, value));
	}

	private signature() {
		let total = 0;
		let hue = 0;
		for (const cell of this.population) {
			if (!cell.alive) continue;
			total += 1;
			hue += Math.round(cell.genome.hue);
		}
		return `${total}:${hue}`;
	}
}
