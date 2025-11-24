// backend/server.js
import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { analyzeReceipt } from "./openai-helper.js";
import { saveReceipt, initFirebase } from "./firebase-helper.js";

const PORT = process.env.PORT || 3000;
initFirebase(); // read config from env or firebase config file

const upload = multer({ dest: path.join(process.cwd(), "uploads/") });

const app = express();
app.use(express.json());

app.post("/analyze", upload.single("image"), async (req, res) => {
  try {
    if (!req.file && !req.body.imageUrl) {
      return res.status(400).json({ error: "No file or imageUrl provided" });
    }

    // If file uploaded, read it
    let filePath;
    if (req.file) {
      filePath = req.file.path;
    } else {
      // If frontend passes a public URL, download logic can be added.
      filePath = req.body.imageUrl;
    }

    // For testing, you can pass the path: /mnt/data/Programming  - Tugas Besar.pptx
    // but OpenAI expects an image; this is a placeholder for local testing.
    console.log("Analyzing file:", filePath);

    const analysis = await analyzeReceipt(filePath); // returns JSON structured object

    // store in firebase
    const saved = await saveReceipt({
      date: new Date().toISOString(),
      source: "discord",
      raw: analysis.rawText || null,
      items: analysis.items,
      total: analysis.total,
      imagePath: filePath
    });

    return res.json({ ok: true, savedId: saved.id, analysis });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || "server error" });
  }
});

app.get("/ping", (req, res) => res.send("pong"));

app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
