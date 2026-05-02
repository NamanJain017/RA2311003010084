const axios = require("axios");

const LOG_API = process.env.LOG_API || "http://20.207.122.201/evaluation-service/logs";
const ACCESS_TOKEN = (process.env.LOG_ACCESS_TOKEN || process.env.ACCESS_TOKEN || "").trim();

if (!ACCESS_TOKEN) {
    throw new Error("Missing log access token. Set LOG_ACCESS_TOKEN or ACCESS_TOKEN in the environment.");
}

async function Log(stack, level, packageName, message) {
    try {
        const response = await axios.post(
            LOG_API,
            {
                stack: stack,
                level: level,
                package: packageName,
                message: message
            },
            {
                headers: {
                    Authorization: `Bearer ${ACCESS_TOKEN}`,
                    "Content-Type": "application/json"
                }
            }
        );

        console.log("Log sent:", response.data);
    } catch (error) {
        console.error("Logging failed:", error.response?.data || error.message);
    }
}

module.exports = Log;