const HOME_PATH = new URL(".", window.location.href).pathname;
const TETRIS_PATH = HOME_PATH + "tetris";

const homePage = document.getElementById("home");
const aboutPage = document.getElementById("about");
const tetrisPage = new TetrisPage();

function showHome() {
	aboutPage.classList.remove("active");
	tetrisPage.close();
	homePage.classList.remove("inactive");
}

function showAbout() {
	homePage.classList.add("inactive");
	aboutPage.classList.add("active");
}

function showTetris() {
	homePage.classList.add("inactive");
	aboutPage.classList.remove("active");
	document.activeElement.blur();
	tetrisPage.open();
}

function canChangeAddress() {
	return window.location.protocol !== "file:";
}

function addAddress(path) {
	if (canChangeAddress()) {
		history.pushState(null, "", path);
	}
}

function replaceAddress(path) {
	if (canChangeAddress()) {
		history.replaceState(null, "", path);
	}
}

function showPageForAddress() {
	const pathWithoutTrailingSlash = window.location.pathname.replace(/\/$/, "");

	if (pathWithoutTrailingSlash === TETRIS_PATH) {
		showTetris();
	}
	else {
		showHome();
	}
}

function openTetrisFromDirectLink() {
	const requestedPage = new URLSearchParams(window.location.search).get("page");

	if (requestedPage === "tetris") {
		replaceAddress(TETRIS_PATH);
		showTetris();
	}
}

function newWindow(address) {
	const openedWindow = window.open(address, "_blank");

	if (openedWindow) {
		openedWindow.focus();
	}
	else {
		window.location = address;
	}
}

document.getElementById("about-btn").addEventListener("click", showAbout);
document.getElementById("home-btn").addEventListener("click", showHome);

document.getElementById("tetris-btn").addEventListener("click", () => {
	addAddress(TETRIS_PATH);
	showTetris();
});

document.getElementById("tetris-home-btn").addEventListener("click", () => {
	addAddress(HOME_PATH);
	showHome();
});

window.addEventListener("popstate", showPageForAddress);

openTetrisFromDirectLink();
