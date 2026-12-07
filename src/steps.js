const DIRECTION_PHRASES = {
    forward: "Go straight to",
    left: "Turn left toward",
    right: "Turn right toward",
    back: "Head back to",
    turn: "Turn around toward",
};

/**
 * Build structured turn-by-turn navigation steps for a scene path.
 * Each step represents moving from path[i] to path[i + 1].
 */
export function buildRouteSteps(path, sceneMap) {
    if (!Array.isArray(path) || path.length < 2) return [];
    const steps = [];
    for (let i = 0; i < path.length - 1; i++) {
        const fromScene = sceneMap[path[i]];
        const toScene = sceneMap[path[i + 1]];
        const link = (fromScene?.links || []).find((l) => l.to === path[i + 1]);
        const direction = link?.direction || "forward";
        const toLabel = toScene?.label || path[i + 1];
        const phrase = DIRECTION_PHRASES[direction] || "Head to";
        steps.push({
            index: i,
            fromId: path[i],
            toId: path[i + 1],
            direction,
            toLabel,
            instruction: `${phrase} ${toLabel}`,
        });
    }
    return steps;
}

export function describePath(path, sceneMap) {
    return buildRouteSteps(path, sceneMap).map((s) => s.instruction);
}
