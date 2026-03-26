export interface IActorMessageProtocol<T = any> {
	data: T;
	recieverId?: string;
	sender: IActor;
	senderType: 'Component' | 'GameObject';
}

export interface IActor {
	readonly id: string;
	readonly name: string;
	onTick(dt: number): void;
	onStart(): void;
	onDestroy(): void;
	activate(): void;
	deactivate(): void;
	get active(): boolean;
	onMessageRecieved<T = any>(data: T): Promise<void> | void;
	destroy(): void;
}
