interface SearchBoxProps {
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function SearchBox({ value, placeholder, onChange, onSubmit }: SearchBoxProps) {
  return (
    <form
      className="searchbox"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <span className="icon" aria-hidden>
        🔍
      </span>
      <input
        autoFocus
        value={value}
        maxLength={2000}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Pesquisar"
      />
    </form>
  );
}
