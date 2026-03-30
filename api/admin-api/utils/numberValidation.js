import { errorHandler } from "../../utils/error.js";

const NUMBER_PATTERN = /^-?\d+(?:[.,]\d+)?$/;

export const normalizeNumberInput = (value) => {
  if (value === undefined || value === null) return null;

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!NUMBER_PATTERN.test(trimmed)) return null;

    const parsed = Number(trimmed.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

export const ensureNumberInput = (value, label, options = {}) => {
  const {
    required = true,
    min,
    max,
    integer = false,
    defaultValue,
  } = options;

  const isEmptyValue =
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim().length === 0);

  if (isEmptyValue && defaultValue !== undefined) {
    return defaultValue;
  }

  if (isEmptyValue) {
    if (!required) return null;
    throw errorHandler(400, `${label} est requis`);
  }

  const parsed = normalizeNumberInput(value);

  if (parsed === null) {
    throw errorHandler(400, `${label} doit etre un nombre valide`);
  }

  if (integer && !Number.isInteger(parsed)) {
    throw errorHandler(400, `${label} doit etre un nombre entier`);
  }

  if (min !== undefined && parsed < min) {
    throw errorHandler(400, `${label} doit etre superieur ou egal a ${min}`);
  }

  if (max !== undefined && parsed > max) {
    throw errorHandler(400, `${label} doit etre inferieur ou egal a ${max}`);
  }

  return parsed;
};

export const ensureOptionalNumberInput = (value, label, options = {}) => {
  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim().length === 0)
  ) {
    return undefined;
  }

  return ensureNumberInput(value, label, { ...options, required: true });
};
