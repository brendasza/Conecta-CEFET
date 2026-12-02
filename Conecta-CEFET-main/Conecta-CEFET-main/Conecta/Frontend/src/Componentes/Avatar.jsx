import { urlArquivo } from "../services/api.js";
import { getIniciais } from "../utils/formato.js";

// Mostra a foto da pessoa
function Avatar({ nome, foto, className = "" }) {
  return (
    <div className={className}>
      {foto ? (
        <img src={urlArquivo(foto)} alt={`Foto de ${nome}`} className="avatar-foto" />
      ) : (
        getIniciais(nome)
      )}
    </div>
  );
}

export default Avatar;