export interface ISystem {
	onStart(): void;
	onTick(dt: number): void;
	onStop(): void;
}
