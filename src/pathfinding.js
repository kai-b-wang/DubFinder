// BFS over the scene graph. Returns an array of scene ids that includes
// the start (e.g. ["entrance", "commons", "hall-171"]), or null if unreachable.

export function findPath(fromId, toId, scenes) {
    if (!scenes[fromId] || !scenes[toId]) return null;
    if (fromId === toId) return [fromId];

    const cameFrom = { [fromId]: null };
    const queue = [fromId];

    while (queue.length > 0) {
        const current = queue.shift();
        for (const link of scenes[current].links || []) {
            if (!(link.to in cameFrom) && scenes[link.to]) {
                cameFrom[link.to] = current;
                if (link.to === toId) return buildPath(cameFrom, toId);
                queue.push(link.to);
            }
        }
    }
    return null;
}

function buildPath(cameFrom, toId) {
    const path = [];
    for (let id = toId; id !== null; id = cameFrom[id]) path.push(id);
    return path.reverse();
}