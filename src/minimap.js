// Small floor map in the corner. Each scene's position comes from
// "map": { x, y, heading } in scenes.json, in the SVG's own coordinates.
// heading is degrees clockwise from "up" on the map (which is east).
const VIEW_BOX = "20 50 500 290"; // must match data/mgh-floor1.svg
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
        el("circle", { class: "stop", cx: s.map.x, cy: s.map.y, r: 4 }, svg);
    });

    marker = el("g", { class: "marker" }, svg);
    el("path", { class: "cone", d: "M0 0L-19 -36A41 41 0 0 1 19 -36Z" }, marker);
    el("circle", { class: "you", r: 9 }, marker);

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
