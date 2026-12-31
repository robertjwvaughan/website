const HOME_PATH = new URL(".", window.location.href).pathname;
const ABOUT_PATH = HOME_PATH + "about";
const TETRIS_PATH = HOME_PATH + "tetris";
const CV_PATH = HOME_PATH + "cv.pdf";

const homePage = document.getElementById("home");
const aboutPage = document.getElementById("about");
const tetrisPage = new TetrisPage();

function showHome() {
	aboutPage.classList.remove("active");
	tetrisPage.close();
	homePage.classList.remove("inactive");
}

function showAbout() {
	tetrisPage.close();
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
	else if (pathWithoutTrailingSlash === ABOUT_PATH) {
		showAbout();
	}
	else {
		showHome();
	}
}

function openPageFromDirectLink() {
	const requestedPage = new URLSearchParams(window.location.search).get("page");

	if (requestedPage === "tetris") {
		replaceAddress(TETRIS_PATH);
		showTetris();
	}

	if (requestedPage === "about") {
		replaceAddress(ABOUT_PATH);
		showAbout();
	}
}

document.getElementById("about-btn").addEventListener("click", () => {
	addAddress(ABOUT_PATH);
	showAbout();
});

document.getElementById("home-btn").addEventListener("click", () => {
	addAddress(HOME_PATH);
	showHome();
});

document.getElementById("cv-btn").addEventListener("click", () => {
	window.open(CV_PATH, "_blank", "noopener");
});

document.getElementById("tetris-btn").addEventListener("click", () => {
	addAddress(TETRIS_PATH);
	showTetris();
});

document.getElementById("tetris-home-btn").addEventListener("click", () => {
	addAddress(HOME_PATH);
	showHome();
});

window.addEventListener("popstate", showPageForAddress);

openPageFromDirectLink();
