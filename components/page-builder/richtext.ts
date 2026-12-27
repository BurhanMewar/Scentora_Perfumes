/**
 * Rich-text fields are Markdown or simple HTML. The API refuses scripts, frames and handlers already;
 * the renderer sanitises again before using dangerouslySetInnerHTML.
 */
export function richTextToHtml(content: string) {
  const looksLikeHtml = /<\/?(p|h[1-6]|ul|ol|li|div|br|strong|em|a|section|blockquote)\b/i.test(content);
  return looksLikeHtml ? sanitize(content) : markdownToHtml(content);
}

function sanitize(html: string) {
  return html
    .replace(/<(script|style|iframe|object|embed|form|input|button|textarea|select|link|meta)[\s\S]*?(<\/\1>|\/?>)/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*(javascript|data|vbscript):[^"']*\2/gi, '$1="#"');
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(text: string) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|#|mailto:|tel:)[^)\s]*)\)/g, '<a href="$2">$1</a>');
}

function markdownToHtml(markdown: string) {
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (paragraph.length) out.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    const bullet = /^[-*]\s+(.*)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    if (!line) {
      flushParagraph();
      closeList();
    } else if (heading) {
      flushParagraph();
      closeList();
      const level = Math.min(Math.max(heading[1].length, 2), 3);
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (quote) {
      flushParagraph();
      closeList();
      out.push(`<blockquote><p>${inline(quote[1])}</p></blockquote>`);
    } else if (bullet || numbered) {
      flushParagraph();
      const kind = bullet ? "ul" : "ol";
      if (list !== kind) {
        closeList();
        out.push(`<${kind}>`);
        list = kind;
      }
      out.push(`<li>${inline((bullet ?? numbered)![1])}</li>`);
    } else {
      closeList();
      paragraph.push(line);
    }
  }
  flushParagraph();
  closeList();
  return out.join("");
}

/** Tags kept in product detail HTML (same allow-list as the API). Every attribute is dropped. */
const PRODUCT_HTML_TAGS = new Set(["p", "h2", "h3", "h4", "ul", "ol", "li", "b", "strong", "em", "i", "br"]);
/** Elements whose content is dropped along with the tags. */
const DROPPED_BLOCKS = /<(script|style|iframe|object|embed|template|noscript|svg|math|textarea|title|head)\b[\s\S]*?(<\/\1\s*>|$)/gi;

/**
 * Strict allow-list sanitiser for imported product descriptions: keeps only PRODUCT_HTML_TAGS,
 * rebuilt without attributes; any other tag is removed (its text stays) and stray "<" is escaped.
 */
export function sanitizeProductHtml(html: string) {
  return html
    .replace(/<!--[\s\S]*?(-->|$)/g, "")
    .replace(DROPPED_BLOCKS, "")
    .replace(/<\/?[a-zA-Z][^>]*>|</g, (tag) => {
      if (tag === "<") return "&lt;";
      const match = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)/.exec(tag);
      const name = match?.[2].toLowerCase() ?? "";
      if (!PRODUCT_HTML_TAGS.has(name)) return "";
      if (name === "br") return "<br>";
      return `<${match![1]}${name}>`;
    })
    .trim();
}

/** Plain-text length of sanitised HTML (used to decide whether to collapse long copy). */
export const htmlTextLength = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().length;
