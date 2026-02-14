const express = require("express");
const fs = require("fs");

const app = express();
app.use(express.json());

// Simple UI for interacting with the API
app.get("/", (req, res) => {
    res.type("html").send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Time Capsule</title>
  <style>
    :root {
      --ink: #1f2933;
      --muted: #52606d;
      --line: #e4e7eb;
      --bg: #f8fafc;
      --card: #ffffff;
      --accent: #2f855a;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
      color: var(--ink);
      background: var(--bg);
      padding: 32px 16px;
    }
    .wrap {
      max-width: 720px;
      margin: 0 auto;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 20px;
      box-shadow: 0 6px 16px rgba(17, 24, 39, 0.06);
    }
    h1 {
      margin: 0 0 6px;
      font-size: 1.6rem;
    }
    p {
      margin: 0 0 18px;
      color: var(--muted);
    }
    label { display: block; margin: 12px 0 6px; font-weight: 600; }
    textarea, input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      font-size: 0.95rem;
      background: #fff;
    }
    textarea { height: 120px; resize: vertical; }
    .actions {
      display: flex;
      gap: 10px;
      margin-top: 14px;
      flex-wrap: wrap;
    }
    button {
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid var(--line);
      background: #fff;
      cursor: pointer;
    }
    button.primary {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    #status {
      margin-top: 16px;
      padding: 10px 12px;
      background: #f1f5f9;
      border-radius: 8px;
      color: var(--muted);
      border: 1px solid var(--line);
    }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Digital Time Capsule</h1>
      <p>Write a message and choose when it should open.</p>

      <label for="message">Message</label>
      <textarea id="message" placeholder="Your message..."></textarea>

      <label for="openTime">Open time</label>
      <input id="openTime" type="datetime-local" />

      <div class="actions">
        <button class="primary" id="saveBtn">Save</button>
        <button id="openBtn">Open</button>
        <button id="clearBtn">Clear</button>
      </div>

      <div id="status">Status: ready</div>
    </div>
  </div>

  <script>
    const messageEl = document.getElementById("message");
    const openTimeEl = document.getElementById("openTime");
    const statusEl = document.getElementById("status");

    const showStatus = (text) => {
      statusEl.textContent = "Status: " + text;
    };

    document.getElementById("saveBtn").addEventListener("click", async () => {
      const message = messageEl.value.trim();
      const openTimeRaw = openTimeEl.value;
      if (!message || !openTimeRaw) {
        showStatus("Please enter message and time.");
        return;
      }
      const openTime = new Date(openTimeRaw).toISOString();
      const response = await fetch("/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "", message, openTime })
      });
      const data = await response.json();
      showStatus(data.msg || data.error || "Saved");
    });

    document.getElementById("openBtn").addEventListener("click", async () => {
      const response = await fetch("/open");
      const data = await response.json();
      showStatus(data.message || data.error || "Nothing yet");
    });

    document.getElementById("clearBtn").addEventListener("click", () => {
      messageEl.value = "";
      openTimeEl.value = "";
      showStatus("Cleared");
    });
  </script>
</body>
</html>`);
});

// Silence Chrome DevTools probe in some environments
app.get("/.well-known/appspecific/com.chrome.devtools.json", (req, res) => {
    res.status(204).end();
});

/* API 1: Save message and date */
app.post("/save", (req, res) => {

    const { title, message, openTime } = req.body;

    const data = {
        title: title,
        message: message,
        openTime: openTime
    };

    fs.writeFileSync("capsule.json", JSON.stringify(data));

    res.json({
        msg: "Capsule saved successfully"
    });
});

/* API 2: Open capsule */
app.get("/open", (req, res) => {

    if (!fs.existsSync("capsule.json")) {
        return res.json({ error: "No message found" });
    }

    const data = JSON.parse(fs.readFileSync("capsule.json"));

    const currentTime = new Date();
    const savedTime = new Date(data.openTime);

    // checking date
    if (currentTime >= savedTime) {
        res.json({
            title: data.title,
            message: data.message,
            openTime: data.openTime
        });
    } else {
        res.json({
            error: "Date not matched yet",
            openTime: data.openTime
        });
    }
});

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});
