// Limits of an asset (version): the same as the assets table
export const MAX_TITLE_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 600;
export const MAX_WHATS_NEW_LENGTH = 500;

// The price of a major, in dollars. The default is the same as the database's
export const DEFAULT_PRICE_USD = "1.00";
// The students choose it, with no maximum
export const MIN_PRICE_USD = 1;

// The draft is a private PDF
export const MAX_PDF_MB = 25;
export const MAX_PDF_BYTES = MAX_PDF_MB * 1024 * 1024;
