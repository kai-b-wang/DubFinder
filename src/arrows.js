// Degrees to rotate each arrow on the floor (0 = straight ahead)
const ANGLES = { forward: 0, right: 90, back: 180, left: -90 };

const LABELS = {
    forward: "Go forward",
    back: "Go back",
    left: "Go left",
    right: "Go right",
    turn: "Turn around",
};

const CHEVRON = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M32 2L62 30L52 38L32 20L12 38L2 30Z"/></svg>';
const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1L6 6.5L12 12V8A5 5 0 1 1 7 13H4A8 8 0 1 0 12 5Z"/></svg>';

// Draws one button per link, lying on the floor like Google Street View.
// If a link has x and y (percent of the image), the arrow is placed there instead.
// getLabel(sceneId) gives the name shown when hovering.
export function renderArrows(links, onNavigate, getLabel) {
    const container = document.getElementById("arrows");
    container.innerHTML = "";

    const floor = document.createElement("div");
    floor.className = "floor";
    container.appendChild(floor);

    links.forEach((link) => {
        const btn = document.createElement("button");
        btn.className = "arrow " + link.direction;
        btn.dataset.to = link.to;
        btn.innerHTML = link.direction === "turn" ? TURN : CHEVRON;
        btn.style.setProperty("--angle", (ANGLES[link.direction] || 0) + "deg");

        const label = `${LABELS[link.direction] || "Go"}: ${getLabel(link.to)}`;
        btn.setAttribute("aria-label", label);
        btn.title = label;

        const custom = typeof link.x === "number" && typeof link.y === "number";
        if (custom) {
            btn.classList.add("custom");
            btn.style.left = link.x + "%";
            btn.style.top = link.y + "%";
        }

        btn.addEventListener("click", () => onNavigate(link.to));
        (custom ? container : floor).appendChild(btn);
    });
}

export function highlightNextArrow(targetSceneId) {
    const buttons = document.querySelectorAll("#arrows button.arrow");
    buttons.forEach((btn) => {
        btn.classList.toggle("route-next", Boolean(targetSceneId) && btn.dataset.to === targetSceneId);
    });
}
