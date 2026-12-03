// Small floor map in the corner. Each scene's position comes from
// "map": { x, y, heading } in scenes.json, in pixels of the original UW floor plan.
// heading is degrees clockwise from "up" on the map (which is east).
const VIEW_BOX = "20 59 430 283"; // the part of the plan shown in data/mgh-floor1.png
const SVG_NS = "http://www.w3.org/2000/svg";

let positions = {};
let marker = null;
let heading = 0;

function el(name, attrs, parent) {
    const node = document.createElementNS(SVG_NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    parent.appendChild(node);
    return node;
}

export function initMinimap(scenes) {
    const svg = document.getElementById("minimap-overlay");
    svg.setAttribute("viewBox", VIEW_BOX);
    svg.innerHTML = "";
    positions = {};

    scenes.forEach((s) => {
        if (!s.map) return;
        positions[s.id] = s.map;
        el("circle", { class: "stop", cx: s.map.x, cy: s.map.y, r: 2.5 }, svg);
    });

    marker = el("g", { class: "marker" }, svg);
    el("path", { class: "cone", d: "M0 0L-19 -36A41 41 0 0 1 19 -36Z" }, marker);
    el("circle", { class: "you", r: 7 }, marker);

    document.addEventListener("scenechange", (e) => moveMarker(e.detail.id));
}

function moveMarker(id) {
    const pos = positions[id];
    marker.style.display = pos ? "" : "none";
    if (!pos) return;
    // Turn the short way round (e.g. 270 -> 0 is +90, not -270)
    heading += ((((pos.heading - heading) % 360) + 540) % 360) - 180;
    marker.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${heading}deg)`;
}
