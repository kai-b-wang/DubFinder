import { renderArrows } from "./arrows.js";
import { playTransition } from "./transition.js";

let scenes = {};
let currentId = null;
let photoRequest = 0;   // incremented so only the newest photo is shown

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
    // The link we are following decides which way the transition moves
    const link = currentId && (scenes[currentId].links || []).find((l) => l.to === id);
    currentId = id;

    const label = document.getElementById("scene-label");
    label.textContent = scene.label;

    if (!scene.image) label.textContent = scene.label + " (not photographed yet)";
    showPhoto(scene, link);

    renderArrows(scene.links || [], showScene, (to) => (scenes[to] ? scenes[to].label : to));
    preloadNeighbors(scene);

    document.dispatchEvent(new CustomEvent("scenechange", { detail: { id } }));
}

// Puts the scene's photo on top of the old one, then removes the old one.
// The old photo stays up until the new one has loaded, so there is no flash.
async function showPhoto(scene, link) {
    const request = ++photoRequest;
    const layer = document.getElementById("photos");

    const img = new Image();
    img.className = "scene-image";
    img.alt = scene.label;
    let loaded = false;
    if (scene.image) {
        img.src = "../" + scene.image;
        try {
            await img.decode();
            loaded = true;
        } catch {
            console.warn("Could not load photo:", img.src);
        }
    }
    if (request !== photoRequest) return;   // user already moved on

    if (!loaded) {
        if (scene.image) document.getElementById("scene-label").textContent = scene.label + " (photo missing)";
        layer.replaceChildren();
        return;
    }

    // Keep only the top photo if a previous transition is still running
    const old = layer.lastElementChild;
    layer.replaceChildren(...(old ? [old, img] : [img]));
    if (!old) return;
    old.getAnimations().forEach((a) => a.cancel());
    await playTransition(old, img, link);
    old.remove();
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
