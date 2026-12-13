// All client-supplied pixels have fixed dimensions and 4-bit grey levels.
// No image files, PDF streams, filenames or executable objects cross this boundary.
export const width = 1024;
export const height = 1448;
export const pageBytes = width * height / 2;
export const maxPages = 8;
export const headerBytes = 2048;
export const maxInput = 10 * 1024 * 1024;
export const pageMediaType = "application/vnd.coursecompass.pages-v1";
export const fileConsent = "page-copy-v1";
