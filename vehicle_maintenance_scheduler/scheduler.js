const Log = require("../logging_middleware/logger");

function toNonNegativeInteger(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return 0;
    }

    return Math.floor(parsed);
}

async function knapsack(tasks, maxHours, context = {}) {
    const capacity = toNonNegativeInteger(maxHours);
    const normalizedTasks = Array.isArray(tasks)
        ? tasks.map((task) => ({
            TaskID: task.TaskID ?? task.taskID ?? task.id ?? task.ID ?? null,
            Duration: toNonNegativeInteger(task.Duration ?? task.duration),
            Impact: Number(task.Impact ?? task.impact ?? 0) || 0
        })).filter((task) => task.Duration > 0)
        : [];

    const depotLabel = context.depotId ?? context.depotID ?? context.depotIndex ?? "unknown";

    await Log("backend", "info", "service", `Algorithm start for depot ${depotLabel} with capacity ${capacity}`);

    if (capacity === 0 || normalizedTasks.length === 0) {
        await Log("backend", "info", "service", `Algorithm result for depot ${depotLabel}: 0`);
        return { maxImpact: 0, selectedTasks: [] };
    }

    const n = normalizedTasks.length;
    const dp = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(0));
    const keep = Array.from({ length: n + 1 }, () => Array(capacity + 1).fill(false));

    for (let i = 1; i <= n; i += 1) {
        const { Duration, Impact } = normalizedTasks[i - 1];

        for (let currentHours = 0; currentHours <= capacity; currentHours += 1) {
            const excludeCurrent = dp[i - 1][currentHours];

            if (Duration <= currentHours) {
                const includeCurrent = Impact + dp[i - 1][currentHours - Duration];
                if (includeCurrent > excludeCurrent) {
                    dp[i][currentHours] = includeCurrent;
                    keep[i][currentHours] = true;
                    continue;
                }
            }

            dp[i][currentHours] = excludeCurrent;
        }
    }

    const selectedTasks = [];
    let remainingHours = capacity;

    for (let i = n; i >= 1; i -= 1) {
        if (keep[i][remainingHours]) {
            const task = normalizedTasks[i - 1];
            selectedTasks.push(task.TaskID);
            remainingHours -= task.Duration;
        }
    }

    selectedTasks.reverse();

    const maxImpact = dp[n][capacity];
    await Log("backend", "info", "service", `Algorithm result for depot ${depotLabel}: ${maxImpact}`);

    return { maxImpact, selectedTasks };
}

module.exports = knapsack;