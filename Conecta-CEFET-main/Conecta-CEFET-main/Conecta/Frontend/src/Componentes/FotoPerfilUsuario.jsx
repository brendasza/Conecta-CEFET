import { useState } from "react";
import Avatar from "./Avatar.jsx";
import { enviarFotoUsuario, removerFotoUsuario } from "../services/api.js";
import "./FotoPerfilUsuario.css";

const FORMATOS = "image/jpeg,image/png,image/webp";
const LIMITE_MB = 10;

function FotoPerfilUsuario({ nome, foto, onMudou }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function executar(acao) {
    setErro("");
    setEnviando(true);
    try {
      onMudou(await acao());
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  function escolher(evento) {
    const arquivo = evento.target.files[0];
    evento.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    if (arquivo.size > LIMITE_MB * 1024 * 1024) {
      setErro(`A foto passa de ${LIMITE_MB} MB.`);
      return;
    }
    executar(() => enviarFotoUsuario(arquivo));
  }

  return (
    <div className="foto-usuario">
      <div className="foto-usuario-bola">
        <Avatar className="perfil-avatar" nome={nome} foto={foto} />
        <div className="foto-usuario-overlay">
          <label className="foto-usuario-lapis" title={foto ? "Trocar foto" : "Adicionar foto"}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <input type="file" accept={FORMATOS} hidden disabled={enviando} onChange={escolher} />
          </label>
          {foto && (
            <button
              type="button"
              className="foto-usuario-remover"
              title="Remover foto"
              disabled={enviando}
              onClick={() => executar(removerFotoUsuario)}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {enviando && <p className="foto-usuario-aviso">Salvando...</p>}
      {erro && <p className="foto-usuario-erro">{erro}</p>}
    </div>
  );
}

export default FotoPerfilUsuario;