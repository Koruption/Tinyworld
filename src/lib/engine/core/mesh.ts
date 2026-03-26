import { Transform } from '../instances/physics/transform';
import { Component } from './component';
import { RequireComponents } from './decorators';
import type { Vec2 } from './math';

@RequireComponents([Transform])
export class Mesh extends Component {
	protected _points: Vec2[] = [];
	constructor(name: string, points: Vec2[]) {
		super(name);
		this._points = points;
	}

	/**
	 * Override this in base classes to sort and return points
	 * in the expected order your renderer expects them.
	 */
	points(): Vec2[] {
		throw new Error('Not implemented.');
	}
}
