const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, "../notification_app_be/.env") });
const Log = require("./logger");

async function runTest() {
    await Log("backend", "info", "handler", "logger test success");
}

runTest();