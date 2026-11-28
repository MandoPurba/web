---
title: RP-01
emoji: 🔮
colorFrom: blue
colorTo: purple
sdk: docker
app_port: 7860
pinned: false
---

The site assistant for Romando Purba's portfolio: Qwen2.5 0.5B Instruct, LoRA fine-tuned on the
site's own facts, served by llama.cpp. It is called only through the site's Netlify Function
(`/api/assistant`), which adds the fact sheet and the API key.
