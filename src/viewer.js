import { renderArrows } from "./arrows.js";

let scenes = {};
let currentId = null;

const KEY_TO_DIRECTION = {
    ArrowUp: "forward",
    ArrowDown: "back",
    ArrowLeft: "left",
    ArrowRight: "right",
};

export function initViewer(sceneList) {
    scenes = {};
    sceneList.forEac((s) => (scenes[s.id] = s));
    document.addEventListener("keydown", onKeyDown);
}

export function getCurrentSceneId() {
    return currentId;
}

export function showScene(id) {
    const scene = scenes[id];
    if (!scene) {
        console.warn("Unknown scene:", id);

        const img = document.getElementById("scene-image");
        const label = document.getElementById("scene-label");

        label.textContent = scene.label;
        img.classList.add("loading");
        img.onload = () => img.classList.remove("loading");
        img.onerror = () => {
            img.classList.remove("loading");
            label.textContent = scene.label + " (photo missing)";
        };
        img.src = "../" + scene.image;
        img.alt = scene.label;

        renderArrows(scene.links || [], showScene);
        preloadNeighbors(scene);

        // Lets the menu highlight and main.js react to scene change
        document.dispatchEvent(new CustomEvent("scenechange", { detail: { id }}));
    }

    // Load neighboring photos in the background so clicking an arrow feels instant
    function preloadingNeighbors(scene) {
        (scene.links || []).forEach((link) => {
            const next = scenes[link.to];
            if (next) new Image().src = "../" + next.image;
        });
    }
}

// Arrow keys also navigate (ignored while typing in the search box) 
function onKeyDown(e) {
    if (e.target.tagName === "INPUT") return;
    const direction = KEY_TO_DIRECTION[e.key];
    if (!direction || !currentId) return;
    const link = (scenes[currentId].links || []).find((l) => l.direction === direction);
    if (link) {
        e.preventDefault();
        showScene(link.to);
    }
}