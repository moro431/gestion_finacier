import dotenv from 'dotenv';
import pkgcloud from 'pkgcloud';
import fs from 'fs';
import stream from 'stream';

dotenv.config();

const requiredEnvVars = [
  'OS_USERNAME',
  'OS_PASSWORD',
  'OS_AUTH_URL',
  'OS_PROJECT_ID',
  'OS_PROJECT_DOMAIN_ID',
  'OS_REGION_NAME',
];

const missingVars = requiredEnvVars.filter((key) => !process.env[key]);
if (missingVars.length > 0) {
  console.error('❌ Missing required environment variables:', missingVars.join(', '));
  process.exit(1);
}

const client = pkgcloud.storage.createClient({
  provider: 'openstack',
  username: process.env.OS_USERNAME,
  password: process.env.OS_PASSWORD,
  authUrl: process.env.OS_AUTH_URL,
  tenantId: process.env.OS_PROJECT_ID,
  domainId: process.env.OS_PROJECT_DOMAIN_ID,
  region: process.env.OS_REGION_NAME,
  keystoneAuthVersion: 'v3',
});

// Fonction pour téléverser un fichier depuis un buffer
export const uploadDocumentToSwift = (buffer, remoteFileName, container = 'document') => {
  return new Promise((resolve, reject) => {
    const readStream = new stream.PassThrough();
    readStream.end(buffer);

    const writeStream = client.upload({
      container,
      remote: remoteFileName,
    });

    writeStream.on('error', (err) => {
      console.error('❌ Échec de l\'upload sur Swift:', err.message);
      reject(err);
    });

    writeStream.on('success', (file) => {
      console.log(`✅ Fichier "${remoteFileName}" uploadé avec succès.`);
      resolve(file);
    });

    readStream.pipe(writeStream);
  });
};

// Fonction pour télécharger un fichier depuis Swift
export const downloadDocumentFromSwift = (remoteFileName, container = 'document') => {
  return new Promise((resolve, reject) => {
    // Récupérer les métadonnées du fichier pour obtenir la taille attendue
    client.getFile(container, remoteFileName, (err, file) => {
      if (err) {
        console.error(`❌ Échec de la récupération des métadonnées pour "${remoteFileName}":`, err.message);
        return reject(err);
      }

      const expectedSize = file.size; // Taille attendue du fichier
      console.log(`📏 Taille attendue pour "${remoteFileName}": ${expectedSize} octets`);

      // Créer un flux de lecture pour télécharger le fichier
      const readStream = client.download({
        container,
        remote: remoteFileName,
      });

      const chunks = [];
      let downloadedSize = 0;

      readStream.on('data', (chunk) => {
        chunks.push(chunk);
        downloadedSize += chunk.length; // Calculer la taille téléchargée
      });

      readStream.on('end', () => {
        const fileBuffer = Buffer.concat(chunks);

        // Vérifier si la taille téléchargée correspond à la taille attendue
        if (downloadedSize !== expectedSize) {
          console.error(`❌ Taille incorrecte pour "${remoteFileName}": téléchargé ${downloadedSize} octets, attendu ${expectedSize} octets`);
          return reject(new Error('La taille du fichier téléchargé ne correspond pas à la taille attendue.'));
        }

        console.log(`✅ Le fichier "${remoteFileName}" a été téléchargé avec succès (${downloadedSize} octets).`);
        resolve(fileBuffer);
      });

      readStream.on('error', (err) => {
        console.error(`❌ Échec du téléchargement du fichier "${remoteFileName}" depuis Swift:`, err.message);
        reject(err);
      });
    });
  });
};

// Fonction pour supprimer un fichier depuis Swift
export const deleteDocumentFromSwift = (remoteFileName, container = 'document') => {
  return new Promise((resolve, reject) => {
    client.removeFile(container, remoteFileName, (err) => {
      if (err) {
        console.error(`❌ Échec de la suppression du fichier "${remoteFileName}" sur Swift:`, err.message);
        return reject(err);
      }

      console.log(`✅ Fichier "${remoteFileName}" supprimé avec succès de Swift.`);
      resolve();
    });
  });
};

// Exporter aussi le client si nécessaire
export { client };
export default client;
