require("dotenv").config();
const { getNotifications } = require("./api");
const { topN } = require("./priority");
const Log = require("../logging_middleware/logger");

async function main() {
  try {
    await Log("backend", "info", "controller", "Fetch notifications start");

    const notifications = await getNotifications();

    await Log("backend", "info", "service", `Fetched ${notifications.length} notifications`);

    const N = 5;

    await Log("backend", "info", "service", "Computing top-N");

    const result = topN(notifications, N);

    await Log("backend", "info", "service", "Top-N computed successfully");

    console.log(`\nTop ${N} Notifications:\n`);
    console.table(result.map(n => ({
      id: n.id,
      type: n.type,
      message: n.message,
      createdAt: n.createdAt
    })));

  } catch (err) {
    await Log("backend", "error", "service", err.message);
    console.error(err);
  }
}

main();