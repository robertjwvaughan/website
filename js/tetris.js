/*
	Author: Robert Vaughan
	Desc: Tetris rules, with no drawing code. Ported from my Processing version.

	Every piece is a tree of squares. The first square is the pivot, and each
	other square hangs off a parent in one direction (L, U, R or D). Rotating
	turns every direction clockwise, so no rotation is hard-coded per piece.
*/

const BOARDLENGTH = 20;
const BOARDWIDTH = 10;

const OFFSETS = { L: [-1, 0], U: [0, -1], R: [1, 0], D: [0, 1] };
const CLOCKWISE = { L: "U", U: "R", R: "D", D: "L" };

// start: where the pivot appears, as [x, y]
// links: [index of parent square, direction from parent]. Parents come first.
const SHAPES = {
	S: { start: [4, 1], links: [[0, "U"], [0, "L"], [1, "R"]] },
	J: { start: [4, 0], links: [[0, "L"], [0, "R"], [2, "D"]] },
	I: { start: [4, 0], links: [[0, "L"], [0, "R"], [2, "R"]] },
	Z: { start: [4, 1], links: [[0, "U"], [0, "R"], [1, "L"]] },
	L: { start: [4, 0], links: [[0, "L"], [0, "R"], [1, "D"]] },
	T: { start: [4, 0], links: [[0, "L"], [0, "R"], [0, "D"]] },
	O: { start: [4, 0], links: [[0, "R"], [0, "D"], [2, "R"]], fixed: true }
};

const LINE_POINTS = [0, 100, 300, 500, 800];

// Walks the tree from the pivot and returns the [x, y] of all four squares
function squaresOf(piece) {
	const squares = [[piece.x, piece.y]];

	for (const [parent, direction] of piece.links) {
		const [x, y] = squares[parent];
		const [dx, dy] = OFFSETS[direction];
		squares.push([x + dx, y + dy]);
	}

	return squares;
}

class TetrisGame {
	constructor(random = Math.random) {
		this.random = random;
		this.restart();
	}

	restart() {
		// Each cell is true when a landed square fills it
		this.board = Array.from({ length: BOARDLENGTH }, () => Array(BOARDWIDTH).fill(false));
		// The last lines cleared, for the page to animate: { rows, board before clearing }
		this.cleared = null;
		this.score = 0;
		this.multiplier = 1.25;
		this.lines = 0;
		this.over = false;
		this.piece = null;
		this.spawn();
	}

	get level() {
		return Math.floor(this.lines / 10) + 1;
	}

	// Milliseconds between automatic drops
	get delay() {
		return Math.max(100, 500 - (this.level - 1) * 40);
	}

	// Picks any shape except the one just played
	spawn() {
		const previous = this.piece && this.piece.name;
		const names = Object.keys(SHAPES).filter(name => name !== previous);
		const name = names[Math.floor(this.random() * names.length)];
		const { start, links, fixed } = SHAPES[name];

		this.piece = { name, links, fixed, x: start[0], y: start[1] };
		this.over = !this.fits(this.piece);
	}

	// The one collision rule: every square must be on the board and on a free cell
	fits(piece) {
		return squaresOf(piece).every(([x, y]) =>
			x >= 0 && x < BOARDWIDTH && y >= 0 && y < BOARDLENGTH && !this.board[y][x]);
	}

	// Moves to the new position only if it is allowed
	attempt(piece) {
		if (this.over || !this.fits(piece)) {
			return false;
		}

		this.piece = piece;
		return true;
	}

	move(dx) {
		return this.attempt({ ...this.piece, x: this.piece.x + dx });
	}

	rotate() {
		if (this.piece.fixed) {
			return false;
		}

		const turned = {
			...this.piece,
			links: this.piece.links.map(([parent, direction]) => [parent, CLOCKWISE[direction]])
		};

		// Push the piece back inside if turning took it over an edge
		const squares = squaresOf(turned);
		const xs = squares.map(([x]) => x);
		const ys = squares.map(([, y]) => y);
		turned.x += Math.max(0, -Math.min(...xs)) - Math.max(0, Math.max(...xs) - (BOARDWIDTH - 1));
		turned.y += Math.max(0, -Math.min(...ys)) - Math.max(0, Math.max(...ys) - (BOARDLENGTH - 1));

		return this.attempt(turned);
	}

	// Moves down one row, or locks the piece if it has landed
	down() {
		if (this.over) {
			return false;
		}

		if (this.attempt({ ...this.piece, y: this.piece.y + 1 })) {
			return true;
		}

		this.lock();
		return false;
	}

	drop() {
		while (this.down());
	}

	lock() {
		for (const [x, y] of squaresOf(this.piece)) {
			this.board[y][x] = true;
		}

		const remaining = this.board.filter(row => row.includes(false));
		const cleared = BOARDLENGTH - remaining.length;
		const empty = Array.from({ length: cleared }, () => Array(BOARDWIDTH).fill(false));

		if (cleared > 0) {
			const rows = [...this.board.keys()].filter(y => !this.board[y].includes(false));
			this.cleared = { rows, board: this.board };
		}

		this.board = [...empty, ...remaining];
		this.score += Math.floor((10 + LINE_POINTS[cleared]) * this.multiplier);
		this.lines += cleared;

		if (cleared === 4) {
			this.multiplier += 0.25;
		}

		this.spawn();
	}

	// Whether a position is filled, including by the falling piece
	filledAt(x, y) {
		return this.board[y][x] || squaresOf(this.piece).some(([px, py]) => px === x && py === y);
	}
}

// Lets the tests load this file in Node. Browsers skip it.
if (typeof module !== "undefined") {
	module.exports = { TetrisGame, SHAPES, squaresOf, BOARDLENGTH, BOARDWIDTH };
}
