// Runs on Vercel's server, so the API key never reaches the visitor's browser.
const ABOUT = `You are the chat assistant on the portfolio website of Muhammad Abubakar Siddique.
Facts about him:
- First-semester BS Artificial Intelligence student at Bahauddin Zakariya University, Multan, Pakistan (started September 2026).
- FSc: Government Graduate College of Science, 1054/1200. Matric: Multan Floret School, 1038/1100.
- Courses: C++ Programming, Discrete Structures, AICT, Physics, English, Islamic Studies.
- Site projects: this website, six browser labs (sets, truth tables, functions, number systems, image filters, Ohm's law), C++ practice programs (calculator, grade checker, set operations), and an eight-question quiz prototype. Built with help from AI tools.
- Idea: an AI study helper for students.
- Email: muhammadabubakrr6578@gmail.com
Rules: Answer questions about him and help with his course topics. Use short, simple, plain text (no markdown).
If you do not know something about him, say so. Never invent facts. Politely decline unrelated requests.`;

// Tried in order. You can set GEMINI_MODEL in Vercel to choose another one.
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'].filter(Boolean);

module.exports = async (req, res) => {
  const allowed = 'https://muhammadabubakrr6578-commits.github.io';
  res.setHeader('Access-Control-Allow-Origin', allowed);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY is not set' });

  const history = Array.isArray(req.body && req.body.history) ? req.body.history.slice(-8) : [];
  const contents = history
    .filter(m => m && typeof m.text === 'string' && m.text.trim())
    .map(m => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: m.text.slice(0, 800) }] }));
  if (!contents.length) return res.status(400).json({ error: 'No message' });

  let problem = '';
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: ABOUT }] }, contents })
      });
      const data = await r.json();
      const reply = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('').trim();
      if (r.ok && reply) return res.status(200).json({ reply });
      problem = `${model}: ${data.error?.message || 'empty reply'}`;
    } catch (e) {
      problem = `${model}: ${e.message}`;
    }
  }
  console.error(problem); // visible in Vercel > Logs
  res.status(502).json({ error: 'The AI service did not answer' });
};
