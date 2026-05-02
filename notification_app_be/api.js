require("dotenv").config();
const axios = require("axios");

const BASE_URL = "http://20.207.122.201/evaluation-service";
const ACCESS_TOKEN = (process.env.ACCESS_TOKEN || "").trim();

if (!ACCESS_TOKEN) {
  throw new Error("Missing ACCESS_TOKEN in notification_app_be/.env");
}

const headers = {
  Authorization: `Bearer ${ACCESS_TOKEN}`
};

async function getNotifications() {
  const res = await axios.get(`${BASE_URL}/notifications`, { headers });
  // defensive parsing
  return res.data.notifications || res.data.data || [];
}

module.exports = { getNotifications };