// Loads the two owners and the trackers that existed before the portal
// (guide Appendix A, active Registry trackers on 20 Nov 2026). Safe to run again.
import pg from "pg";

try { process.loadEnvFile(); } catch {}

const trackers: [name: string, sheetId: string, owner: string][] = [
  ["Land Filling and Landscaping", "1U_iSHSeLGB8F7cBdZ1k80p_9jenkPCBv91ea55My64o", "deepak"],
  ["HPSEB – ACSS Dog", "1_Yt-fLbQe4VyVVuBXeYjcGucjVNSk11zuN44JKTuWGw", "deepak"],
  ["Powergrid HTLS Execution", "1YTX3nH6QYCe8B2TNm7mxGxPKGaDcfGaolwk0xd9Sxao", "deepak"],
  ["Kharagpur Armoring Machine", "1Tcydq0w_C35IiLJgd2RyqiGM3kzhx6kGndHno9VRSJA", "deepak"],
  ["Kharagpur Drum Storage Cage", "1gdGL6EyRxwMEH_vsffEFro1eByzE4yZP82EWYyXzI34", "deepak"],
  ["DT-9 Installation", "1BZTdG_k4pyCALkbPxSw44Mewtc8AWwcB8XzXgQHSXu0", "deepak"],
  ["Ageing Oven Foundation", "12sJVnXemXspJthe31S_YoatB7hUxEKzYrM6yFiq5O3g", "deepak"],
  ["CCV Line Building", "1fH7tO6RNUlNsraVkMd5z3sPUEh-LzeY8e6n9QQYLDN8", "deepak"],
  ["Cable Armouring Machine #1", "1pBON_-D0C-dkubvf3u4vy9_xQ8QZk9-Y6ARIXBBhidA", "deepak"],
  ["Aluminium Strip Line", "1qw7mYuz_i1CH1eeIZ3pZFtwxa6T4rEg1CP5iDMbCLqc", "deepak"],
  ["Plant To-Do List", "1DLYtBHylfmYzi3ws9DcX1FfYbGUprbJSke7lOYQNRsM", "deepak"],
  ["Office To Do", "1ppRzR_spdeBDc-PKRAjxWkMuJmLuO_Q1sCkdSp9OOhI", "deepak"],
  ["Kharagpur Expansion – Capacity Enhancement", "1Z4slaGeYNXHO0glHS5lZZvkIzJuZLKemWgB5myIfvPo", "deepak"],
  ["LCC Order – Raw Material & Execution", "1NaxcIKF0ICP0hW9a__hm89OjvA5S9L5ym3bmC-XuEVw", "deepak"],
  ["HTLS Production Planning – Devesh Sir", "1k8Q7cF7crs9I6bF6jKLH4jmU6WO9JCiF7hqn3_AJYCU", "debesh"],
  ["Hero Project Purchase – Devesh Sir", "1LAzR4l5_wUVvZifqP0nthWEeZPyEIsegVpSKN2hDURw", "debesh"],
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(
    `insert into "Owner" (id, name) values ('deepak', 'Deepak Goel'), ('debesh', 'Debesh Goel') on conflict do nothing`,
  );
  for (const [name, sheetId, owner] of trackers) {
    await client.query(
      `insert into "Tracker" (name, "sheetUrl", "ownerId") values ($1, $2, $3) on conflict do nothing`,
      [name, "https://docs.google.com/spreadsheets/d/" + sheetId, owner],
    );
  }
  console.log("Seeded 2 owners and", trackers.length, "trackers");
} finally {
  await client.end();
}
