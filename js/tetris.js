const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

const LANDING_POINTS = 10;
const LINE_POINTS = [0, 100, 300, 500, 800];
const STARTING_MULTIPLIER = 1.25;
const MULTIPLIER_INCREASE = 0.25;
const LINES_FOR_MULTIPLIER = 4;

const LINES_PER_LEVEL = 10;
const SLOWEST_DROP_INTERVAL = 500;
const FASTEST_DROP_INTERVAL = 100;
const INTERVAL_DECREASE_PER_LEVEL = 40;

const STEPS = {
	left: { x: -1, y: 0 },
	up: { x: 0, y: -1 },
	right: { x: 1, y: 0 },
	down: { x: 0, y: 1 }
};

const CLOCKWISE = { left: "up", up: "right", right: "down", down: "left" };

const SHAPES = {
	S: { canRotate: true, pivot: { x: 4, y: 1 }, pathsFromPivot: [["up"], ["left"], ["up", "right"]] },
	J: { canRotate: true, pivot: { x: 4, y: 0 }, pathsFromPivot: [["left"], ["right"], ["right", "down"]] },
	I: { canRotate: true, pivot: { x: 4, y: 0 }, pathsFromPivot: [["left"], ["right"], ["right", "right"]] },
	Z: { canRotate: true, pivot: { x: 4, y: 1 }, pathsFromPivot: [["up"], ["right"], ["up", "left"]] },
	L: { canRotate: true, pivot: { x: 4, y: 0 }, pathsFromPivot: [["left"], ["right"], ["left", "down"]] },
	T: { canRotate: true, pivot: { x: 4, y: 0 }, pathsFromPivot: [["left"], ["right"], ["down"]] },
	O: { canRotate: false, pivot: { x: 4, y: 0 }, pathsFromPivot: [["right"], ["down"], ["down", "right"]] }
};

function createPiece(name) {
	return { name, ...SHAPES[name] };
}

function createEmptyRows(count) {
	return Array.from({ length: count }, () => Array(BOARD_WIDTH).fill(false));
}

function addPositions(first, second) {
	return { x: first.x + second.x, y: first.y + second.y };
}

function getSquares(piece) {
	const otherSquares = piece.pathsFromPivot.map(path =>
		path.reduce((position, direction) => addPositions(position, STEPS[direction]), piece.pivot));

	return [piece.pivot, ...otherSquares];
}

function shiftPiece(piece, distance) {
	return { ...piece, pivot: addPositions(piece.pivot, distance) };
}

function turnClockwise(piece) {
	const pathsFromPivot = piece.pathsFromPivot.map(path =>
		path.map(direction => CLOCKWISE[direction]));

	return { ...piece, pathsFromPivot };
}

function getDistanceBackInside(positions, size) {
	const lowest = Math.min(...positions);
	const highest = Math.max(...positions);
	const lastPosition = size - 1;

	if (lowest < 0) {
		return -lowest;
	}

	if (highest > lastPosition) {
		return lastPosition - highest;
	}

	return 0;
}

function pushInsideBoard(piece) {
	const squares = getSquares(piece);

	return shiftPiece(piece, {
		x: getDistanceBackInside(squares.map(square => square.x), BOARD_WIDTH),
		y: getDistanceBackInside(squares.map(square => square.y), BOARD_HEIGHT)
	});
}

class TetrisGame {
	constructor(random = Math.random) {
		this.random = random;
		this.restart();
	}

	restart() {
		this.board = createEmptyRows(BOARD_HEIGHT);
		this.lastClear = null;
		this.score = 0;
		this.multiplier = STARTING_MULTIPLIER;
		this.lines = 0;
		this.isOver = false;
		this.piece = null;
		this.addNextPiece();
	}

	get level() {
		return Math.floor(this.lines / LINES_PER_LEVEL) + 1;
	}

	get dropInterval() {
		const interval = SLOWEST_DROP_INTERVAL - (this.level - 1) * INTERVAL_DECREASE_PER_LEVEL;
		return Math.max(FASTEST_DROP_INTERVAL, interval);
	}

	moveLeft() {
		return this.tryToPlace(shiftPiece(this.piece, STEPS.left));
	}

	moveRight() {
		return this.tryToPlace(shiftPiece(this.piece, STEPS.right));
	}

	moveDown() {
		if (this.isOver) {
			return false;
		}

		const hasMoved = this.tryToPlace(shiftPiece(this.piece, STEPS.down));

		if (!hasMoved) {
			this.landPiece();
		}

		return hasMoved;
	}

	drop() {
		let isFalling = true;

		while (isFalling) {
			isFalling = this.moveDown();
		}
	}

	rotate() {
		if (!this.piece.canRotate) {
			return false;
		}

		return this.tryToPlace(pushInsideBoard(turnClockwise(this.piece)));
	}

	isFilled(x, y) {
		const isPartOfPiece = getSquares(this.piece).some(square => square.x === x && square.y === y);
		return isPartOfPiece || this.board[y][x];
	}

	canPlace(piece) {
		return getSquares(piece).every(({ x, y }) => {
			const isInsideBoard = x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT;
			return isInsideBoard && !this.board[y][x];
		});
	}

	tryToPlace(piece) {
		if (this.isOver || !this.canPlace(piece)) {
			return false;
		}

		this.piece = piece;
		return true;
	}

	addNextPiece() {
		const previousName = this.piece?.name;
		const names = Object.keys(SHAPES).filter(name => name !== previousName);
		const randomIndex = Math.floor(this.random() * names.length);

		this.piece = createPiece(names[randomIndex]);
		this.isOver = !this.canPlace(this.piece);
	}

	landPiece() {
		getSquares(this.piece).forEach(({ x, y }) => {
			this.board[y][x] = true;
		});

		const clearedCount = this.clearFullRows();
		this.updateScore(clearedCount);
		this.addNextPiece();
	}

	clearFullRows() {
		const isFull = row => row.every(Boolean);
		const remainingRows = this.board.filter(row => !isFull(row));
		const clearedCount = BOARD_HEIGHT - remainingRows.length;

		if (clearedCount > 0) {
			this.lastClear = { boardBefore: this.board, isRowCleared: this.board.map(isFull) };
			this.board = [...createEmptyRows(clearedCount), ...remainingRows];
		}

		return clearedCount;
	}

	updateScore(clearedCount) {
		const points = LANDING_POINTS + LINE_POINTS[clearedCount];
		this.score += Math.floor(points * this.multiplier);
		this.lines += clearedCount;

		if (clearedCount === LINES_FOR_MULTIPLIER) {
			this.multiplier += MULTIPLIER_INCREASE;
		}
	}
}

if (typeof module !== "undefined") {
	module.exports = { TetrisGame, SHAPES, createPiece, getSquares, BOARD_WIDTH, BOARD_HEIGHT };
}
