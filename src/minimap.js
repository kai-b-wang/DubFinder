// Interactive floor map in the corner with Google Maps-style route tracing.
// Each scene's position comes from "map": { x, y, heading } in scenes.json,
// in pixels of the original UW floor plan. heading is degrees clockwise from "up" (east).
const VIEW_BOX = "20 59 430 283"; // the part of the plan shown in data/mgh-floor1.png
const SVG_NS = "http://www.w3.org/2000/svg";

const ICON_EXPAND = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5v2H5v3H3zm9-5h5v5h-2V5h-3V3zM5 12v3h3v2H3v-5h2zm10 3v-3h2v5h-5v-2h3z"/></svg>';
const ICON_COLLAPSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3v5H3V6h3V3h2zm4 0h2v3h3v2h-5V3zM3 12h5v5H6v-3H3v-2zm9 5v-5h5v2h-3v3h-2z"/></svg>';

let positions = {};
let sceneLookup = {};
let stopNodes = {};
let routeLayer = null;
let marker = null;
let heading = 0;
let selectedStopId = null;
let callbacks = {};
let lastRouteKey = "";

function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    parent.appendChild(node);
    return node;
}

export function initMinimap(scenes, options = {}) {
    callbacks = options;
    const svg = document.getElementById("minimap-overlay");
    svg.setAttribute("viewBox", VIEW_BOX);
    svg.innerHTML = "";
    positions = {};
    sceneLookup = {};
    stopNodes = {};
    selectedStopId = null;
    lastRouteKey = "";

    const stopsLayer = el("g", { class: "stops-layer" }, svg);
    routeLayer = el("g", { class: "route-layer" }, svg);

    scenes.forEach((s) => {
        sceneLookup[s.id] = s;
        if (!s.map) return;
        positions[s.id] = s.map;

        const group = el("g", { class: "stop-node", "data-scene-id": s.id }, stopsLayer);
        const title = el("title", {}, group);
        title.textContent = s.label;

        el("circle", { class: "stop-hit", cx: s.map.x, cy: s.map.y, r: 7 }, group);
        el("circle", { class: "stop", cx: s.map.x, cy: s.map.y, r: 2.8 }, group);

        group.addEventListener("click", (e) => {
            e.stopPropagation();
            selectStop(s.id);
        });
        group.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            clearStopSelection();
            if (callbacks.onJumpToScene) callbacks.onJumpToScene(s.id);
        });

        stopNodes[s.id] = group;
    });

    marker = el("g", { class: "marker" }, svg);
    el("path", { class: "cone", d: "M0 0L-19 -36A41 41 0 0 1 19 -36Z" }, marker);
    el("circle", { class: "you", r: 7 }, marker);

    initExpandToggle();
    document.addEventListener("scenechange", (e) => moveMarker(e.detail.id));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            clearStopSelection();
            setMinimapExpanded(false);
        }
    });
}

function initExpandToggle() {
    const minimap = document.getElementById("minimap");
    const toggle = document.getElementById("minimap-toggle");
    if (!minimap || !toggle) return;

    const syncIcon = () => {
        const expanded = minimap.classList.contains("expanded");
        toggle.innerHTML = expanded ? ICON_COLLAPSE : ICON_EXPAND;
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.setAttribute("aria-label", expanded ? "Collapse minimap" : "Expand minimap");
        toggle.title = expanded ? "Collapse minimap" : "Expand minimap";
    };

    toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        setMinimapExpanded(!minimap.classList.contains("expanded"));
    });

    syncIcon();
}

export function setMinimapExpanded(expanded) {
    const minimap = document.getElementById("minimap");
    const toggle = document.getElementById("minimap-toggle");
    if (!minimap || !toggle) return;
    minimap.classList.toggle("expanded", expanded);
    toggle.innerHTML = expanded ? ICON_COLLAPSE : ICON_EXPAND;
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "Collapse minimap" : "Expand minimap");
    toggle.title = expanded ? "Collapse minimap" : "Expand minimap";
}

