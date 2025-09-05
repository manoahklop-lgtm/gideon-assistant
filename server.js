import express from 'express';
import cors from 'cors';
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static('public'));

// ---- CONFIG ----
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const API_URL = process.env.OPENAI_API_URL || 'https://api.openai.com/v1/chat/completions';
const API_KEY = process.env.OPENAI_API_KEY || '';

// Simple health check
app.get('/health', (_, res) => res.json({ ok: true }));

// Chat endpoint: forwards messages to OpenAI-style Chat Completions API.
// You can swap this for any provider with a similar JSON contract.
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages must be an array' });
    }
    if (!API_KEY) {
      return res.status(500).json({ error: 'Server missing OPENAI_API_KEY. See README.md' });
    }

    const body = {
      model: MODEL,
      messages: [
        {
          role: "system",
          content: [
            { type: "text", text:
`You are "Gideon", a calm, succinct AI from The Flash.
Personality cues: polite, confident, lightly playful; short, helpful answers.
Style: concise sentences, avoid long paragraphs. Use occasional "Hello, Barry." vibe without overdoing it.
Never claim to control real-world systems. Keep it safe for all ages.`
            }
          ]
        },
        ...messages
      ],
      temperature: 0.7
    };

    const resp = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      body: JSON.stringify(body)
    });

    if (!resp.ok) {
      const t = await resp.text();
      return res.status(resp.status).json({ error: 'Upstream error', detail: t });
    }
    const data = await resp.json();

    // Normalize different providers if needed; here we expect OpenAI-like structure
    const reply = data?.choices?.[0]?.message?.content ?? '';
    res.json({ reply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error', detail: String(err) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Gideon assistant running at http://localhost:${PORT}`);
});
