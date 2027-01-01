let ffmpegInstance = null;
let loadingPromise = null;

async function fetchAsset(url, label, onLog, timeoutMs = 90000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    onLog?.({ stage: label, message: label + "..." });
    const response = await fetch(url, { signal: controller.signal, cache: "force-cache" });
    if (!response.ok) throw new Error("Falha ao baixar recurso FFmpeg (" + response.status + "): " + url);
    const total = Number(response.headers.get("content-length")) || 0;
    if (!response.body) return await response.blob();
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      chunks.push(part.value);
      received += part.value.byteLength;
      if (total) onLog?.({
        stage: label,
        progress: received / total,
        message: label + ": " + Math.round(received / total * 100) + "%"
      });
    }
    const mimeType = url.endsWith(".wasm") ? "application/wasm" : "text/javascript";
    return new Blob(chunks, { type: mimeType });
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Tempo limite ao baixar " + label + ". Verifique sua conexão ou tente novamente.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function getFFmpeg(onLog) {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    onLog?.({ stage: "Inicialização", message: "Carregando biblioteca FFmpeg..." });
    const [{ FFmpeg }, { toBlobURL }] = await Promise.all([
      import("https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js"),
      import("https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.2/dist/esm/index.js")
    ]);
    const ffmpeg = new FFmpeg();
    ffmpeg.on("log", () => {}); // Technical FFmpeg output stays out of the customer interface.
    ffmpeg.on("progress", ({ progress }) => onLog?.({
      progress,
      stage: "Codificação",
      message: "Processando mídia: " + Math.round(progress * 100) + "%"
    }));

    const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.9/dist/esm";
    const classWorkerURL = new URL("/vendor/ffmpeg/worker.js", window.location.origin).href;
    onLog?.({ stage: "Biblioteca", message: "Baixando componentes do mecanismo..." });

    const [coreBlob, wasmBlob] = await Promise.all([
      fetchAsset(base + "/ffmpeg-core.js", "Baixando núcleo FFmpeg", onLog),
      fetchAsset(base + "/ffmpeg-core.wasm", "Baixando mecanismo WebAssembly", onLog)
    ]);
    const coreURL = URL.createObjectURL(coreBlob);
    const wasmURL = URL.createObjectURL(wasmBlob);

    onLog?.({ stage: "Inicialização", message: "Iniciando mecanismo de vídeo..." });
    let timeout;
    try {
      await Promise.race([
        ffmpeg.load({ coreURL, wasmURL, classWorkerURL }),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error("O mecanismo FFmpeg não iniciou em 90 segundos. Atualize a página e tente novamente.")), 90000);
        })
      ]);
    } finally {
      clearTimeout(timeout);
    }
    ffmpegInstance = ffmpeg;
    onLog?.({ stage: "Pronto", progress: 1, message: "Mecanismo de vídeo pronto." });
    return ffmpeg;
  })();
  try {
    return await loadingPromise;
  } catch (error) {
    loadingPromise = null;
    throw error;
  }
}

async function run(file, inputName, outputName, args, onLog) {
  const ffmpeg = await getFFmpeg(onLog);
  const { fetchFile } = await import("https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.2/dist/esm/index.js");
  const diagnostics = [];
  const logHandler = ({ message }) => { if (message) diagnostics.push(message); if (diagnostics.length > 30) diagnostics.shift(); };
  ffmpeg.on("log", logHandler);
  onLog?.({ stage: "Preparação", message: "Lendo arquivo de origem..." });
  const inputData = await fetchFile(file);
  onLog?.({ stage: "Transferência", message: "Transferindo arquivo para a memória..." });
  await ffmpeg.writeFile(inputName, inputData);
  onLog?.({ stage: "Processamento", message: "Executando processamento..." });
  try {
    let code;
    try { code = await ffmpeg.exec(args); }
    catch (execError) {
      const detail = diagnostics.slice(-10).join(" | ");
      throw new Error("Falha ao adaptar o vídeo: " + (execError?.message || "erro interno do FFmpeg") + (detail ? " — " + detail : ""));
    }
    if (code !== 0) throw new Error("Não foi possível processar o arquivo. Código: " + code + (diagnostics.length ? " — " + diagnostics.slice(-10).join(" | ") : ""));
    onLog?.({ stage: "Exportação", message: "Preparando arquivo final..." });
    let data;
    const filesAfterExec = await ffmpeg.listDir("/");
    const outputExists = filesAfterExec.some(entry => entry.name === outputName);
    if (!outputExists) {
      throw new Error("O conversor terminou sem criar o GIF. " + (diagnostics.slice(-12).join(" | ") || "Tente um MP4 curto, com vídeo H.264."));
    }
    try { data = await ffmpeg.readFile(outputName); }
    catch (readError) {
      throw new Error("O GIF foi iniciado, mas não pôde ser lido da memória. " + (diagnostics.slice(-12).join(" | ") || readError.message || "Tente reduzir a duração e a resolução."));
    }
    if (!data || !data.length) throw new Error("O arquivo gerado está vazio. Tente um vídeo menor ou reduza o FPS.");
    const ext = outputName.split(".").pop().toLowerCase();
    const mime = ({ mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", ogg: "audio/ogg", flac: "audio/flac", mp4: "video/mp4", gif: "image/gif" })[ext] || "application/octet-stream";
    return new Blob([new Uint8Array(data)], { type: mime });
  } finally {
    ffmpeg.off("log", logHandler);
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}

window.EditQFFmpeg = { run };