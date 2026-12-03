const SYMBOLS = { forward: "↑", back: "↓", left: "←", right: "→", turn: "↻" };

const LABELS = {
    forward: "Go forward",
    back: "Go back",
    left: "Go left",
    right: "Go right",
    turn: "Turn around",
};

// Draws one button per link. If a link has x and y (percent of the image),
// the arrow is placed there. Otherwise it uses the default spot for its direction.
export function renderArrows(links, onNavigate) {
    const container = document.getElementById("arrows");
    container.innerHTML = "";

    links.forEach((link) => {
        const btn = document.createElement("button");
        btn.className = "arrow " + link.direction;
        btn.textContent = SYMBOLS[link.direction] || "•";
        btn.setAttribute("aria-label", LABELS[link.direction] || "Go");
        btn.title = LABELS[link.direction] || "";

        if (typeof link.x === "number" && typeof link.y === "number") {
            btn.classList.add("custom");
            btn.style.left = link.x + "%";
            btn.style.top = link.y + "%";
        }

        btn.addEventListener("click", () => onNavigate(link.to));
        container.appendChild(btn);
    });
}
