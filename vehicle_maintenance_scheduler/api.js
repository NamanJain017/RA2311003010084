const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../notification_app_be/.env") });
const axios = require("axios");
const Log = require("../logging_middleware/logger");

const BASE_URL = "http://20.207.122.201/evaluation-service";

const TOKEN = (process.env.ACCESS_TOKEN || "").trim();

if (!TOKEN) {
    throw new Error("Missing ACCESS_TOKEN in notification_app_be/.env");
}

const headers = {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json"
};

function extractItems(payload, key) {
    if (Array.isArray(payload?.[key])) {
        return payload[key];
    }

    if (Array.isArray(payload?.data?.[key])) {
        return payload.data[key];
    }

    if (Array.isArray(payload)) {
        return payload;
    }

    return [];
}

async function getDepots() {
    await Log("backend", "info", "service", "Fetching depots");

    try {
        const res = await axios.get(`${BASE_URL}/depots`, { headers });
        const depots = extractItems(res.data, "depots");

        await Log("backend", "info", "service", `Fetched depots: ${depots.length}`);

        return depots;
    } catch (error) {
        await Log("backend", "error", "service", `Failed to fetch depots: ${error.message}`);
        throw error;
    }
}

async function getVehicles() {
    await Log("backend", "info", "service", "Fetching vehicles");

    try {
        const res = await axios.get(`${BASE_URL}/vehicles`, { headers });
        const vehicles = extractItems(res.data, "vehicles");

        await Log("backend", "info", "service", `Fetched vehicles: ${vehicles.length}`);

        return vehicles;
    } catch (error) {
        await Log("backend", "error", "service", `Failed to fetch vehicles: ${error.message}`);
        throw error;
    }
}

module.exports = { getDepots, getVehicles };