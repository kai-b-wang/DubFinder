export function describePath(path, sceneMap) {
    const steps = [];
    for (let i = 0; i < path.length - 1; i++) {
        const link = sceneMap[path[i]].links.find((l) => l.to === path[i + 1]);
        steps.push(`Go ${link.direction} to ${sceneMap[path[i + 1]].label}`);
    }
    return steps;
}
