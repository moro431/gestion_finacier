import { AsyncLocalStorage } from "node:async_hooks";

const ownershipStorage = new AsyncLocalStorage();

export const runWithOwnerContext = (ownerId, callback) => {
  if (!ownerId) {
    return callback();
  }

  return ownershipStorage.run({ ownerId }, callback);
};

export const getCurrentOwnerId = () => ownershipStorage.getStore()?.ownerId || null;
