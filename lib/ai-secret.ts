import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getSettingsKey(): Buffer {
  const secret = process.env.SETTINGS_SECRET;

  if (!secret || !/^[0-9a-fA-F]{64}$/.test(secret)) {
    throw new Error("SETTINGS_SECRET must be 64 hex characters");
  }

  return Buffer.from(secret, "hex");
}

export function encryptSecret(plainText: string): string {
  const key = getSettingsKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
}

export function decryptSecret(stored: string): string {
  const key = getSettingsKey();
  const parts = stored.split(".");

  if (parts.length !== 3) {
    throw new Error("Invalid stored secret");
  }

  const [ivText, authTagText, encryptedText] = parts;
  const iv = Buffer.from(ivText, "base64");
  const authTag = Buffer.from(authTagText, "base64");
  const encrypted = Buffer.from(encryptedText, "base64");

  if (iv.length !== IV_LENGTH || authTag.length !== 16) {
    throw new Error("Invalid stored secret");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");
}
