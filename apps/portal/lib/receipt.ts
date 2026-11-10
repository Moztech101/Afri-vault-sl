// The public address the QR code points to. Always the main site, never a preview link.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://afri-vault-sl-portal.vercel.app";

export const receiptUrl = (code: string) => `${SITE_URL}/r/${code}`;

// ABCDEF123456 -> ABCD-EF12-3456 (easier to read out loud)
export const formatCode = (code?: string | null) => (code ? code.replace(/(.{4})(?=.)/g, "$1-") : "");
