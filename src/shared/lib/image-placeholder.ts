/** SVG placeholder supports Unicode titles and escapes XML text. */
export const generateImagePlaceholder = (width = 300, height = 400, text?: string, isDark = false): string =>
{
    const escape = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]!);
    const title = text?.trim() || '?';
    const initials = Array.from(title.split(/\s+/).map(word => Array.from(word)[0]).join('').toUpperCase()).slice(0, 2).join('');
    const background = isDark ? '#0D0D0D' : '#CFCCBF';
    const foreground = isDark ? '#ABABAB' : '#686B62';
    const border = isDark ? '#3A3A3A' : '#AAA99B';
    const svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="${background}"/>
        <path d="M${width*.12} 0V${height}M${width*.88} 0V${height}M0 ${height*.12}H${width}M0 ${height*.88}H${width}" stroke="${border}"/>
        <path d="M${width*.22} ${height*.26}H${width*.68}V${height*.68}H${width*.22}ZM${width*.32} ${height*.34}H${width*.78}V${height*.76}H${width*.32}Z" fill="${background}" stroke="${border}"/>
        <path d="M${width*.12} ${height*.12}h${width*.13}M${width*.75} ${height*.88}h${width*.13}" stroke="${foreground}" stroke-width="2"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${foreground}" font-family="monospace" font-size="${Math.min(width, height) / 6}">${escape(initials)}</text>
        <title>${escape(title)}</title>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const getGamePlaceholder = (title?: string, isDark = false): string => generateImagePlaceholder(300, 400, title, isDark);
