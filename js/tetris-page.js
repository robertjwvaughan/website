const CLEAR_ANIMATION_TIME = 450;
const HOLD_DELAY = 220;
const HOLD_INTERVAL = 70;

const CONTROLS = {
	left: { play: game => game.moveLeft(), canHold: true },
	right: { play: game => game.moveRight(), canHold: true },
	down: { play: game => game.moveDown(), canHold: true },
	rotate: { play: game => game.rotate(), canHold: false },
	drop: { play: game => game.drop(), canHold: false }
};

const KEYBOARD_CONTROLS = {
	"a": "left",
	"d": "right",
	"s": "down",
	"w": "rotate",
	" ": "drop",
	"arrowleft": "left",
	"arrowright": "right",
	"arrowdown": "down",
	"arrowup": "rotate"
};

class TetrisPage {
	constructor() {
		this.page = document.getElementById("tetris");
		this.game = new TetrisGame();
		this.timer = null;
		this.isPaused = false;
		this.isClearing = false;
		this.cells = this.createCells();

		this.listenToButtons();
		this.listenToKeyboard();
		this.pauseWhenHidden();
		Object.keys(CONTROLS).forEach(control => this.listenToControl(control));
	}

	get isOpen() {
		return this.page.classList.contains("active");
	}

	open() {
		this.page.classList.add("active");
		this.refresh();
	}

	close() {
		if (this.isOpen) {
			this.setPaused(true);
			this.page.classList.remove("active");
		}
	}

	setPaused(isPaused) {
		if (!this.game.isOver) {
			this.isPaused = isPaused;
			this.refresh();
		}
	}

	togglePaused() {
		this.setPaused(!this.isPaused);
	}

	restart() {
		this.isPaused = false;
		this.game.restart();
		this.refresh();
	}

	play(control) {
		if (this.isPaused || this.isClearing || this.game.isOver) {
			return;
		}

		CONTROLS[control].play(this.game);

		if (this.game.lastClear) {
			this.animateClear();
		}
		else {
			this.draw();
		}
	}

	refresh() {
		clearTimeout(this.timer);
		this.isClearing = false;
		this.game.lastClear = null;
		this.draw();

		if (!this.isPaused && !this.game.isOver) {
			this.timer = setTimeout(() => this.fallOneRow(), this.game.dropInterval);
		}
	}

	fallOneRow() {
		this.game.moveDown();

		if (this.game.lastClear) {
			this.animateClear();
		}
		else {
			this.refresh();
		}
	}

	animateClear() {
		const { boardBefore, isRowCleared } = this.game.lastClear;

		this.isClearing = true;
		this.drawCells((x, y) => boardBefore[y][x], y => isRowCleared[y]);

		clearTimeout(this.timer);
		this.timer = setTimeout(() => this.refresh(), CLEAR_ANIMATION_TIME);
	}

	createCells() {
		const board = document.getElementById("tetris-cells");

		return Array.from({ length: BOARD_HEIGHT }, () =>
			Array.from({ length: BOARD_WIDTH }, () => {
				const cell = document.createElement("div");
				cell.classList.add("tetris-cell");
				board.appendChild(cell);
				return cell;
			}));
	}

	drawCells(isFilled, isRowClearing) {
		this.cells.forEach((row, y) => {
			row.forEach((cell, x) => {
				cell.classList.toggle("filled", isFilled(x, y));
				cell.classList.toggle("clearing", isRowClearing(y));
			});
		});
	}

	draw() {
		this.drawCells((x, y) => this.game.isFilled(x, y), () => false);
		this.drawScore();
		this.drawMessage();
		this.drawPauseButton();
	}

	drawScore() {
		document.getElementById("tetris-points").textContent = this.game.score;
		document.getElementById("tetris-multiplier").textContent = this.game.multiplier;
		document.getElementById("tetris-lines").textContent = this.game.lines;
		document.getElementById("tetris-level").textContent = this.game.level;
	}

	drawMessage() {
		const { isOver } = this.game;

		document.getElementById("tetris-message").hidden = !isOver && !this.isPaused;
		document.getElementById("tetris-message-text").textContent = isOver ? "GAME OVER" : "PAUSED";
		document.getElementById("tetris-message-btn").textContent = isOver ? "Play again" : "Resume";
	}

	drawPauseButton() {
		document.getElementById("tetris-pause-text").textContent = this.isPaused ? "Resume" : "Pause";
		document.getElementById("tetris-pause-btn").disabled = this.game.isOver;
	}

	listenToButtons() {
		document.getElementById("tetris-pause-btn").addEventListener("click", () => this.togglePaused());
		document.getElementById("tetris-reset-btn").addEventListener("click", () => this.restart());
		document.getElementById("tetris-message-btn").addEventListener("click", () => {
			if (this.game.isOver) {
				this.restart();
			}
			else {
				this.setPaused(false);
			}
		});
	}

	listenToKeyboard() {
		window.addEventListener("keydown", event => this.handleKeyDown(event));
		window.addEventListener("keyup", event => this.handleKeyUp(event));
	}

	handleKeyDown(event) {
		const isBrowserShortcut = event.ctrlKey || event.metaKey || event.altKey;

		if (!this.isOpen || isBrowserShortcut) {
			return;
		}

		const key = event.key.toLowerCase();
		const control = KEYBOARD_CONTROLS[key];

		if (key === "p" && !event.repeat) {
			this.togglePaused();
		}

		if (key === "r" && !event.repeat) {
			this.restart();
		}

		if (control) {
			event.preventDefault();
			this.setPressed(control, true);

			if (!event.repeat || CONTROLS[control].canHold) {
				this.play(control);
			}
		}
	}

	handleKeyUp(event) {
		const control = KEYBOARD_CONTROLS[event.key.toLowerCase()];

		if (control) {
			this.setPressed(control, false);

			if (this.isOpen) {
				event.preventDefault();
			}
		}
	}

	listenToControl(control) {
		const button = this.getControlButton(control);
		let holdTimer = null;

		const playRepeatedly = () => {
			this.play(control);
			holdTimer = setTimeout(playRepeatedly, HOLD_INTERVAL);
		};

		const press = () => {
			clearTimeout(holdTimer);
			this.setPressed(control, true);
			this.play(control);

			if (CONTROLS[control].canHold) {
				holdTimer = setTimeout(playRepeatedly, HOLD_DELAY);
			}
		};

		const release = () => {
			clearTimeout(holdTimer);
			this.setPressed(control, false);
		};

		button.addEventListener("pointerdown", press);
		button.addEventListener("pointerup", release);
		button.addEventListener("pointercancel", release);
		button.addEventListener("pointerleave", release);
		button.addEventListener("contextmenu", event => event.preventDefault());
	}

	setPressed(control, isPressed) {
		this.getControlButton(control).classList.toggle("pressed", isPressed);
	}

	getControlButton(control) {
		return document.getElementById(control + "-key");
	}

	pauseWhenHidden() {
		document.addEventListener("visibilitychange", () => {
			if (document.hidden && this.isOpen) {
				this.setPaused(true);
			}
		});
	}
}
