import { useState } from "react";
import { enviarImagemProjeto, removerImagemProjeto, urlArquivo } from "../services/api.js";
import { getIniciais } from "../utils/formato.js";
import "./ImagensProjeto.css";

const FORMATOS = "image/jpeg,image/png,image/webp";
const LIMITE_MB = 10;

function ImagensProjeto({ projeto, podeEditar, onAtualizar }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function executar(acao) {
    setErro("");
    setEnviando(true);
    try {
      await acao();
      await onAtualizar();
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  function escolher(tipo, evento) {
    const arquivo = evento.target.files[0];
    evento.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (arquivo.size > LIMITE_MB * 1024 * 1024) {
      setErro(`A foto passa de ${LIMITE_MB} MB.`);
      return;
    }
    executar(() => enviarImagemProjeto(projeto.id, tipo, arquivo));
  }

  function botoes(tipo, temFoto, rotulo) {
    return (
      <>
        <label className="imagem-botao">
          {temFoto ? `Trocar ${rotulo}` : `Adicionar ${rotulo}`}
          <input type="file" accept={FORMATOS} disabled={enviando} onChange={(e) => escolher(tipo, e)} />
        </label>
        {temFoto && (
          <button
            type="button"
            className="imagem-botao"
            disabled={enviando}
            onClick={() => executar(() => removerImagemProjeto(projeto.id, tipo))}
          >
            Remover {rotulo}
          </button>
        )}
      </>
    );
  }

  function overlayEditar(campo, temFoto, rotulo) {
    if (!podeEditar) return null;
    return (
      <div className="imagem-overlay-acoes">
        <label className="imagem-overlay-lapis" title={`Alterar ${rotulo}`}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <input
            type="file"
            accept={FORMATOS}
            hidden
            disabled={enviando}
            onChange={(e) => escolher(campo, e)}
          />
        </label>
        {temFoto && (
          <button
            type="button"
            className="imagem-overlay-remover"
            title={`Remover ${rotulo}`}
            disabled={enviando}
            onClick={() => executar(() => removerImagemProjeto(projeto.id, campo))}
          >
            ×
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="imagens-projeto">
      <div className="imagens-capa">
        {projeto.fotoCapa && <img src={urlArquivo(projeto.fotoCapa)} alt="" />}
        {overlayEditar("capa", Boolean(projeto.fotoCapa), "capa")}
      </div>

      <div className="imagens-linha">
        <div className="imagens-perfil">
          {projeto.fotoPerfil ? (
            <img src={urlArquivo(projeto.fotoPerfil)} alt={`Foto de ${projeto.nome}`} />
          ) : (
            <span>{getIniciais(projeto.nome)}</span>
          )}
          {overlayEditar("perfil", Boolean(projeto.fotoPerfil), "foto")}
        </div>
      </div>

      {enviando && <p className="imagens-aviso">Salvando...</p>}
      {erro && <p className="imagens-aviso erro">{erro}</p>}
    </div>
  );
}

export default ImagensProjeto;