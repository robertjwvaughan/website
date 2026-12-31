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

// Other keyboard keys that do the same thing
const KEY_NAMES = {
	" ": "spacebar",
	"arrowleft": "a",
	"arrowright": "d",
	"arrowdown": "s",
	"arrowup": "w"
};

// The site's own folder, so addresses also work when it isn't at the domain root
const HOMEPATH = new URL(".", window.location.href).pathname;
const TETRISPATH = HOMEPATH + "tetris";

let tetris = null;
let tetrisTimer = null;
let tetrisPaused = false;
let tetrisClearing = false;

// Milliseconds to wait for the line clearing animation in style.css
const CLEARTIME = 450;

window.onload = () => {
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
			setAddress(HOMEPATH);
		});

	document.getElementById("tetris-pause-btn")
		.addEventListener("click", _ => pauseTetris(!tetrisPaused));

	document.getElementById("tetris-reset-btn")
		.addEventListener("click", restartTetris);

	document.getElementById("tetris-message-btn")
		.addEventListener("click", _ => tetris.over ? restartTetris() : pauseTetris(false));

	// The browser's back and forward buttons
	window.addEventListener("popstate", _ => {
		if (window.location.pathname.replace(/\/$/, "") == TETRISPATH) {
			showTetrisPage();
		}
		else if (tetrisIsOpen()) {
			pauseTetris(true);
			document.getElementById("tetris").classList.remove("active");
			document.getElementById("home").classList.remove("inactive");
		}
	});

	// Pause when the player switches tab or app
	document.addEventListener("visibilitychange", _ => {
		if (document.hidden && tetrisIsOpen()) {
			pauseTetris(true);
		}
	});

	Object.keys(TETRIS_ACTIONS).forEach(setUpTouchKey);

	document.getElementById("tetris-btn")
		.addEventListener("click", _ => {
			setAddress(TETRISPATH);
			showTetrisPage();
		});

	window.addEventListener("keydown", function(e) {
		const key = readKey(e);

		if (TETRIS_ACTIONS[key]) {
			changeKeyColor(key, WHITE, BLACK);
		}

		if (!tetrisIsOpen() || e.ctrlKey || e.metaKey || e.altKey) {
			return;
		}

		// Stops space pressing a focused button and the arrows scrolling
		if (TETRIS_ACTIONS[key]) {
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
	});

	window.addEventListener("keyup", function(e){
		const key = readKey(e);

		if (TETRIS_ACTIONS[key]) {
			changeKeyColor(key, BLACK, WHITE);

			if (tetrisIsOpen()) {
				e.preventDefault();
			}
		}
	});

	// Sent here by tetris/index.html
	if (new URLSearchParams(window.location.search).get("page") == "tetris") {
		setAddress(TETRISPATH, true);
		showTetrisPage();
	}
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

// The name of the pressed key, as used in TETRIS_ACTIONS
function readKey(event) {
	const key = event.key.toLowerCase();
	return KEY_NAMES[key] || key;
}

function tetrisIsOpen() {
	return document.getElementById("tetris").classList.contains("active");
}

function showTetrisPage() {
	document.getElementById("about").classList.remove("active");
	document.getElementById("home").classList.add("inactive");
	document.getElementById("tetris").classList.add("active");
	document.getElementById("tetris-btn").blur();

	openTetris();
}

// Changes the address bar without reloading the page
function setAddress(path, replace = false) {
	// Browsers don't allow this when the file is opened directly from disk
	if (window.location.protocol == "file:") {
		return;
	}

	if (replace) {
		history.replaceState(null, "", path);
	}
	else {
		history.pushState(null, "", path);
	}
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