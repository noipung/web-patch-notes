#!/usr/bin/env bash
set -euo pipefail
root=$PWD
cd "$RUNNER_TEMP"
curl -fsSL --retry 3 -o llama.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/b13729/llama-b13729-bin-ubuntu-x64.tar.gz
echo '13beb4f4e63e957da0488131eaf19358097f2870ecb690e42eac845575c65d9e  llama.tar.gz' | sha256sum -c -
mkdir runtime
tar -xzf llama.tar.gz -C runtime --strip-components=1
curl -fsSL --retry 3 -o model.gguf https://huggingface.co/Qwen/Qwen3-8B-GGUF/resolve/7c41481f57cb95916b40956ab2f0b139b296d974/Qwen3-8B-Q4_K_M.gguf
echo 'd98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785  model.gguf' | sha256sum -c -
export LD_LIBRARY_PATH="$RUNNER_TEMP/runtime"
"$RUNNER_TEMP/runtime/llama-server" -m "$RUNNER_TEMP/model.gguf" -t 4 -c 4096 -np 1 --host 127.0.0.1 --port 8080 > server.log 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
for n in {1..90}; do
  if curl -fs http://127.0.0.1:8080/health >/dev/null; then
    cd "$root"
    node translations/auto.mjs "$@"
    exit 0
  fi
  kill -0 "$pid"
  sleep 1
done
exit 1
