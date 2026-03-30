import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

// Clé secrète pour le chiffrement (assurez-vous qu'elle est définie dans le fichier .env)
const ENCRYPTION_SECRET = process.env.ENCRYPTION_SECRET;
if (!ENCRYPTION_SECRET) {
  console.error('La clé secrète de chiffrement n\'est pas définie dans les variables d\'environnement.');
  process.exit(1); // Arrêter le programme si la clé n'est pas définie
}

// Fonction de chiffrement du fichier
export const encryptFile = (fileBuffer) => {
  // Générer un vecteur d'initialisation (IV) aléatoire
  const iv = crypto.randomBytes(16);
  
  // Créer un chiffreur AES-256-CBC avec la clé secrète et le IV
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_SECRET, 'hex'), iv);

  let encrypted = cipher.update(fileBuffer); // Chiffrer les données
  encrypted = Buffer.concat([encrypted, cipher.final()]); // Finaliser le chiffrement

  // Retourner l'IV et le fichier chiffré
  return { iv: iv.toString('hex'), encrypted };
};

// Fonction de déchiffrement du fichier
export const decryptFile = (encryptedData, iv) => {
  // Créer un déchiffreur AES-256-CBC avec la clé secrète et l'IV
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_SECRET, 'hex'), Buffer.from(iv, 'hex'));

  let decrypted = decipher.update(encryptedData); // Déchiffrer les données
  decrypted = Buffer.concat([decrypted, decipher.final()]); // Finaliser le déchiffrement

  // Retourner le fichier déchiffré
  return decrypted;
};
