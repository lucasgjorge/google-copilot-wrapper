import { Logo } from "../../../components/ui/Logo";
import { SearchBox } from "../../../components/ui/SearchBox";

interface HomeScreenProps {
  input: string;
  onInputChange: (value: string) => void;
  onSearch: (text: string) => void;
}

export function HomeScreen({ input, onInputChange, onSearch }: HomeScreenProps) {
  return (
    <main className="home">
      <Logo />
      <SearchBox
        value={input}
        placeholder="Pesquise ou pergunte qualquer coisa"
        onChange={onInputChange}
        onSubmit={() => onSearch(input)}
      />
      <div className="buttons">
        <button onClick={() => onSearch(input)} disabled={!input.trim()}>
          Pesquisa GoogleCopy
        </button>
        <button onClick={() => onSearch("Me conte uma curiosidade interessante")}>Estou com sorte</button>
      </div>
    </main>
  );
}
