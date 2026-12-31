/*
	Author: Robert Vaughan
	Desc: JS for personal site

	Simples
*/

const WHITE = "#FFFFFF";
const BLACK = "#000000";

// What each key does. "repeat" lets it keep going while held down.
const TETRIS_ACTIONS = {
	"a": { run: game => game.move(-1), repeat: true },
	"d": { run: game => game.move(1), repeat: true },
	"s": { run: game => game.down(), repeat: true },
	"w": { run: game => game.rotate() },
	"spacebar": { run: game => game.drop() }
};

let tetris = null;
let tetrisTimer = null;
let tetrisPaused = false;
let tetrisClearing = false;

// Milliseconds to wait for the line clearing animation in style.css
const CLEARTIME = 450;

window.onload = () => {
	const keys = ['a', 'w', 'd', 's'];
	const space = 'spacebar';

	document.getElementById("about-btn")
		.addEventListener("click", _ => {
			document.getElementById("about").classList.toggle("active");
			document.getElementById("home").classList.toggle("inactive");
		});

	document.getElementById("home-btn")
		.addEventListener("click", e => {
			goHome(e);
		});

	document.getElementById("tetris-home-btn")
		.addEventListener("click", e => {
			pauseTetris(true);
			goHome(e);
		});

	document.getElementById("tetris-pause-btn")
		.addEventListener("click", _ => pauseTetris(!tetrisPaused));

	document.getElementById("tetris-reset-btn")
		.addEventListener("click", restartTetris);

	document.getElementById("tetris-message-btn")
		.addEventListener("click", _ => tetris.over ? restartTetris() : pauseTetris(false));

	// Pause when the player switches tab or app
	document.addEventListener("visibilitychange", _ => {
		if (document.hidden && tetrisIsOpen()) {
			pauseTetris(true);
		}
	});

	Object.keys(TETRIS_ACTIONS).forEach(setUpTouchKey);

	document.getElementById("tetris-btn")
		.addEventListener("click", _ => {
			document.getElementById("tetris").classList.add("active");
			document.getElementById("home").classList.add("inactive");
			document.getElementById("tetris-btn").blur();

			openTetris();
		});

	window.addEventListener("keydown", function(e) {
		if (tetrisIsOpen() && !e.ctrlKey && !e.metaKey && !e.altKey) {
			const key = e.key == " " ? space : e.key.toLowerCase();

			// Stops space from also pressing a focused button
			if (key == space) {
				e.preventDefault();
			}

			if (key == "p" && !e.repeat) {
				pauseTetris(!tetrisPaused);
			}

			if (key == "r" && !e.repeat) {
				restartTetris();
			}

			if (TETRIS_ACTIONS[key] && (!e.repeat || TETRIS_ACTIONS[key].repeat)) {
				playTetris(key);
			}
		}

		if (keys.includes(e.key.toLowerCase())) {
			changeKeyColor(e.key.toLowerCase(), WHITE, BLACK);
		}
		else if (e.key == " ") {
			changeKeyColor(space, WHITE, BLACK);
		}
	});

	window.addEventListener("keyup", function(e){
		if (tetrisIsOpen() && e.key == " ") {
			e.preventDefault();
		}

		if (keys.includes(e.key.toLowerCase())) {
			changeKeyColor(e.key.toLowerCase(), BLACK, WHITE);
		}
		else if (e.key == " ") {
			changeKeyColor(space, BLACK, WHITE);
		}
	});
}

function renderTetrisBoard() {
	// Vanilla js
	const rootDiv = document.getElementById("tetris-svg");

	for (let y = 0; y < BOARDLENGTH; y++) {
		for (let x = 0; x < BOARDWIDTH; x++) {
			const newCell = document.createElement("div");
			newCell.id = "tc" + y + "" + x + "";
			newCell.classList.add("tetris-cell");
			rootDiv.appendChild(newCell);
		}
	}
}

function tetrisIsOpen() {
	return document.getElementById("tetris").classList.contains("active");
}

function openTetris() {
	if (!tetris) {
		renderTetrisBoard();
		tetris = new TetrisGame();
	}

	refreshTetris();
}

