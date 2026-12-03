// Builds the room list, search filter, and active-room highlight.

let items = []; // { room, sceneId, el }

// Numbered rooms get "Suite" in front; named places show as-is.
function displayName(room) {
    return /^\d/.test(String(room)) ? "Suite " + room : String(room);
}

export function buildRoomMenu(scenes, onSelect) {
    const list = document.getElementById("room-list");
    const search = document.getElementById("room-search");
    const noResults = document.getElementById("no-results");

    list.innerHTML = "";
    items = [];

    // Flatten scenes into a list of { room, sceneId }
    const entries = [];
    scenes.forEach((scene) => {
        (scene.rooms || []).forEach((room) => {
            entries.push({ room, sceneId: scene.id });
        });
    });

    // Sort numerically so 134 comes before 171
    entries.sort((a, b) =>
        String(a.room).localeCompare(String(b.room), undefined, { numeric: true })
    );

    entries.forEach(({ room, sceneId }) => {
        const li = document.createElement("li");
        li.textContent = displayName(room);
        li.dataset.sceneId = sceneId;
        li.tabIndex = 0;
        li.addEventListener("click", () => onSelect(room, sceneId));
        li.addEventListener("keydown", (e) => {
            if (e.key === "Enter") onSelect(room, sceneId);
        });
        list.appendChild(li);
        items.push({ room: String(room), sceneId, el: li });
    });

    // Search filter
    search.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        let visible = 0;
        items.forEach(({ room, el }) => {
            const match =
                room.toLowerCase().includes(q) ||
                displayName(room).toLowerCase().includes(q);
            el.hidden = !match;
            if (match) visible++;
        });
        noResults.hidden = visible > 0;
    });

    // Enter in the search box goes to the first visible match
    search.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        const first = items.find((i) => !i.el.hidden);
        if (first) onSelect(first.room, first.sceneId);
    });
}

// Highlight whichever room(s) are in the current scene
export function setActiveRoom(sceneId) {
    items.forEach(({ sceneId: id, el }) => {
        el.classList.toggle("active", id === sceneId);
    });
}
