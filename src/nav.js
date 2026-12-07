// Google Maps-style turn-by-turn navigation banner for DubFinder.

const DIRECTION_ICONS = {
    forward: "↑",
    left: "←",
    right: "→",
    back: "↓",
    turn: "↺",
    arrived: "✓",
};

let stepsExpanded = false;

export function resetStepsExpanded() {
    stepsExpanded = false;
}

/**
 * Render the active route banner in #nav-banner.
 * Pass null to hide the banner.
 */
export function renderNavBanner(state, handlers = {}) {
    const banner = document.getElementById("nav-banner");
    if (!banner) return;

    if (!state) {
        banner.hidden = true;
        banner.innerHTML = "";
        return;
    }

    const {
        destLabel,
        startLabel,
        isCustomStart,
        path,
        steps,
        progressIndex,
        isWalking,
        arrived,
        onPath,
    } = state;

    banner.hidden = false;
    banner.innerHTML = "";

    const totalSteps = steps.length;
    const remaining = onPath ? Math.max(0, totalSteps - progressIndex) : totalSteps;
    const currentStep = onPath && !arrived ? steps[progressIndex] : null;

    // Top bar: destination + step counter + clear button
    const header = document.createElement("div");
    header.className = "nav-header";

    const titleWrap = document.createElement("div");
    titleWrap.className = "nav-title-wrap";

    const destEl = document.createElement("div");
    destEl.className = "nav-dest";
    destEl.textContent = `To: ${destLabel}`;
    titleWrap.appendChild(destEl);

    if (isCustomStart && startLabel) {
        const subEl = document.createElement("div");
        subEl.className = "nav-sub";
        subEl.textContent = `From: ${startLabel}`;
        titleWrap.appendChild(subEl);
    }

    header.appendChild(titleWrap);

    const meta = document.createElement("div");
    meta.className = "nav-meta";

    const badge = document.createElement("span");
    badge.className = "nav-badge" + (arrived ? " arrived" : "");
    badge.textContent = arrived
        ? "Arrived"
        : remaining === 1
            ? "1 step left"
            : `${remaining} steps left`;
    meta.appendChild(badge);

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "nav-clear";
    clearBtn.setAttribute("aria-label", "Clear route");
    clearBtn.title = "Clear route";
    clearBtn.textContent = "×";
    clearBtn.addEventListener("click", () => handlers.onClear && handlers.onClear());
    meta.appendChild(clearBtn);

    header.appendChild(meta);
    banner.appendChild(header);

    // Primary instruction row
    const body = document.createElement("div");
    body.className = "nav-current" + (arrived ? " arrived" : "");

    const icon = document.createElement("span");
    icon.className = "nav-icon";
    icon.setAttribute("aria-hidden", "true");
    if (arrived) {
        icon.textContent = DIRECTION_ICONS.arrived;
    } else if (currentStep) {
        icon.textContent = DIRECTION_ICONS[currentStep.direction] || "↑";
    } else {
        icon.textContent = "•";
    }
    body.appendChild(icon);

    const instr = document.createElement("div");
    instr.className = "nav-instruction";
    if (arrived) {
        instr.textContent = `You've arrived at ${destLabel}!`;
    } else if (currentStep) {
        instr.textContent = currentStep.instruction;
    } else if (!onPath && path && path.length > 0) {
        instr.textContent = `Planned route from ${startLabel || "start"} (${totalSteps} steps).`;
    } else {
        instr.textContent = "No route found between these locations.";
    }
    body.appendChild(instr);
    banner.appendChild(body);

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "nav-actions";

    if (!arrived && steps.length > 0) {
        const walkBtn = document.createElement("button");
        walkBtn.type = "button";
        walkBtn.className = "nav-btn primary" + (isWalking ? " walking" : "");
        walkBtn.textContent = isWalking ? "Pause walk" : "Auto-walk";
        walkBtn.addEventListener("click", () => handlers.onToggleWalk && handlers.onToggleWalk());
        actions.appendChild(walkBtn);
    }

    if (!onPath && isCustomStart && path && path.length > 0) {
        const jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "nav-btn";
        jumpBtn.textContent = "Jump to start";
        jumpBtn.addEventListener("click", () => handlers.onJumpStart && handlers.onJumpStart());
        actions.appendChild(jumpBtn);
    }

    if (steps.length > 0) {
        const stepsBtn = document.createElement("button");
        stepsBtn.type = "button";
        stepsBtn.className = "nav-btn";
        stepsBtn.textContent = stepsExpanded ? "Hide steps" : `Steps (${steps.length})`;
        stepsBtn.addEventListener("click", () => {
            stepsExpanded = !stepsExpanded;
            renderNavBanner(state, handlers);
        });
        actions.appendChild(stepsBtn);
    }

    banner.appendChild(actions);

    // Collapsible turn-by-turn steps list
    if (stepsExpanded && steps.length > 0) {
        const list = document.createElement("ol");
        list.className = "nav-steps-list";

        steps.forEach((step, idx) => {
            const li = document.createElement("li");
            li.className = "nav-step-item";
            if (onPath) {
                if (idx < progressIndex) li.classList.add("done");
                else if (idx === progressIndex && !arrived) li.classList.add("current");
            }

            const dirIcon = document.createElement("span");
            dirIcon.className = "step-dir";
            dirIcon.textContent = DIRECTION_ICONS[step.direction] || "↑";
            li.appendChild(dirIcon);

            const text = document.createElement("span");
            text.className = "step-text";
            text.textContent = step.instruction;
            li.appendChild(text);

            li.title = `Jump to ${step.toLabel}`;
            li.addEventListener("click", () => handlers.onJumpToStep && handlers.onJumpToStep(step.toId));
            list.appendChild(li);
        });

        banner.appendChild(list);
    }
}
