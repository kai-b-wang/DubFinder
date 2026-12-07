// Shortest path on the scene graph using floor-plan Euclidean distance
// (falls back to unit hop cost when map coordinates are missing).
function edgeCost(fromScene, toScene) {
    if (fromScene?.map && toScene?.map) {
        const dx = toScene.map.x - fromScene.map.x;
        const dy = toScene.map.y - fromScene.map.y;
        return Math.hypot(dx, dy) || 1;
    }
    return 1;
}

export function findPath(fromId, toId, scenes) {
    if (!scenes[fromId] || !scenes[toId]) return null;
    if (fromId === toId) return [fromId];

    const dist = { [fromId]: 0 };
    const cameFrom = { [fromId]: null };
    const visited = new Set();
    const queue = [fromId];

    while (queue.length > 0) {
        // Small graph (~35 scenes): linear min-extract keeps zero dependencies
        let bestIdx = 0;
        for (let i = 1; i < queue.length; i++) {
            if (dist[queue[i]] < dist[queue[bestIdx]]) bestIdx = i;
        }
        const current = queue.splice(bestIdx, 1)[0];
        if (visited.has(current)) continue;
        visited.add(current);

        if (current === toId) {
            const path = [];
            for (let id = toId; id !== null; id = cameFrom[id]) path.push(id);
            return path.reverse();
        }

        const currentScene = scenes[current];
        for (const link of currentScene.links || []) {
            const nextId = link.to;
            if (!scenes[nextId] || visited.has(nextId)) continue;
            const nextDist = dist[current] + edgeCost(currentScene, scenes[nextId]);
            if (dist[nextId] === undefined || nextDist < dist[nextId]) {
                dist[nextId] = nextDist;
                cameFrom[nextId] = current;
                queue.push(nextId);
            }
        }
    }
    return null;
}
