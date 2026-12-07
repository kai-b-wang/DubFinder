import { showScene, getCurrentSceneId, initViewer } from "./viewer.js";
import { findPath } from "./pathfinding.js";
import { buildRouteSteps } from "./steps.js";
import {
    CURRENT_LOCATION,
    buildRoomMenu,
    setActiveRoom,
    setSelectedDestination,
    setFromLocation,
} from "./menu.js";
import { initMinimap, setMinimapRoute } from "./minimap.js";
import { highlightNextArrow } from "./arrows.js";
import { renderNavBanner, resetStepsExpanded } from "./nav.js";
import { findDestination } from "./ask.js";

const STEP_DELAY_MS = 950;   // longer than the photo transition
let sceneMap = {};           // id -> scene, passed to findPath
let expectedWalkTarget = null;

const route = {
    destId: null,
    destLabel: "",
    fromMode: CURRENT_LOCATION,
    path: null,
    steps: [],
    isWalking: false,
    walkToken: 0,
};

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

    buildRoomMenu(
        data.scenes,
        selectDestination,
        (text) => askWhere(text, data.scenes),
        onChangeFrom
    );
    initViewer(data.scenes);
    initMinimap(data.scenes, {
        onJumpToScene: jumpToScene,
        onRouteToScene: selectDestination,
        onSetStartScene: (sceneId) => {
            setFromLocation(sceneId);
            onChangeFrom(sceneId);
        },
    });

    // Keep sidebar, minimap route, arrows, and nav banner synced on scene changes
    document.addEventListener("scenechange", (e) => onSceneChange(e.detail.id));

    // The first scene in scenes.json is the starting point
    const startId = data.scenes[0].id;
    showScene(startId);
}

function onSceneChange(sceneId) {
    const scene = sceneMap[sceneId];
    setActiveRoom(sceneId, scene?.label);

    if (route.isWalking && sceneId !== expectedWalkTarget) {
        cancelWalk();
    }

    if (!route.destId) {
        highlightNextArrow(null);
        return;
    }

    // Reroute automatically if tracking current location and user stepped off path
    if (route.fromMode === CURRENT_LOCATION) {
        const idx = route.path ? route.path.indexOf(sceneId) : -1;
        if (idx === -1) {
            const newPath = findPath(sceneId, route.destId, sceneMap);
            route.path = newPath;
            route.steps = buildRouteSteps(newPath, sceneMap);
        }
    }

    syncRouteUI();
}

// Free text that matches no item in the sidebar list, e.g. "bathroom"
async function askWhere(text, scenes) {
    setStatus("Thinking...");
    const dest = await findDestination(text, scenes);
    if (!dest) {
        setStatus("Couldn't find that place. Try a room number or name.", 2500);
        return;
    }
    setStatus("", 0);
    selectDestination(dest.label, dest.id);
}

function onChangeFrom(fromValue) {
    cancelWalk();
    route.fromMode = fromValue || CURRENT_LOCATION;

    if (route.destId) {
        traceRoute(route.destLabel, route.destId);
    } else if (route.fromMode !== CURRENT_LOCATION) {
        const label = sceneMap[route.fromMode]?.label || route.fromMode;
        setStatus(`Start set to ${label}. Pick a destination to trace route.`, 2500);
    }
}

function selectDestination(label, targetSceneId) {
    cancelWalk();
    resetStepsExpanded();
    traceRoute(label, targetSceneId);
}

function traceRoute(label, targetSceneId) {
    const startId = route.fromMode === CURRENT_LOCATION ? getCurrentSceneId() : route.fromMode;
    const path = findPath(startId, targetSceneId, sceneMap);

    if (!path) {
        setStatus(`No route found to ${label}`, 2500);
        return;
    }

    route.destId = targetSceneId;
    route.destLabel = label;
    route.path = path;
    route.steps = buildRouteSteps(path, sceneMap);

    syncRouteUI();

    if (startId === targetSceneId) {
        setStatus(`You're already at ${label}`, 1800);
    } else {
        setStatus(`Route traced to ${label}`, 1800);
    }
}

function clearRoute() {
    cancelWalk();
    resetStepsExpanded();
    route.destId = null;
    route.destLabel = "";
    route.path = null;
    route.steps = [];
    syncRouteUI();
}

function jumpToScene(sceneId) {
    if (!sceneMap[sceneId]) return;
    cancelWalk();
    showScene(sceneId);
}

function cancelWalk() {
    route.isWalking = false;
    route.walkToken++;
    expectedWalkTarget = null;
}

async function toggleAutoWalk() {
    if (route.isWalking) {
        cancelWalk();
        setStatus("Auto-walk paused", 1500);
        syncRouteUI();
        return;
    }
    if (!route.destId) return;

    // If planning from a custom start and not currently on the route, jump to start first
    if (route.fromMode !== CURRENT_LOCATION) {
        const currentId = getCurrentSceneId();
        const onCurrentPath = route.path && route.path.includes(currentId);
        if (!onCurrentPath && sceneMap[route.fromMode]) {
            expectedWalkTarget = route.fromMode;
            showScene(route.fromMode);
            expectedWalkTarget = null;
        }
    }

    const currentId = getCurrentSceneId();
    if (currentId === route.destId) {
        syncRouteUI();
        setStatus(`You've arrived at ${route.destLabel}`, 1800);
        return;
    }

    let startIdx = route.path ? route.path.indexOf(currentId) : -1;
    if (startIdx === -1) {
        route.path = findPath(currentId, route.destId, sceneMap);
        route.steps = buildRouteSteps(route.path, sceneMap);
        startIdx = 0;
    }

    if (!route.path || route.path.length < 2) {
        setStatus(`No route found to ${route.destLabel}`, 2500);
        return;
    }

    route.isWalking = true;
    const myWalk = ++route.walkToken;
    syncRouteUI();

    for (let i = startIdx + 1; i < route.path.length; i++) {
        await sleep(STEP_DELAY_MS);
        if (myWalk !== route.walkToken || !route.isWalking) return;

        const nextId = route.path[i];
        expectedWalkTarget = nextId;
        showScene(nextId);
        expectedWalkTarget = null;
    }

    if (myWalk === route.walkToken) {
        route.isWalking = false;
        syncRouteUI();
        setStatus(`You've arrived at ${route.destLabel}`, 2200);
    }
}

function syncRouteUI() {
    if (!route.destId) {
        setSelectedDestination(null);
        setMinimapRoute(null);
        highlightNextArrow(null);
        renderNavBanner(null);
        return;
    }

    const currentId = getCurrentSceneId();
    const idx = route.path ? route.path.indexOf(currentId) : -1;
    const onPath = idx !== -1;
    const arrived = onPath && currentId === route.destId;
    const progressIndex = onPath ? idx : 0;
    const nextSceneId = onPath && !arrived ? route.path[idx + 1] : null;
    const startId = route.fromMode === CURRENT_LOCATION ? currentId : route.fromMode;

    setSelectedDestination(route.destId);
    setMinimapRoute(route.path, progressIndex);
    highlightNextArrow(nextSceneId);

    renderNavBanner(
        {
            destLabel: route.destLabel,
            startLabel: sceneMap[startId]?.label || startId,
            isCustomStart: route.fromMode !== CURRENT_LOCATION,
            path: route.path,
            steps: route.steps,
            progressIndex,
            isWalking: route.isWalking,
            arrived,
            onPath,
        },
        {
            onClear: clearRoute,
            onToggleWalk: toggleAutoWalk,
            onJumpStart: () => jumpToScene(startId),
            onJumpToStep: jumpToScene,
        }
    );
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
