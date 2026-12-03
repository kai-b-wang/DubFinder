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
    sceneList.forEach((s) => (scenes[s.id] = s));
    document.addEventListener("keydown", onKeyDown);
}

export function getCurrentSceneId() {
    return currentId;
}

export function showScene(id) {
    const scene = scenes[id];
    if (!scene) {
        console.warn("Unknown scene:", id);
        return;
    }
    currentId = id;

    const img = document.getElementById("scene-image");
    const label = document.getElementById("scene-label");
    label.textContent = scene.label;

    if (scene.image) {
        img.style.visibility = "visible";
        img.onerror = () => {
            label.textContent = scene.label + " (photo missing)";
            console.warn("Could not load photo:", img.src);
        };
        img.src = "../" + scene.image;
    } else {
        img.removeAttribute("src");
        img.style.visibility = "hidden";
        label.textContent = scene.label + " (not photographed yet)";
    }
    img.alt = scene.label;

    renderArrows(scene.links || [], showScene);
    preloadNeighbors(scene);

    document.dispatchEvent(new CustomEvent("scenechange", { detail: { id } }));
}

// Load neighboring photos in the background so walking feels instant
function preloadNeighbors(scene) {
    (scene.links || []).forEach((link) => {
        const next = scenes[link.to];
        if (next && next.image) new Image().src = "../" + next.image;
    });
}

// Arrow keys move. Ignored while typing in a text box.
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
