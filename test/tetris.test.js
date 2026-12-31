// Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { TetrisGame, SHAPES, squaresOf, BOARDLENGTH, BOARDWIDTH } = require("../js/tetris.js");

function gameWith(name, x, y) {
	const game = new TetrisGame();
	const { start, links, fixed } = SHAPES[name];
	game.piece = { name, links, fixed, x: x ?? start[0], y: y ?? start[1] };
	return game;
}

const sorted = piece => squaresOf(piece).map(String).sort();

test("pieces start in the same cells as the Processing version", () => {
	const expected = {
		S: ["3,1", "4,0", "4,1", "5,0"],
		J: ["3,0", "4,0", "5,0", "5,1"],
		I: ["3,0", "4,0", "5,0", "6,0"],
		Z: ["3,0", "4,0", "4,1", "5,1"],
		L: ["3,0", "3,1", "4,0", "5,0"],
		T: ["3,0", "4,0", "4,1", "5,0"],
		O: ["4,0", "4,1", "5,0", "5,1"]
	};
	for (const name in SHAPES) {
		assert.deepEqual(sorted(gameWith(name).piece), expected[name], name);
	}
});

test("each rotation is a clockwise quarter turn about the pivot", () => {
	for (const name of Object.keys(SHAPES).filter(n => n !== "O")) {
		const game = gameWith(name, 5, 10);
		const start = sorted(game.piece);
		for (let turn = 0; turn < 4; turn++) {
			const expected = squaresOf(game.piece)
				.map(([x, y]) => String([5 - (y - 10), 10 + (x - 5)])).sort();
			assert.ok(game.rotate());
			assert.deepEqual(sorted(game.piece), expected, name);
		}
		assert.deepEqual(sorted(game.piece), start, name);
	}
});

test("O does not rotate", () => {
	assert.equal(gameWith("O").rotate(), false);
});

test("rotating at a wall pushes the piece back inside", () => {
	const game = gameWith("I", 5, 10);
	game.rotate();
	while (game.move(1));
	assert.ok(game.rotate());
	assert.deepEqual(sorted(game.piece), ["6,10", "7,10", "8,10", "9,10"]);
});

test("a rotation is refused if even one square is blocked", () => {
	const game = gameWith("I", 5, 10);
	game.board[12][5] = true;
	const before = sorted(game.piece);
	assert.equal(game.rotate(), false);
	assert.deepEqual(sorted(game.piece), before);
});

test("walls and landed squares block sideways moves", () => {
	const game = gameWith("O", 0, 5);
	assert.equal(game.move(-1), false);
	game.board[6][2] = true;
	assert.equal(game.move(1), false);
});

test("landing scores 10 times the multiplier", () => {
	const game = gameWith("O");
	game.drop();
	assert.equal(game.score, 12);
	assert.equal(game.board[BOARDLENGTH - 1][4], true);
});

test("full lines clear and the rows above come down", () => {
	const game = gameWith("O", 0, 5);
	for (const y of [BOARDLENGTH - 1, BOARDLENGTH - 2]) {
		game.board[y].fill(true, 2);
	}
	game.board[BOARDLENGTH - 3][9] = true;
	game.drop();
	assert.equal(game.lines, 2);
	assert.equal(game.board[BOARDLENGTH - 1][9], true);
	assert.equal(game.board.flat().filter(Boolean).length, 1);
	assert.equal(game.board.length, BOARDLENGTH);
	assert.deepEqual(game.cleared.rows, [BOARDLENGTH - 2, BOARDLENGTH - 1]);
	assert.ok(game.cleared.rows.every(y => game.cleared.board[y].every(Boolean)));
});

test("clearing four lines raises the multiplier", () => {
	const game = gameWith("I", 5, 5);
	game.rotate();
	while (game.move(-1));
	for (let y = BOARDLENGTH - 4; y < BOARDLENGTH; y++) {
		game.board[y].fill(true, 1);
	}
	game.drop();
	assert.equal(game.lines, 4);
	assert.equal(game.multiplier, 1.5);
	assert.equal(game.score, 1012);
});

test("speed rises with level and has a limit", () => {
	const game = new TetrisGame();
	assert.equal(game.delay, 500);
	game.lines = 10;
	assert.equal(game.delay, 460);
	game.lines = 1000;
	assert.equal(game.delay, 100);
});

test("the game ends when a new piece has no room, and restart clears it", () => {
	const game = new TetrisGame();
	for (let i = 0; i < 200 && !game.over; i++) game.drop();
	assert.ok(game.over);
	assert.equal(game.move(1), false);
	assert.equal(game.down(), false);
	game.restart();
	assert.equal(game.over, false);
	assert.equal(game.score, 0);
	assert.ok(game.board.flat().every(cell => cell === false));
});

test("random play never overlaps, leaves the board or repeats a piece", () => {
	let seed = 1;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let round = 0; round < 200; round++) {
		const game = new TetrisGame(random);
		while (!game.over) {
			const previous = game.piece.name;
			const action = Math.floor(random() * 5);
			let landed = false;
			if (action === 0) game.move(-1);
			else if (action === 1) game.move(1);
			else if (action === 2) game.rotate();
			else landed = !game.down();
			if (landed) assert.notEqual(game.piece.name, previous);
			assert.ok(game.over || game.fits(game.piece));
			assert.ok(game.board.length === BOARDLENGTH && game.board.every(r => r.length === BOARDWIDTH));
		}
	}
});
