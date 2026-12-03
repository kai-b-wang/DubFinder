import { showScene, getCurrentSceneId, initViewer } from "./viewer.js";
import { findPath } from "./pathfinding.js";
import { buildRoomMenu, setActiveRoom } from "./menu.js";
import { initMinimap } from "./minimap.js";
import { findDestination } from "./ask.js";   // <-- NEW

const STEP_DELAY_MS = 1100;   // longer than the photo transition
let walkId = 0;       // incremented to cancel an in-progress walk
let sceneMap = {};    // id -> scene, passed to findPath

async function init() {
    let data;
    try {
        const res = await fetch("../data/scenes.json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        data = await res.json();
    } catch (err) {
        console.error("Could not load scenes.json:", err);
        setStatus("Could not load map data", 0);
        return;
    }

    data.scenes.forEach((s) => (sceneMap[s.id] = s));

    buildRoomMenu(data.scenes, goToRoom);
    initViewer(data.scenes);
    initMinimap(data.scenes);

    // ---- NEW: "Where do you want to go?" box ----
    const askBox = document.getElementById("ask-box");
    askBox.addEventListener("keydown", async (e) => {
        if (e.key !== "Enter" || !askBox.value.trim()) return;
        setStatus("Thinking...");
        const dest = await findDestination(askBox.value, data.scenes);
        if (!dest) {
            setStatus("Couldn't find that place. Try a room number or name.", 2500);
            return;
        }
        goToRoom(dest.label, dest.id);
    });
    // ---- end NEW ----

    // Keep the menu highlight in sync whenever the scene changes
    document.addEventListener("scenechange", (e) => setActiveRoom(e.detail.id));

    // The first scene in scenes.json is the starting point
    const startId = data.scenes[0].id;
    showScene(startId);
    setActiveRoom(startId);
}

// Click a room -> walk the BFS path scene by scene
async function goToRoom(room, targetSceneId) {
    const myWalk = ++walkId;    // cancels any walk already in progress
    const startId = getCurrentSceneId();
    console.log("start:", startId, "target:", targetSceneId, "known scenes:", Object.keys(sceneMap));

    if (startId === targetSceneId) {
        setStatus(`You're already at ${room}`, 1500);
        return;
    }

    const path = findPath(startId, targetSceneId, sceneMap);
    if (!path || path.length < 2) {
        setStatus(`No route found to ${room}`, 2500);
        return;
    }

    setStatus(`Heading to ${room}...`);

    for (let i = 1; i < path.length; i++) {
        await sleep(STEP_DELAY_MS);

        // Stop if a newer walk started or the user clicked an arrow themselves
        if (myWalk !== walkId || getCurrentSceneId() !== path[i - 1]) {
            setStatus("", 0);
            return;
        }
        showScene(path[i]);
    }

    setStatus(`You've arrived at ${room}`, 2000);
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

let statusTimer;
function setStatus(text, hideAfterMs) {
    const el = document.getElementById("status");
    clearTimeout(statusTimer);
    el.textContent = text;
    el.hidden = !text;
    if (text && hideAfterMs) {
        statusTimer = setTimeout(() => (el.hidden = true), hideAfterMs);
    }
}

init();
