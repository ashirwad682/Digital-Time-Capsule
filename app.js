const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(express.json());
app.use(express.static("public"));

// Simple UI for interacting with the API
app.get("/", (req, res) => {
        res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Digital Time Capsule</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Space+Grotesk:wght@400;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --ink: #0f1c2c;
            --sun: #ffb348;
            --tide: #1a8f8b;
            --rose: #ff6b6b;
            --paper: #fff7ea;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            font-family: "Space Grotesk", system-ui, -apple-system, sans-serif;
            color: var(--ink);
            background: radial-gradient(1200px 600px at 10% -10%, #ffe7c7 0%, transparent 60%),
                                    radial-gradient(1000px 600px at 110% 10%, #d6f1ef 0%, transparent 60%),
                                    linear-gradient(180deg, #fffdf8 0%, #f5f0e8 100%);
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 32px 16px 64px;
        }
        .shell {
            width: min(960px, 100%);
            display: grid;
            gap: 24px;
        }
        header {
            display: grid;
            gap: 8px;
        }
        h1 {
            font-family: "Fraunces", serif;
            font-size: clamp(2rem, 3.5vw, 3.2rem);
            margin: 0;
            letter-spacing: 0.5px;
        }
        .tagline {
            font-size: 1.05rem;
            color: #2c3d52;
            max-width: 52ch;
        }
        .grid {
            display: grid;
            gap: 18px;
            grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        }
        .card {
            background: var(--paper);
            border: 2px solid #f0e1cc;
            border-radius: 18px;
            padding: 18px;
            box-shadow: 0 10px 30px rgba(15, 28, 44, 0.08);
        }
        label {
            font-weight: 600;
            display: block;
            margin: 12px 0 6px;
        }
        textarea, input {
            width: 100%;
            padding: 12px 14px;
            border-radius: 12px;
            border: 2px solid #e6d6c0;
            background: white;
            font-family: inherit;
            font-size: 1rem;
        }
        textarea { min-height: 140px; resize: vertical; }
        .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            margin-top: 14px;
        }
        button {
            border: 0;
            padding: 12px 18px;
            border-radius: 999px;
            font-weight: 700;
            font-size: 0.95rem;
            cursor: pointer;
            transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        button:hover { transform: translateY(-1px); box-shadow: 0 6px 14px rgba(15, 28, 44, 0.15); }
        .btn-save { background: var(--tide); color: white; }
        .btn-open { background: var(--sun); color: #2a1a00; }
        .btn-clear { background: #eae0d1; color: #3a2c1b; }
        .status {
            margin-top: 10px;
            padding: 12px 14px;
            border-radius: 12px;
            background: #fff;
            border: 2px dashed #e6d6c0;
            font-family: "Fraunces", serif;
            min-height: 56px;
        }
        .pill {
            display: inline-flex;
            gap: 8px;
            align-items: center;
            padding: 6px 12px;
            border-radius: 999px;
            background: #f9efe0;
            border: 1px solid #f0e1cc;
            font-size: 0.85rem;
            margin-top: 8px;
        }
        .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--rose); }
        @media (max-width: 640px) {
            .actions { flex-direction: column; }
            button { width: 100%; }
        }
    </style>
</head>
<body>
    <div class="shell">
        <header>
            <div class="pill"><span class="dot"></span>Live capsule vault</div>
            <h1>Digital Time Capsule</h1>
            <div class="tagline">Write a message, lock it until a future date, and open it when the time arrives.</div>
        </header>

        <div class="grid">
            <div class="card">
                <h2>Seal a message</h2>
                <label for="message">Message</label>
                <textarea id="message" placeholder="Write your future self a note..."></textarea>
                <label for="openTime">Open on</label>
                <input id="openTime" type="datetime-local" />
                <div class="pill" id="openTimePreview">Pick a date and time.</div>
                <div class="actions">
                    <button class="btn-save" id="saveBtn">Save capsule</button>
                    <button class="btn-clear" id="clearBtn">Clear form</button>
                </div>
            </div>
            <div class="card">
                <h2>Open capsule</h2>
                <div class="tagline">If the date has passed, your message appears here.</div>
                <div class="pill" id="savedOpenTime">Open time: not set</div>
                <div class="actions">
                    <button class="btn-open" id="openBtn">Open now</button>
                </div>
                <div class="status" id="status">Waiting for a capsule...</div>
            </div>
        </div>
    </div>

    <script>
        const messageEl = document.getElementById("message");
        const openTimeEl = document.getElementById("openTime");
        const openTimePreviewEl = document.getElementById("openTimePreview");
        const savedOpenTimeEl = document.getElementById("savedOpenTime");
        const statusEl = document.getElementById("status");


        const showStatus = (text) => {
            statusEl.textContent = text;
        };



        document.getElementById("saveBtn").addEventListener("click", async () => {
            const message = messageEl.value.trim();
            const openTimeRaw = openTimeEl.value;
            if (!message || !openTimeRaw) {
                showStatus("Please enter a message and pick a date.");
                return;
            }
            const openTime = new Date(openTimeRaw).toISOString();
            savedOpenTimeEl.textContent = "Open time: " + new Date(openTimeRaw).toLocaleString();
            const response = await fetch("/save", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message, openTime })
            });
            const data = await response.json();
            showStatus(data.msg || data.error || "Saved.");
        });

        document.getElementById("openBtn").addEventListener("click", async () => {
            const response = await fetch("/open");
            const data = await response.json();
            if (data.capsules && data.capsules.length > 0) {
                let html = "<div style='max-height: 400px; overflow-y: auto;'>";
                data.capsules.forEach((c) => {
                    html += "<div style='padding:10px; border-bottom:1px solid #e6d6c0; margin:5px 0;'>";
                    if (c.message) html += "<span style='color:#2c3d52;'>" + c.message + "</span><br/>";
                    if (c.openTime) html += "<small style='color:#999;'>Opened: " + new Date(c.openTime).toLocaleString() + "</small>";
                    html += "</div>";
                });
                html += "</div>";
                statusEl.innerHTML = html;
            } else {
                showStatus(data.error || "Nothing to show yet.");
            }
        });

        document.getElementById("clearBtn").addEventListener("click", () => {
            messageEl.value = "";
            openTimeEl.value = "";
            openTimePreviewEl.textContent = "Pick a date and time.";
            savedOpenTimeEl.textContent = "Open time: not set";
            showStatus("Form cleared.");
        });

        openTimeEl.addEventListener("change", () => {
            if (!openTimeEl.value) {
                openTimePreviewEl.textContent = "Pick a date and time.";
                return;
            }
            const selected = new Date(openTimeEl.value);
            openTimePreviewEl.textContent = "Opens on " + selected.toLocaleString();
        });


    </script>
</body>
</html>`);
});

app.post("/save", (req, res) => {

    const { message, openTime } = req.body;

    const newCapsule = {
        message: message,
        openTime: openTime,
        savedAt: new Date().toISOString()
    };

    let capsules = [];
    if (fs.existsSync("capsule.json")) {
        try {
            const existing = JSON.parse(fs.readFileSync("capsule.json"));
            capsules = Array.isArray(existing) ? existing : [existing];
        } catch (e) {
            capsules = [];
        }
    }
    capsules.push(newCapsule);
    fs.writeFileSync("capsule.json", JSON.stringify(capsules, null, 2));

    res.json({
        msg: "Capsule saved successfully"
    });
});

app.get("/last", (req, res) => {
    if (!fs.existsSync("capsule.json")) {
        return res.json({ error: "No message found" });
    }

    const fileContent = JSON.parse(fs.readFileSync("capsule.json"));
    const capsules = Array.isArray(fileContent) ? fileContent : [fileContent];
    const data = capsules[capsules.length - 1];
    res.json({
        message: data.message,
        openTime: data.openTime
    });
});

app.get("/all", (req, res) => {
    if (!fs.existsSync("capsule.json")) {
        return res.json({ capsules: [] });
    }

    const fileContent = JSON.parse(fs.readFileSync("capsule.json"));
    const capsules = Array.isArray(fileContent) ? fileContent : [fileContent];

    res.json({
        capsules: capsules
    });
});

/* API 2: Open capsule - returns all capsules ready to open */
app.get("/open", (req, res) => {

    if (!fs.existsSync("capsule.json")) {
        return res.json({ error: "No message found", capsules: [] });
    }
    const fileContent = JSON.parse(fs.readFileSync("capsule.json"));
    const capsules = Array.isArray(fileContent) ? fileContent : [fileContent];

    if (capsules.length === 0) {
        return res.json({ error: "No message found", capsules: [] });
    }

    const currentTime = new Date();
    const readyCapsules = capsules.filter((c) => new Date(c.openTime) <= currentTime);

    if (readyCapsules.length === 0) {
        const nextCapsule = capsules.reduce((earliest, c) => {
            const cTime = new Date(c.openTime);
            const eTime = new Date(earliest.openTime);
            return cTime < eTime ? c : earliest;
        });
        return res.json({
            error: "No capsules ready yet. Next opens: " + new Date(nextCapsule.openTime).toLocaleString(),
            capsules: []
        });
    }

    readyCapsules.sort((a, b) => new Date(b.openTime) - new Date(a.openTime));

    res.json({
        capsules: readyCapsules
    });
});

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});
