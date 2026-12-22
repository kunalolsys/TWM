import { apiClient } from "../api/apiClient";

/**
 * Download any protected file/image from backend as a browser download.
 * Example: downloadBackendFile("/users/avatar/avatar-123.webp", "user-avatar.webp")
 */
export async function downloadBackendFile(url, fallbackName = "download") {
  const separator = url.includes("?") ? "&" : "?";
  const blob = await apiClient.get(`${url}${separator}download=true`, {
    responseType: "blob",
  });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = blobUrl;
  a.download = fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}
