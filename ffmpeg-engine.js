let ffmpegInstance = null;
let loadingPromise = null;

async function getFFmpeg(onLog) {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    const { FFmpeg } = await import("https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js");
    const { toBlobURL } = await import("https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.2/dist/esm/index.js");
    const ffmpeg = new FFmpeg();
    ffmpeg.on("log", ({ message }) => onLog?.({ message }));
    ffmpeg.on("progress", ({ progress }) => onLog?.({ progress, message: `Processando vídeo: ${Math.round(progress * 100)}%` }));
    const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/umd";
    // The browser blocks a Worker created directly from a cross-origin CDN URL.
    // Bootstrap a same-origin Blob worker, then import the official ESM worker.
    const workerModuleURL = "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js";
    const workerBootstrap = new Blob([`import("${workerModuleURL}");`], { type: "text/javascript" });
    const classWorkerURL = URL.createObjectURL(workerBootstrap);
    await ffmpeg.load({
      coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
      classWorkerURL
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();
  try { return await loadingPromise; }
  catch (e) { loadingPromise = null; throw e; }
}

async function run(file, inputName, outputName, args, onLog) {
  const ffmpeg = await getFFmpeg(onLog);
  const { fetchFile } = await import("https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.2/dist/esm/index.js");
  onLog?.({ stage: "Preparando arquivo", message: "Lendo arquivo de origem..." });
  const inputData = await fetchFile(file);
  onLog?.({ stage: "Transferindo arquivo", message: "Preparando vídeo para processamento..." });
  await ffmpeg.writeFile(inputName, inputData);
  onLog?.({ stage: "Processamento", message: "Executando FFmpeg..." });
  try {
    const code = await ffmpeg.exec(args);
    if (code !== 0) throw new Error(`FFmpeg terminou com código ${code}`);
    onLog?.({ stage: "Exportação", message: "Preparando arquivo final..." });
    const data = await ffmpeg.readFile(outputName);
    const copy = new Uint8Array(data);
    const type = outputName.endsWith(".m4a") ? "audio/mp4" : "video/mp4";
    return new Blob([copy], { type });
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}

window.EditQFFmpeg = { run };
