import { useEffect, useRef, useState } from 'react';

interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
}

const formatEditableValue = (value: number): string => {
  if (!value) return '';

  const roundedValue = Math.round((value + Number.EPSILON) * 100) / 100;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: Number.isInteger(roundedValue) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(roundedValue);
};

const groupIntegerDigits = (digits: string): string => {
  const normalized = digits.replace(/^0+(?=\d)/, '') || '0';
  return Number(normalized).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
};

export const CurrencyInput = ({ value, onChange, className, placeholder }: CurrencyInputProps) => {
  const [text, setText] = useState(() => formatEditableValue(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const lastEmittedValue = useRef(value);

  useEffect(() => {
    if (value !== lastEmittedValue.current) {
      lastEmittedValue.current = value;
      setText(formatEditableValue(value));
    }
  }, [value]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const cursor = input.selectionStart ?? input.value.length;
    const rawValue =
      input.value.length > text.length &&
      !text.includes(',') &&
      cursor > 0 &&
      input.value[cursor - 1] === '.'
        ? `${input.value.slice(0, cursor - 1)},${input.value.slice(cursor)}`
        : input.value;
    const digitsBeforeCursor = (rawValue.slice(0, cursor).match(/\d/g) || []).length;
    const commaBeforeCursor = rawValue.slice(0, cursor).includes(',');

    const cleaned = rawValue.replace(/[^\d,]/g, '');
    const commaIndex = cleaned.indexOf(',');
    const integerDigits = commaIndex === -1 ? cleaned : cleaned.slice(0, commaIndex);
    const decimalDigits = commaIndex === -1 ? '' : cleaned.slice(commaIndex + 1).replace(/,/g, '').slice(0, 2);
    const hasDecimalSeparator = commaIndex !== -1;
    const groupedInteger = integerDigits ? groupIntegerDigits(integerDigits) : '';
    const nextText = `${groupedInteger}${hasDecimalSeparator ? `,${decimalDigits}` : ''}`;

    const nextCursor = (() => {
      if (commaBeforeCursor && hasDecimalSeparator) return nextText.indexOf(',') + 1 + decimalDigits.length;
      if (digitsBeforeCursor === 0) return 0;
      let seenDigits = 0;
      for (let index = 0; index < nextText.length; index += 1) {
        if (/\d/.test(nextText[index])) seenDigits += 1;
        if (seenDigits === digitsBeforeCursor) return index + 1;
      }
      return nextText.length;
    })();

    setText(nextText);
    requestAnimationFrame(() => inputRef.current?.setSelectionRange(nextCursor, nextCursor));

    const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, '') || '0';
    const parsedValue = hasDecimalSeparator
      ? Number(`${normalizedInteger}.${decimalDigits || '0'}`)
      : Number(normalizedInteger);
    lastEmittedValue.current = parsedValue || 0;
    onChange(parsedValue || 0);
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={handleChange}
      className={className}
      placeholder={placeholder}
    />
  );
};
