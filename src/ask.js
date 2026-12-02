// Matches free text to a destination scene using words in labels and rooms.
export function matchDestination(query, scenes) {
    const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    let best = null, bestScore = 0;
    for (const s of scenes) {
        const text = (s.label + " " + (s.rooms || []).join(" ") + " " + (s.keywords || []).join(" ")).toLowerCase();
        const score = words.filter((w) => text.includes(w)).length;
        if (score > bestScore) { best = s; bestScore = score; }
    }
    return best; // null if nothing matched
}

// Matches free text to a destination scene using words in labels and rooms.
export function matchDestination(query, scenes) {
    const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    let best = null, bestScore = 0;
    for (const s of scenes) {
        const text = (s.label + " " + (s.rooms || []).join(" ") + " " + (s.keywords || []).join(" ")).toLowerCase();
        const score = words.filter((w) => text.includes(w)).length;
        if (score > bestScore) { best = s; bestScore = score; }
    }
    return best; // null if nothing matched
}

// Asks the AI (through your own proxy) to pick a destination id.
export async function askAI(query, scenes) {
    const list = scenes.map((s) => `${s.id}: ${s.label} (rooms: ${(s.rooms || []).join(", ")})`).join("\n");
    const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            system: "Pick the single best destination for the user's request. Reply with only one id from the list, or NONE.",
            user: `Destinations:\n${list}\n\nRequest: ${query}`,
        }),
    });
    if (!res.ok) throw new Error("AI request failed: " + res.status);
    const { text } = await res.json();
    return scenes.find((s) => s.id === text.trim()) || null; // reject anything not in the list
}

// Tries the AI first, then falls back to fuzzy matching.
export async function findDestination(query, scenes) {
    try {
        const hit = await askAI(query, scenes);
        if (hit) return hit;
    } catch (err) {
        console.warn("AI unavailable, using fuzzy match:", err.message);
    }
    return matchDestination(query, scenes);
}
