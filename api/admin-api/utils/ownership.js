import { DataTypes, Op } from "sequelize";
import { getCurrentOwnerId } from "./ownershipContext.js";

const OWNER_FIELD = "ownerId";

const mergeOwnerWhere = (where, ownerId) => {
  if (!ownerId) {
    return where;
  }

  if (!where) {
    return { [OWNER_FIELD]: ownerId };
  }

  if (Object.prototype.hasOwnProperty.call(where, OWNER_FIELD)) {
    return where;
  }

  return {
    [Op.and]: [where, { [OWNER_FIELD]: ownerId }],
  };
};

const cloneInclude = (include) => {
  if (!include || typeof include !== "object") {
    return include;
  }

  const nextInclude = { ...include };

  if (Array.isArray(include.include)) {
    nextInclude.include = include.include.map(cloneInclude);
  }

  return nextInclude;
};

const scopeIncludeByOwner = (include, ownerId) => {
  const nextInclude = cloneInclude(include);

  if (!nextInclude || typeof nextInclude !== "object") {
    return nextInclude;
  }

  if (nextInclude.model?.rawAttributes?.[OWNER_FIELD]) {
    nextInclude.where = mergeOwnerWhere(nextInclude.where, ownerId);
    if (nextInclude.required === undefined) {
      nextInclude.required = false;
    }
  }

  if (Array.isArray(nextInclude.include)) {
    nextInclude.include = nextInclude.include.map((childInclude) =>
      scopeIncludeByOwner(childInclude, ownerId)
    );
  }

  return nextInclude;
};

const resolveOwnerId = (options = {}) => options.ownerId || getCurrentOwnerId();

const scopeOptionsByOwner = (options = {}) => {
  const ownerId = resolveOwnerId(options);
  if (!ownerId || options.skipOwnership) {
    return options;
  }

  options.where = mergeOwnerWhere(options.where, ownerId);

  if (Array.isArray(options.include)) {
    options.include = options.include.map((include) => scopeIncludeByOwner(include, ownerId));
  }

  return options;
};

const assignOwnerToInstance = (instance, options = {}) => {
  const ownerId = resolveOwnerId(options);
  if (!ownerId || !instance?.isNewRecord || instance[OWNER_FIELD]) {
    return;
  }

  instance.setDataValue(OWNER_FIELD, ownerId);
};

const assignOwnerToInstances = (instances, options = {}) => {
  const ownerId = resolveOwnerId(options);
  if (!ownerId || !Array.isArray(instances)) {
    return;
  }

  instances.forEach((instance) => {
    if (!instance?.[OWNER_FIELD]) {
      instance?.setDataValue(OWNER_FIELD, ownerId);
    }
  });
};

const ensureOwnershipAttribute = (model) => {
  if (model.rawAttributes?.[OWNER_FIELD]) {
    return;
  }

  model.rawAttributes[OWNER_FIELD] = {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: "Users",
      key: "id",
    },
  };

  const indexes = Array.isArray(model.options.indexes) ? [...model.options.indexes] : [];
  const hasOwnerIndex = indexes.some(
    (index) => Array.isArray(index.fields) && index.fields.length === 1 && index.fields[0] === OWNER_FIELD
  );

  if (!hasOwnerIndex) {
    indexes.push({ fields: [OWNER_FIELD] });
  }

  model.options.indexes = indexes;
  model.refreshAttributes();
};

export const applyOwnershipToModels = (userModel, models) => {
  models.forEach((model) => {
    if (!model || model.__ownershipApplied) {
      return;
    }

    ensureOwnershipAttribute(model);

    model.belongsTo(userModel, {
      foreignKey: OWNER_FIELD,
      as: "owner",
      onDelete: "SET NULL",
    });

    model.addHook("beforeValidate", "ownership:assign-on-validate", assignOwnerToInstance);
    model.addHook("beforeCreate", "ownership:assign-on-create", assignOwnerToInstance);
    model.addHook("beforeBulkCreate", "ownership:assign-on-bulk-create", assignOwnerToInstances);
    model.addHook("beforeFind", "ownership:scope-on-find", scopeOptionsByOwner);
    model.addHook("beforeCount", "ownership:scope-on-count", scopeOptionsByOwner);
    model.addHook("beforeBulkUpdate", "ownership:scope-on-bulk-update", scopeOptionsByOwner);
    model.addHook("beforeBulkDestroy", "ownership:scope-on-bulk-destroy", scopeOptionsByOwner);

    model.__ownershipApplied = true;
  });
};

export const backfillLegacyOwnership = async (userModel, models) => {
  const totalUsers = await userModel.count();
  if (totalUsers !== 1) {
    if (totalUsers > 1) {
      console.warn(
        "Ownership backfill skipped: plusieurs utilisateurs existent deja, l'attribution automatique serait ambigue."
      );
    }
    return;
  }

  const legacyOwner = await userModel.findOne({
    attributes: ["id", "email", "username"],
    order: [["createdAt", "ASC"]],
  });

  if (!legacyOwner) {
    return;
  }

  let updatedRows = 0;

  for (const model of models) {
    if (!model?.rawAttributes?.[OWNER_FIELD]) {
      continue;
    }

    const [count] = await model.update(
      { [OWNER_FIELD]: legacyOwner.id },
      {
        where: { [OWNER_FIELD]: null },
        hooks: false,
        skipOwnership: true,
      }
    );

    updatedRows += Number(count || 0);
  }

  if (updatedRows > 0) {
    console.log(
      `Ownership backfill completed: ${updatedRows} enregistrements historiques assignes a ${legacyOwner.email || legacyOwner.username || legacyOwner.id}.`
    );
  }
};