function playTetris(key) {
	if (tetrisPaused || tetrisClearing || tetris.over) {
		return;
	}

	TETRIS_ACTIONS[key].run(tetris);
	showTetrisMove();
}

function pauseTetris(paused) {
	if (tetris && !tetris.over) {
		tetrisPaused = paused;
		refreshTetris();
	}
}

function restartTetris() {
	tetrisPaused = false;
	tetris.restart();
	refreshTetris();
}

// Draws the current state and restarts the clock, ending any animation
function refreshTetris() {
	clearTimeout(tetrisTimer);
	tetrisClearing = false;
	tetris.cleared = null;
	drawTetris();

	if (!tetrisPaused && !tetris.over) {
		tetrisTimer = setTimeout(() => {
			tetris.down();

			if (!showTetrisMove()) {
				refreshTetris();
			}
		}, tetris.delay);
	}
}

// Draws the result of a move. Returns true if lines are being cleared,
// in which case the game waits for the animation to finish.
function showTetrisMove() {
	if (!tetris.cleared) {
		drawTetris();
		return false;
	}

	const { rows, board } = tetris.cleared;
	tetrisClearing = true;
	drawTetrisCells((x, y) => board[y][x], rows);

	clearTimeout(tetrisTimer);
	tetrisTimer = setTimeout(refreshTetris, CLEARTIME);
	return true;
}

function drawTetrisCells(isFilled, clearingRows = []) {
	for (let y = 0; y < BOARDLENGTH; y++) {
		for (let x = 0; x < BOARDWIDTH; x++) {
			const cell = document.getElementById("tc" + y + "" + x);
			cell.classList.toggle("filled", isFilled(x, y));
			cell.classList.toggle("clearing", clearingRows.includes(y));
		}
	}
}

function drawTetris() {
	drawTetrisCells((x, y) => tetris.filledAt(x, y));

	document.getElementById("tetris-points").textContent = tetris.score;
	document.getElementById("tetris-multiplier").textContent = tetris.multiplier;
	document.getElementById("tetris-lines").textContent = tetris.lines;
	document.getElementById("tetris-level").textContent = tetris.level;

	document.getElementById("tetris-message").hidden = !tetris.over && !tetrisPaused;
	document.getElementById("tetris-message-text").textContent = tetris.over ? "GAME OVER" : "PAUSED";
	document.getElementById("tetris-message-btn").textContent = tetris.over ? "Play again" : "Resume";
	document.getElementById("tetris-pause-text").textContent = tetrisPaused ? "Resume" : "Pause";
	document.getElementById("tetris-pause-btn").disabled = tetris.over;
}

// Lets an on-screen key be tapped, or held down to repeat
function setUpTouchKey(key) {
	const button = document.getElementById(key + "-key");
	let repeatTimer = null;

	const release = () => {
		clearTimeout(repeatTimer);
		changeKeyColor(key, BLACK, WHITE);
	};

	const repeat = () => {
		playTetris(key);
		repeatTimer = setTimeout(repeat, 70);
	};

	button.addEventListener("pointerdown", _ => {
		clearTimeout(repeatTimer);
		changeKeyColor(key, WHITE, BLACK);
		playTetris(key);

		if (TETRIS_ACTIONS[key].repeat) {
			repeatTimer = setTimeout(repeat, 220);
		}
	});

	["pointerup", "pointercancel", "pointerleave"].forEach(name => button.addEventListener(name, release));

	// A long press would otherwise open the browser's menu
	button.addEventListener("contextmenu", e => e.preventDefault());
}

function changeKeyColor(key, color, textColor) {
	document.getElementById(key + "-key").style.background = color;
	document.getElementById(key + "-key").style.color = textColor;
}

function goHome(event) {
	document.getElementById("home").classList.remove("inactive");
	document.getElementById(event.target.parentNode.parentNode.id).classList.remove("active");
}

function newWindow(address) {
	// I do not like this constant but it keeps it neat
	const win = window.open(address, "_blank");
	win ? win.focus() : window.location = address;
}