function selectStop(sceneId) {
    const scene = sceneLookup[sceneId];
    const bar = document.getElementById("minimap-stop-bar");
    if (!scene || !bar) return;

    if (selectedStopId && stopNodes[selectedStopId]) {
        stopNodes[selectedStopId].classList.remove("selected");
    }
    selectedStopId = sceneId;
    if (stopNodes[sceneId]) stopNodes[sceneId].classList.add("selected");

    bar.innerHTML = "";
    bar.hidden = false;

    const name = document.createElement("span");
    name.className = "stop-bar-name";
    name.textContent = scene.label;
    bar.appendChild(name);

    const actions = document.createElement("div");
    actions.className = "stop-bar-actions";

    const addBtn = (text, cls, handler) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = cls;
        btn.textContent = text;
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            handler();
            clearStopSelection();
        });
        actions.appendChild(btn);
    };

    addBtn("Jump", "stop-btn", () => callbacks.onJumpToScene && callbacks.onJumpToScene(sceneId));
    addBtn("Route here", "stop-btn primary", () => callbacks.onRouteToScene && callbacks.onRouteToScene(scene.label, sceneId));
    addBtn("Start here", "stop-btn", () => callbacks.onSetStartScene && callbacks.onSetStartScene(sceneId));

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "stop-btn close";
    closeBtn.setAttribute("aria-label", "Dismiss");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        clearStopSelection();
    });
    actions.appendChild(closeBtn);

    bar.appendChild(actions);
}

export function clearStopSelection() {
    if (selectedStopId && stopNodes[selectedStopId]) {
        stopNodes[selectedStopId].classList.remove("selected");
    }
    selectedStopId = null;
    const bar = document.getElementById("minimap-stop-bar");
    if (bar) {
        bar.hidden = true;
        bar.innerHTML = "";
    }
}

/**
 * Render or update the Google Maps-style traced path on the minimap.
 * @param {string[] | null} path - Ordered list of scene IDs from start to destination.
 * @param {number} progressIndex - Index in `path` the user has reached so far.
 */
export function setMinimapRoute(path, progressIndex = 0) {
    if (!routeLayer) return;
    routeLayer.innerHTML = "";

    Object.values(stopNodes).forEach((node) => node.classList.remove("on-route"));

    if (!Array.isArray(path) || path.length === 0) {
        lastRouteKey = "";
        return;
    }

    const pts = path
        .map((id) => ({ id, pos: positions[id] }))
        .filter((item) => Boolean(item.pos));

    if (pts.length === 0) return;

    pts.forEach(({ id }) => {
        if (stopNodes[id]) stopNodes[id].classList.add("on-route");
    });

    const routeKey = path.join(">");
    const isNewRoute = routeKey !== lastRouteKey;
    lastRouteKey = routeKey;

    const idx = Math.max(0, Math.min(progressIndex, pts.length - 1));
    const toPointsAttr = (slice) => slice.map((p) => `${p.pos.x},${p.pos.y}`).join(" ");

    // Completed portion fades behind the user
    if (idx > 0) {
        el("polyline", {
            class: "route-completed",
            points: toPointsAttr(pts.slice(0, idx + 1)),
        }, routeLayer);
    }

    // Remaining route to destination
    if (idx < pts.length - 1) {
        const remainingAttr = toPointsAttr(pts.slice(idx));
        el("polyline", { class: "route-casing", points: remainingAttr }, routeLayer);
        const line = el("polyline", { class: "route-line", points: remainingAttr }, routeLayer);
        el("polyline", { class: "route-flow", points: remainingAttr }, routeLayer);

        if (isNewRoute) {
            const len = typeof line.getTotalLength === "function" ? line.getTotalLength() : 0;
            if (len > 0) {
                line.style.strokeDasharray = `${len}`;
                line.style.strokeDashoffset = `${len}`;
                requestAnimationFrame(() => {
                    line.style.transition = "stroke-dashoffset 0.55s ease-out";
                    line.style.strokeDashoffset = "0";
                });
            }
        }
    }

    // Start marker
    const start = pts[0].pos;
    el("circle", { class: "route-start", cx: start.x, cy: start.y, r: 4.5 }, routeLayer);

    // Destination teardrop pin
    const dest = pts[pts.length - 1].pos;
    el("circle", { class: "route-dest-pulse", cx: dest.x, cy: dest.y, r: 10 }, routeLayer);
    const pin = el("g", {
        class: "route-dest",
        transform: `translate(${dest.x}, ${dest.y})`,
    }, routeLayer);
    el("path", {
        class: "pin-body",
        d: "M0 0 C-5.5 -7.5 -9 -12 -9 -16.5 A9 9 0 1 1 9 -16.5 C9 -12 5.5 -7.5 0 0 Z",
    }, pin);
    el("circle", { class: "pin-dot", cx: 0, cy: -16.5, r: 3.3 }, pin);
}

function moveMarker(id) {
    const pos = positions[id];
    marker.style.display = pos ? "" : "none";
    if (!pos) return;
    // Turn the short way round (e.g. 270 -> 0 is +90, not -270)
    heading += ((((pos.heading - heading) % 360) + 540) % 360) - 180;
    marker.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${heading}deg)`;
}
