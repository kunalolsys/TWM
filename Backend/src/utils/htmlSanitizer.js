import sanitizeHtml from "sanitize-html";
export const sanitizeAddressHtml = (html = "") => sanitizeHtml(html);
