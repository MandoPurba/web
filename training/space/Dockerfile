# Hugging Face Space (Docker, free CPU Basic) that serves the fine-tuned site assistant with
# llama.cpp's OpenAI-compatible server. Set in the Space settings:
#   Variables: LLAMA_ARG_HF_REPO = <your-user>/rp-01-gguf, LLAMA_ARG_HF_FILE = rp-01-q8_0.gguf
#   Secret:    LLAMA_API_KEY      = a long random string (the same value as the site's ASSISTANT_API_KEY)
FROM ghcr.io/ggml-org/llama.cpp:server

# Spaces run as uid 1000 without a writable home: keep the downloaded model in /tmp.
ENV LLAMA_CACHE=/tmp/llama-cache \
    LLAMA_ARG_HOST=0.0.0.0 \
    LLAMA_ARG_PORT=7860 \
    LLAMA_ARG_CTX_SIZE=4096 \
    LLAMA_ARG_N_PARALLEL=1 \
    LLAMA_ARG_THREADS=2

EXPOSE 7860
