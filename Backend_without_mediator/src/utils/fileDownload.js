import path from "path";
import fs from "fs";

export function sendFileResponse(res, { dir, filename, download = false }) {
  const safeName = path.basename(filename); // prevent ../ traversal
  const fullPath = path.resolve(dir, safeName);

  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ ok: false, message: "File not found" });
  }

  if (download) {
    return res.download(fullPath, safeName);
  }
  return res.sendFile(fullPath);
}

export function deleteFileIfExists(dir, avatarUrl) {
  if (!avatarUrl) return;
  try {
    const filename = path.basename(avatarUrl);
    const fullPath = path.resolve(dir, filename);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  } catch {
    // ignore cleanup errors
  }
}
