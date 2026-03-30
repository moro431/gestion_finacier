import { InputNumber } from "antd";
import type { InputNumberProps } from "antd";
import type { ClipboardEvent, KeyboardEvent } from "react";

const CONTROL_KEYS = new Set([
  "Backspace",
  "Tab",
  "Enter",
  "Escape",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Delete",
  "Home",
  "End",
]);

const isModifierShortcut = (event: KeyboardEvent<HTMLInputElement>) =>
  event.ctrlKey || event.metaKey || event.altKey;

const isAllowedPasteText = (
  clipboardText: string,
  allowDecimal: boolean,
  allowNegative: boolean
) => {
  const normalized = clipboardText.trim().replace(/,/g, ".");

  if (!normalized) return true;

  const pattern = allowDecimal
    ? allowNegative
      ? /^-?\d*(?:\.\d*)?$/
      : /^\d*(?:\.\d*)?$/
    : allowNegative
      ? /^-?\d*$/
      : /^\d*$/;

  return pattern.test(normalized);
};

const isNumericPasteEvent = (
  event: ClipboardEvent<HTMLInputElement>,
  allowDecimal: boolean,
  allowNegative: boolean
) => {
  const pastedText = event.clipboardData.getData("text");
  return isAllowedPasteText(pastedText, allowDecimal, allowNegative);
};

const NumericInput = (props: InputNumberProps<number>) => {
  const { min, precision, onKeyDown, onPaste, className, size, ...rest } = props;
  const allowNegative = typeof min === "number" ? min < 0 : true;
  const allowDecimal = precision === undefined || precision > 0;
  const mergedClassName = [
    "rounded-2xl border-slate-200 bg-slate-50/85 shadow-sm transition-all hover:!border-emerald-300",
    "[&_.ant-input-number-input]:!h-11 [&_.ant-input-number-input]:!text-sm",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <InputNumber<number>
      {...rest}
      className={mergedClassName}
      min={min}
      precision={precision}
      size={size ?? "large"}
      inputMode={allowDecimal ? "decimal" : "numeric"}
      onKeyDown={(event) => {
        if (!CONTROL_KEYS.has(event.key) && !isModifierShortcut(event)) {
          const isDigit = /^[0-9]$/.test(event.key);
          const isDecimalKey = event.key === "." || event.key === ",";
          const isMinusKey = event.key === "-";

          if (!isDigit) {
            const currentValue = String(
              event.currentTarget.value ?? ""
            );

            const invalidDecimal =
              isDecimalKey &&
              (!allowDecimal || currentValue.includes(".") || currentValue.includes(","));
            const invalidMinus =
              isMinusKey &&
              (!allowNegative ||
                currentValue.includes("-") ||
                event.currentTarget.selectionStart !== 0);

            if ((!isDecimalKey && !isMinusKey) || invalidDecimal || invalidMinus) {
              event.preventDefault();
            }
          }
        }

        onKeyDown?.(event);
      }}
      onPaste={(event) => {
        if (!isNumericPasteEvent(event, allowDecimal, allowNegative)) {
          event.preventDefault();
        }

        onPaste?.(event);
      }}
    />
  );
};

export default NumericInput;
