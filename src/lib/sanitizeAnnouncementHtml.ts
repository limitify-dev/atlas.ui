import DOMPurify from "dompurify";

// Mirrors the backend allowlist in Atlas-API's announcement-html.ts — only
// the tags the RichTextEditor toolbar can actually produce. Sanitizing here
// too means a pasted <script> or event-handler attribute never even reaches
// the preview or gets sent to the API.
const ALLOWED_TAGS = ["p", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "a"];
const ALLOWED_ATTR = ["href", "target", "rel"];

export function sanitizeAnnouncementHtml(html: string): string {
  if (typeof window === "undefined") return html;
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
  }).trim();
}

// A contentEditable's "empty" state is still markup (e.g. "<p><br></p>"),
// so a plain string-length check on the HTML always passes. Strip tags to
// check for actual typed content.
export function isRichTextEmpty(html: string): boolean {
  return html.replace(/<[^>]*>/g, "").trim().length === 0;
}
