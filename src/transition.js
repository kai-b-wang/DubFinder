// Street View style movement between two photos. The old photo moves the way
// you are heading while the new one settles into place on top of it.
const DURATION_MS = 700;

// Forward/back keep every photo at scale 1 or more, so its edges never show.
// How each photo moves. "out" = where the old photo ends, "in" = where the new one starts.
const MOVES = {
    forward: { out: "scale(1.9)", in: "scale(1)" },
    back: { out: "scale(1)", in: "scale(1.6)" },
    left: { out: "translateX(45%) scale(1.15)", in: "translateX(-45%) scale(1.15)" },
    right: { out: "translateX(-45%) scale(1.15)", in: "translateX(45%) scale(1.15)" },
    turn: { out: "translateX(-70%) scale(1.15)", in: "translateX(70%) scale(1.15)" },
};

// Animates oldImg out and newImg in. Resolves when finished or cancelled.
export function playTransition(oldImg, newImg, link) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = reduced ? null : MOVES[link && link.direction];

    // Zoom towards the arrow that was clicked, if it has its own position
    const hasSpot = link && typeof link.x === "number" && typeof link.y === "number";
    oldImg.style.transformOrigin = hasSpot ? `${link.x}% ${link.y}%` : "50% 55%";
    newImg.style.transformOrigin = "50% 55%";

    const timing = { duration: move ? DURATION_MS : 250, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "both" };
    const from = move ? move.in : "none";
    const to = move ? move.out : "none";
    const blur = move ? "blur(6px)" : "blur(0px)";

    const animations = [
        oldImg.animate(
            [{ transform: "none", filter: "blur(0px)" }, { transform: to, filter: blur }],
            timing
        ),
        newImg.animate(
            [
                { transform: from, filter: blur, opacity: 0 },
                { opacity: 1, offset: 0.65 },
                { transform: "none", filter: "blur(0px)", opacity: 1 },
            ],
            timing
        ),
    ];
    return Promise.allSettled(animations.map((a) => a.finished)).then(() =>
        animations.forEach((a) => a.cancel())
    );
}
