// discord-bot/bot.js
import { Client, GatewayIntentBits } from "discord.js";
import fetch from "node-fetch";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const token = process.env.DISCORD_TOKEN;
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3000";

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

client.on("ready", () => console.log(`Discord bot ready as ${client.user.tag}`));

client.on("messageCreate", async (msg) => {
  if (msg.author.bot) return;

  // If text command with "analyze" and image url in message or attachment
  if (msg.attachments.size > 0) {
    await msg.reply("Menerima struk, sedang diproses...");
    const att = msg.attachments.first();
    const imageUrl = att.url;

    // POST URL to backend
    try {
      const resp = await fetch(`${BACKEND_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl })
      });
      const data = await resp.json();
      if (data.ok) {
        await msg.reply(`Selesai. Total: ${data.analysis.total}\nID: ${data.savedId}`);
      } else {
        await msg.reply(`Gagal: ${JSON.stringify(data)}`);
      }
    } catch (err) {
      console.error(err);
      await msg.reply("Error saat menghubungi backend.");
    }
  }

  // If user types "analyze <image-url>"
  if (msg.content.startsWith("!analyze ")) {
    const url = msg.content.split(" ")[1];
    await msg.reply("Menerima URL, mengirim ke backend...");
    const resp = await fetch(`${BACKEND_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: url })
    });
    const data = await resp.json();
    await msg.reply(`Hasil: ${JSON.stringify(data.analysis || data)}`);
  }
});

client.login(token);
