const test = require("node:test");
const assert = require("node:assert/strict");
const { TetrisGame, SHAPES, createPiece, getSquares, BOARD_WIDTH, BOARD_HEIGHT } = require("../js/tetris.js");

const BOTTOM_ROW = BOARD_HEIGHT - 1;

function createGameWith(name, pivot = SHAPES[name].pivot) {
	const game = new TetrisGame();
	game.piece = { ...createPiece(name), pivot };
	return game;
}

function listSquares(piece) {
	return getSquares(piece).map(({ x, y }) => `${x},${y}`).sort();
}

function moveToLeftWall(game) {
	while (game.moveLeft());
}

function moveToRightWall(game) {
	while (game.moveRight());
}

function createSeededRandom() {
	let seed = 1;

	return () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
}

test("pieces start in the same cells as the Processing version", () => {
	const expectedSquares = {
		S: ["3,1", "4,0", "4,1", "5,0"],
		J: ["3,0", "4,0", "5,0", "5,1"],
		I: ["3,0", "4,0", "5,0", "6,0"],
		Z: ["3,0", "4,0", "4,1", "5,1"],
		L: ["3,0", "3,1", "4,0", "5,0"],
		T: ["3,0", "4,0", "4,1", "5,0"],
		O: ["4,0", "4,1", "5,0", "5,1"]
	};

	Object.keys(SHAPES).forEach(name => {
		assert.deepEqual(listSquares(createPiece(name)), expectedSquares[name], name);
	});
});

test("each rotation is a clockwise quarter turn about the pivot", () => {
	const pivot = { x: 5, y: 10 };
	const rotatingNames = Object.keys(SHAPES).filter(name => name !== "O");

	rotatingNames.forEach(name => {
		const game = createGameWith(name, pivot);
		const startingSquares = listSquares(game.piece);

		for (let turn = 0; turn < 4; turn++) {
			const expectedSquares = getSquares(game.piece)
				.map(({ x, y }) => `${pivot.x - (y - pivot.y)},${pivot.y + (x - pivot.x)}`)
				.sort();

			assert.ok(game.rotate());
			assert.deepEqual(listSquares(game.piece), expectedSquares, name);
		}

		assert.deepEqual(listSquares(game.piece), startingSquares, name);
	});
});

test("O does not rotate", () => {
	assert.equal(createGameWith("O").rotate(), false);
});

test("rotating at a wall pushes the piece back inside", () => {
	const game = createGameWith("I", { x: 5, y: 10 });
	game.rotate();
	moveToRightWall(game);

	assert.ok(game.rotate());
	assert.deepEqual(listSquares(game.piece), ["6,10", "7,10", "8,10", "9,10"]);
});

test("a rotation is refused if even one square is blocked", () => {
	const game = createGameWith("I", { x: 5, y: 10 });
	const squaresBefore = listSquares(game.piece);
	game.board[12][5] = true;

	assert.equal(game.rotate(), false);
	assert.deepEqual(listSquares(game.piece), squaresBefore);
});

test("walls and landed squares block sideways moves", () => {
	const game = createGameWith("O", { x: 0, y: 5 });
	game.board[6][2] = true;

	assert.equal(game.moveLeft(), false);
	assert.equal(game.moveRight(), false);
});

test("landing scores 10 times the multiplier", () => {
	const game = createGameWith("O");
	game.drop();

	assert.equal(game.score, 12);
	assert.equal(game.board[BOTTOM_ROW][4], true);
});

test("full rows clear and the rows above come down", () => {
	const game = createGameWith("O", { x: 0, y: 5 });
	game.board[BOTTOM_ROW].fill(true, 2);
	game.board[BOTTOM_ROW - 1].fill(true, 2);
	game.board[BOTTOM_ROW - 2][9] = true;
	game.drop();

	assert.equal(game.lines, 2);
	assert.equal(game.board.length, BOARD_HEIGHT);
	assert.equal(game.board[BOTTOM_ROW][9], true);
	assert.equal(game.board.flat().filter(Boolean).length, 1);

	const clearedRows = [...game.board.keys()].filter(y => game.lastClear.isRowCleared[y]);
	assert.deepEqual(clearedRows, [BOTTOM_ROW - 1, BOTTOM_ROW]);
	assert.ok(clearedRows.every(y => game.lastClear.boardBefore[y].every(Boolean)));
});

test("clearing four rows raises the multiplier", () => {
	const game = createGameWith("I", { x: 5, y: 5 });
	game.rotate();
	moveToLeftWall(game);
	game.board.slice(-4).forEach(row => row.fill(true, 1));
	game.drop();

	assert.equal(game.lines, 4);
	assert.equal(game.multiplier, 1.5);
	assert.equal(game.score, 1012);
});

test("speed rises with level and has a limit", () => {
	const game = new TetrisGame();
	assert.equal(game.dropInterval, 500);

	game.lines = 10;
	assert.equal(game.dropInterval, 460);

	game.lines = 1000;
	assert.equal(game.dropInterval, 100);
});

test("the game ends when a new piece has no room, and restart clears it", () => {
	const game = new TetrisGame();

	for (let drops = 0; drops < 200 && !game.isOver; drops++) {
		game.drop();
	}

	assert.ok(game.isOver);
	assert.equal(game.moveRight(), false);
	assert.equal(game.moveDown(), false);

	game.restart();
	assert.equal(game.isOver, false);
	assert.equal(game.score, 0);
	assert.ok(game.board.flat().every(cell => cell === false));
});

test("random play never overlaps, leaves the board or repeats a piece", () => {
	const random = createSeededRandom();

	for (let round = 0; round < 200; round++) {
		const game = new TetrisGame(random);
		const moves = [
			() => game.moveLeft(),
			() => game.moveRight(),
			() => game.rotate(),
			() => game.moveDown(),
			() => game.moveDown()
		];

		while (!game.isOver) {
			const previousName = game.piece.name;
			const scoreBefore = game.score;
			moves[Math.floor(random() * moves.length)]();
			const hasLanded = game.score > scoreBefore;

			if (hasLanded) {
				assert.notEqual(game.piece.name, previousName);
			}

			assert.ok(game.isOver || game.canPlace(game.piece));
			assert.equal(game.board.length, BOARD_HEIGHT);
			assert.ok(game.board.every(row => row.length === BOARD_WIDTH));
		}
	}
});
