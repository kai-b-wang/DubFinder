// Builds the From/To route controls, searchable place list, and active/destination highlights.

export const CURRENT_LOCATION = "__current__";

let items = []; // { name, sub, searchText, sceneId, group, el }
let sectionEls = []; // { group, el }
let currentOptionEl = null;

// Numbered rooms get "Suite" in front; named places show as-is.
export function displayName(room) {
    return /^\d/.test(String(room)) ? "Suite " + room : String(room);
}

// Collect searchable destination entries: rooms first, then named landmarks.
function collectDestinations(scenes) {
    const rooms = [];
    const landmarks = [];

    scenes.forEach((scene) => {
        const sceneRooms = scene.rooms || [];
        const keywords = scene.keywords || [];
        if (sceneRooms.length > 0) {
            sceneRooms.forEach((room) => {
                const name = displayName(room);
                const sub = scene.label !== name ? scene.label : "";
                rooms.push({
                    name,
                    sub,
                    roomRaw: String(room),
                    sceneId: scene.id,
                    group: "rooms",
                    searchText: [room, name, scene.label, ...keywords].join(" ").toLowerCase(),
                });
            });
        } else if (keywords.length > 0 && scene.id !== "commons-se") {
            landmarks.push({
                name: scene.label,
                sub: "",
                roomRaw: scene.label,
                sceneId: scene.id,
                group: "landmarks",
                searchText: [scene.label, ...keywords].join(" ").toLowerCase(),
            });
        }
    });

    rooms.sort((a, b) => a.roomRaw.localeCompare(b.roomRaw, undefined, { numeric: true }));
    landmarks.sort((a, b) => a.name.localeCompare(b.name));
    return { rooms, landmarks };
}

function populateFromSelect(scenes, onChangeFrom) {
    const select = document.getElementById("from-select");
    const resetBtn = document.getElementById("from-reset");
    select.innerHTML = "";

    currentOptionEl = document.createElement("option");
    currentOptionEl.value = CURRENT_LOCATION;
    currentOptionEl.textContent = "Current location";
    select.appendChild(currentOptionEl);

    const featured = [];
    const hallways = [];
    scenes.forEach((s) => {
        if ((s.rooms && s.rooms.length > 0) || (s.keywords && s.keywords.length > 0)) {
            featured.push(s);
        } else {
            hallways.push(s);
        }
    });

    const addGroup = (label, list) => {
        if (!list.length) return;
        const group = document.createElement("optgroup");
        group.label = label;
        list.forEach((s) => {
            const opt = document.createElement("option");
            opt.value = s.id;
            opt.textContent = s.label;
            group.appendChild(opt);
        });
        select.appendChild(group);
    };

    addGroup("Rooms & Landmarks", featured);
    addGroup("Hallway Stops", hallways);

    select.addEventListener("change", () => {
        resetBtn.hidden = select.value === CURRENT_LOCATION;
        if (onChangeFrom) onChangeFrom(select.value);
    });

    resetBtn.addEventListener("click", () => {
        select.value = CURRENT_LOCATION;
        resetBtn.hidden = true;
        if (onChangeFrom) onChangeFrom(CURRENT_LOCATION);
    });
}

// onSelect(label, sceneId) traces a route to the chosen destination.
// onFreeText(text) is called on Enter when no item in the list matches.
export function buildRoomMenu(scenes, onSelect, onFreeText, onChangeFrom) {
    const list = document.getElementById("room-list");
    const search = document.getElementById("room-search");
    const noResults = document.getElementById("no-results");

    populateFromSelect(scenes, onChangeFrom);

    list.innerHTML = "";
    items = [];
    sectionEls = [];

    const { rooms, landmarks } = collectDestinations(scenes);

    const appendSection = (groupKey, title, entries) => {
        if (!entries.length) return;
        const header = document.createElement("li");
        header.className = "menu-section";
        header.textContent = title;
        list.appendChild(header);
        sectionEls.push({ group: groupKey, el: header });

        entries.forEach((entry) => {
            const li = document.createElement("li");
            li.className = "menu-item";
            li.dataset.sceneId = entry.sceneId;
            li.tabIndex = 0;

            const titleSpan = document.createElement("span");
            titleSpan.className = "item-title";
            titleSpan.textContent = entry.name;
            li.appendChild(titleSpan);

            if (entry.sub) {
                const subSpan = document.createElement("span");
                subSpan.className = "item-sub";
                subSpan.textContent = entry.sub;
                li.appendChild(subSpan);
            }

            li.addEventListener("click", () => onSelect(entry.name, entry.sceneId));
            li.addEventListener("keydown", (e) => {
                if (e.key === "Enter") onSelect(entry.name, entry.sceneId);
            });

            list.appendChild(li);
            items.push({ ...entry, el: li });
        });
    };

    appendSection("rooms", "Rooms & Suites", rooms);
    appendSection("landmarks", "Entrances & Landmarks", landmarks);

    // Search filter
    search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        const visibleGroups = new Set();
        let visible = 0;

        items.forEach((item) => {
            const match = !q || item.searchText.includes(q);
            item.el.hidden = !match;
            if (match) {
                visible++;
                visibleGroups.add(item.group);
            }
        });

        sectionEls.forEach(({ group, el }) => {
            el.hidden = !visibleGroups.has(group);
        });
        noResults.hidden = visible > 0;
    });

    // Enter goes to the first visible match, or searches all places via ask.js
    search.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !search.value.trim()) return;
        const first = items.find((i) => !i.el.hidden);
        if (first) onSelect(first.name, first.sceneId);
        else if (onFreeText) onFreeText(search.value);
    });
}

// Highlight whichever place(s) are in the current scene and update Current label
export function setActiveRoom(sceneId, sceneLabel) {
    items.forEach(({ sceneId: id, el }) => {
        el.classList.toggle("active", id === sceneId);
    });
    if (currentOptionEl) {
        currentOptionEl.textContent = sceneLabel ? `Current: ${sceneLabel}` : "Current location";
    }
}

export function setSelectedDestination(sceneId) {
    items.forEach(({ sceneId: id, el }) => {
        el.classList.toggle("destination", Boolean(sceneId) && id === sceneId);
    });
}

export function setFromLocation(value) {
    const select = document.getElementById("from-select");
    const resetBtn = document.getElementById("from-reset");
    if (!select) return;
    select.value = value || CURRENT_LOCATION;
    if (resetBtn) resetBtn.hidden = select.value === CURRENT_LOCATION;
}

export function getFromLocation() {
    const select = document.getElementById("from-select");
    return select ? select.value : CURRENT_LOCATION;
}
