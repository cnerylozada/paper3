import QRCode from "qrcode";

// A QR image (data URL) of a url, here a page of the Solana Explorer
export const getQr = (url: string) =>
  QRCode.toDataURL(url, { margin: 0, width: 240 });
