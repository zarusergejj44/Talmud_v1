"use client";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <label className="search">
      <span className="search-mark">⌕</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Поиск по базе знаний"
        aria-label="Поиск по базе знаний"
      />
    </label>
  );
}
