const { getDepots, getVehicles } = require("./api");
const knapsack = require("./scheduler");
const Log = require("../logging_middleware/logger");

async function main() {
    try {
        await Log("backend", "info", "service", "Vehicle scheduler request started");

        const depots = await getDepots();
        const vehicles = await getVehicles();

        await Log("backend", "info", "service", "Starting depot optimization loop");

        for (let index = 0; index < depots.length; index += 1) {
            const depot = depots[index];
            const depotId = depot.ID ?? depot.DepotID ?? depot.DepotId ?? depot.id ?? index + 1;
            const capacity = Number(depot.MechanicHours ?? depot.mechanicHours ?? 0);

            await Log("backend", "info", "service", `Running knapsack for depot ${depotId}`);

            const { maxImpact } = await knapsack(vehicles, capacity, { depotId });

            console.log(`Depot ${depotId} → Max Impact: ${maxImpact}`);

            await Log("backend", "info", "service", `Depot ${depotId} result generated`);
        }

        await Log("backend", "info", "service", "Vehicle scheduler completed successfully");

    } catch (err) {
        await Log("backend", "error", "service", err.message || "scheduler failed");
        process.exitCode = 1;
    }
}

main();