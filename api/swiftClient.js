import { listContainers } from './utils/swiftClient.js';

listContainers()
  .then(response => {
    console.log('Conteneurs:', response.data);
  })
  .catch(error => {
    console.error('Erreur:', error);
  });
