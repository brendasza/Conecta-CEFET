import { useState } from "react";
import { normalizar } from "../utils/formato.js";
import "./TagsInput.css";

// Com a prop "opcoes", só é possível escolher tags da lista.
// Sem ela, o campo continua livre (como em "Editar perfil").
function TagsInput({
  tags,
  onChange,
  minimo = 0,
  maximo = 8,
  placeholder = "Digite e pressione Enter",
  opcoes,
}) {
  const [texto, setTexto] = useState("");
  const [aberto, setAberto] = useState(false);

  const lotado = tags.length >= maximo;
  const busca = normalizar(texto);
  const escolhidas = new Set(tags.map((t) => normalizar(t)));

  // compara sem acento e sem diferenciar maiúsculas; quem começa com o texto vem primeiro
  const sugestoes = opcoes
    ? opcoes
        .filter((o) => !escolhidas.has(normalizar(o)) && normalizar(o).includes(busca))
        .sort((a, b) => normalizar(b).startsWith(busca) - normalizar(a).startsWith(busca))
    : [];

  function adicionar(valor) {
    let limpo = valor.replace(/,/g, "").trim();
    if (!limpo || lotado) return;

    if (opcoes) {
      limpo = opcoes.find((o) => normalizar(o) === normalizar(limpo));
      if (!limpo) return;
    }

    if (!escolhidas.has(normalizar(limpo))) {
      onChange([...tags, limpo]);
    }
    setTexto("");
  }

  function remover(tag) {
    onChange(tags.filter((t) => t !== tag));
  }

  function handleKeyDown(evento) {
    if (evento.key === "Enter" || evento.key === ",") {
      evento.preventDefault();
      // Enter escolhe a primeira sugestão
      adicionar(opcoes ? (busca ? sugestoes[0] ?? "" : "") : texto);
    } else if (evento.key === "Escape") {
      setAberto(false);
    } else if (evento.key === "Backspace" && !texto && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  }

  const faltam = Math.max(minimo - tags.length, 0);

  return (
    <div className="tags-input">
      <div className="tags-input-campo">
        {tags.map((tag) => (
          <span className="tags-input-tag" key={tag}>
            {tag}
            <button
              type="button"
              onClick={() => remover(tag)}
              aria-label={`Remover ${tag}`}
            >
              ×
            </button>
          </span>
        ))}

        <input
          type="text"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          onClick={() => setAberto(true)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            adicionar(texto);
            setAberto(false);
          }}
          placeholder={lotado ? "" : placeholder}
          disabled={lotado}
        />
      </div>

      {opcoes && aberto && !lotado && (
        <div className="tags-input-sugestoes">
          {sugestoes.map((opcao) => (
            <button
              type="button"
              key={opcao}
              // impede o campo de perder o foco antes do clique
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault();
                adicionar(opcao);
              }}
            >
              {opcao}
            </button>
          ))}
          {sugestoes.length === 0 && <span>Nenhuma tag encontrada.</span>}
        </div>
      )}

      <small className={`tags-input-ajuda${faltam > 0 ? " pendente" : ""}`}>
        {faltam > 0
          ? `Adicione mais ${faltam} tag${faltam === 1 ? "" : "s"} (mínimo ${minimo}). `
          : ""}
        {tags.length}/{maximo} ·{" "}
        {opcoes ? "escolha na lista" : "Enter ou vírgula para adicionar"}
      </small>
    </div>
  );
}

export default TagsInput;