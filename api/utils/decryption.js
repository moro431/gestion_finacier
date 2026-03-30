import crypto from 'crypto';
import dotenv from "dotenv";
dotenv.config();
// Fonction pour déchiffrer un fichier
export const decryptFile = (encryptedFileBuffer, ivHex) => {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(process.env.ENCRYPTION_SECRET, 'hex'), iv);

  let decrypted = decipher.update(encryptedFileBuffer);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted;
};
