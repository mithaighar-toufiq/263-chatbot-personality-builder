# 263 Chatbot Personality Builder

Level: AI

Built by MITHAIGHAR TOUFIQ

## What it is

Design a chatbot personality - name, role, greeting, catchphrase, fallback
style, four tone sliders (formality, humor, verbosity, empathy) and traits -
then chat with a live preview that answers using your configuration. Three
sample presets are included, and your own personalities can be saved and
reloaded.

Honest label: the preview bot is a local rule-based demo, not a cloud LLM
and not deep learning. It matches keywords to a fixed set of intents and
shapes replies with your tone settings. It does not understand language the
way a language model does, and anything outside its intents gets the
fallback reply you chose. Nothing leaves the browser.

## How it works

- Intents: greeting, identity, joke, price, order, help, feeling sad or
  stressed, thanks, goodbye - plus a fallback for everything else.
- The greeting intent replies with your exact configured greeting, and the
  identity intent uses your configured name and role.
- Formality picks formal, neutral or casual wording for each intent.
  Verbosity adds a detail sentence when high and trims to one sentence when
  low. High humor appends a light line; high empathy warms the sad and
  fallback replies.
- Fallback styles: apologetic, playful, direct or redirect, each with its
  own wording so the difference is easy to hear in the preview.
- Traits toggle the catchphrase ending, a follow-up question, and signing
  off with the bot name.
- Sample prices inside the bot replies are in INR and labelled as demo
  figures; no real order or payment ever happens.
- Saved personalities and the current draft live in guarded localStorage
  (try/catch, safe from file:// and private mode). Saving with an existing
  name updates that save. All user text is HTML-escaped before display.
- Validation covers empty names and greetings, length limits, and a
  catchphrase trait switched on with no catchphrase.

## Files

- `index.html` - page structure
- `style.css` - styling, responsive, no external fonts or assets
- `script.js` - personality config, rule-based reply engine, save/load; no
  network calls
- `README.md` - this file

Open `index.html` directly in a browser (file:// works, fully offline).

## Honest limits

- Keyword matching is brittle: "How much time will it take?" triggers the
  price intent because of "how much", and a cleverly worded question with
  no known keyword lands in the fallback. That brittleness is exactly what
  the fallback styles are there to demonstrate.
- The bot has no memory of earlier messages and no real knowledge; every
  fact it states is written into its rules.
- Personalities are stored only in this browser's localStorage - clearing
  site data removes them, and they do not sync anywhere.
