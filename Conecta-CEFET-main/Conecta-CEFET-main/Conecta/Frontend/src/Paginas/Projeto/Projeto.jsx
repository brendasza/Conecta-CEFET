import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import VoltarButton from "../../Componentes/VoltarButton.jsx";
import ConteudoPost from "../../Componentes/ConteudoPost.jsx";
import SeguirButton from "../../Componentes/SeguirButton.jsx";
import CandidaturaBox from "../../Componentes/CandidaturaBox.jsx";
import GerenciarCandidatos from "../../Componentes/GerenciarCandidatos.jsx";
import InscricoesBox from "../../Componentes/InscricoesBox.jsx";
import HistoricoProjeto from "../../Componentes/HistoricoProjeto.jsx";
import ImagensProjeto from "../../Componentes/ImagensProjeto.jsx";
import Avatar from "../../Componentes/Avatar.jsx";
import {
  getUsuarioLogado,
  ehAluno,
  ehAdmin,
  buscarProjeto,
  publicarPost,
  excluirPost,
  aprovarPost,
  rejeitarPost,
  editarPost,
  alterarTipoIntegrante,
  responderConviteCoordenador,
  removerCoordenador,
  excluirProjeto,
  encerrarProjeto,
  alternarSeguir,
  ativarProjeto,
  listarProfessores,
  buscarAlunos,
  adicionarCoordenador,
  adicionarIntegrante,
  removerIntegrante,
} from "../../services/api.js";
import { getIniciais, formatarData, formatarDataHora, ROTULO_STATUS } from "../../utils/formato.js";
import "./Projeto.css";

const LIMITE_IMAGEM_MB = 10;
const LIMITE_VIDEO_MB = 200;

function Projeto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const usuarioLogado = getUsuarioLogado();

  const [dados, setDados] = useState(null); // { projeto, seguindo, candidatura }
  const [carregando, setCarregando] = useState(true);
  const [erroGeral, setErroGeral] = useState("");

  const [textoPost, setTextoPost] = useState("");
  const [arquivos, setArquivos] = useState([]);
  const [ehVaga, setEhVaga] = useState(false);
  const [quantidadeVagas, setQuantidadeVagas] = useState("");
  const [publicacoesAbertas, setPublicacoesAbertas] = useState(false);
  const [decisaoPostModal, setDecisaoPostModal] = useState(null);
  const [editandoPostId, setEditandoPostId] = useState(null);
  const [textoEdicaoPost, setTextoEdicaoPost] = useState("");
  const [coordParaRemover, setCoordParaRemover] = useState(null);
  const [erroPost, setErroPost] = useState("");
  const [avisoPost, setAvisoPost] = useState("");
  const [publicando, setPublicando] = useState(false);
  const [chaveInputArquivo, setChaveInputArquivo] = useState(0);

  const [professores, setProfessores] = useState([]);
  const [idNovoCoordenador, setIdNovoCoordenador] = useState("");
  const [buscaAluno, setBuscaAluno] = useState("");
  const [resultadoBusca, setResultadoBusca] = useState(null); // null = ainda não buscou
  const [erroEquipe, setErroEquipe] = useState("");

  const recarregar = useCallback(async () => {
    try {
      setDados(await buscarProjeto(id));
      setErroGeral("");
    } catch (e) {
      setDados(null);
      setErroGeral(e.status === 404 ? "" : e.message);
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const projeto = dados?.projeto;
  const ehCoordenador = Boolean(projeto?.coordenadores.some((c) => c.id === usuarioLogado?.id));
  const admin = ehAdmin(usuarioLogado);
  const ativo = projeto?.status === "ativo";
  const ehIntegrante = Boolean(
    ehAluno(usuarioLogado) && projeto?.integrantes.some((i) => i.id === usuarioLogado?.id)
  );
  const podePublicar = ehCoordenador || (ehIntegrante && projeto?.status !== "cancelado");
  const postsPendentes = dados?.postsPendentes || [];
  useEffect(() => {
    if (ehCoordenador) listarProfessores().then(setProfessores).catch(() => {});
  }, [ehCoordenador]);

  if (carregando) {
    return (
      <div className="projeto-page">
        <div className="projeto-container">
          <VoltarButton />
          <p>Carregando atividade acadêmica...</p>
  
      </div>

      </div>
    );
  }

  if (!projeto) {
    return (
      <div className="projeto-page">
        <div className="projeto-container">
          <VoltarButton />
          <h1>Atividade acadêmica não encontrada</h1>
          <p>{erroGeral || "Essa atividade acadêmica não existe ou foi removida."}</p>
  
      </div>

      </div>
    );
  }

  async function handleSeguir() {
    try {
      const { seguindo } = await alternarSeguir(id);
      setDados((d) => ({ ...d, seguindo }));
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function handleExcluirProjeto() {
    const aviso = admin
      ? "Desativar esta atividade acadêmica? Ela some para os usuários, mas você pode ativar novamente."
      : "Excluir esta atividade acadêmica e todas as suas publicações? Essa ação não pode ser desfeita.";
    if (!window.confirm(aviso)) return;
    try {
      await excluirProjeto(id);
      navigate(admin ? "/admin" : "/");
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function handleAtivar() {
    try {
      await ativarProjeto(id);
      await recarregar();
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function handleEncerrar() {
    if (!window.confirm("Encerrar a atividade acadêmica? Ela deixará de receber candidaturas e novas aprovações.")) return;
    try {
      await encerrarProjeto(id);
      await recarregar();
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function handleExcluirPost(postId) {
    if (!window.confirm("Excluir esta publicação?")) return;
    try {
      await excluirPost(id, postId);
      await recarregar();
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  function handleEscolherArquivos(evento) {
    const escolhidos = Array.from(evento.target.files);
    setErroPost("");

    for (const arquivo of escolhidos) {
      const ehImagem = arquivo.type.startsWith("image/");
      const ehVideo = arquivo.type.startsWith("video/");
      const tamanhoMb = arquivo.size / (1024 * 1024);

      if (!ehImagem && !ehVideo) {
        setErroPost(`"${arquivo.name}" não é uma foto nem um vídeo.`);
        return;
      }
      if (ehImagem && tamanhoMb > LIMITE_IMAGEM_MB) {
        setErroPost(`A foto "${arquivo.name}" passa de ${LIMITE_IMAGEM_MB} MB.`);
        return;
      }
      if (ehVideo && tamanhoMb > LIMITE_VIDEO_MB) {
        setErroPost(`O vídeo "${arquivo.name}" passa de ${LIMITE_VIDEO_MB} MB.`);
        return;
      }
    }

    setArquivos((atuais) => [...atuais, ...escolhidos].slice(0, 6));
    setChaveInputArquivo((chave) => chave + 1);
  }

  function removerArquivo(indice) {
    setArquivos((atuais) => atuais.filter((_, i) => i !== indice));
  }

  async function handlePublicar(evento) {
    evento.preventDefault();
    setErroPost("");

    if (!textoPost.trim() && arquivos.length === 0) {
      setErroPost("Escreva algo ou anexe uma foto ou vídeo.");
      return;
    }

   
    setPublicando(true);
    setAvisoPost("");
    try {
      const resposta = await publicarPost(id, { texto: textoPost, ehVaga, vagas: quantidadeVagas, arquivos });
      if (resposta.status === "pendente") {
        setAvisoPost("Publicação enviada! Ela vai para o feed assim que o orientador aprovar.");
      }
      setTextoPost("");
      setArquivos([]);
      setEhVaga(false);
      setQuantidadeVagas("");
      await recarregar();
    } catch (e) {
      setErroPost(e.message);
    } finally {
      setPublicando(false);
    }
  }

  async function handleDecidirPost(postId, aprovar) {
    setErroGeral("");
    try {
      await (aprovar ? aprovarPost(id, postId) : rejeitarPost(id, postId));
      await recarregar();
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function handleSalvarEdicaoPost(postId) {
    if (!textoEdicaoPost.trim()) return;
    setErroGeral("");
    try {
      await editarPost(id, postId, textoEdicaoPost);
      setEditandoPostId(null);
      setTextoEdicaoPost("");
      await recarregar();
    } catch (e) {
      setErroGeral(e.message);
    }
  }

  async function executarEquipe(acao) {
    setErroEquipe("");
    try {
      await acao();
      await recarregar();
    } catch (e) {
      setErroEquipe(e.message);
    }
  }

  function handleAlterarTipoIntegrante(idAluno, tipoParticipacao) {
    executarEquipe(() => alterarTipoIntegrante(id, idAluno, tipoParticipacao));
  }

  function handleAdicionarCoordenador(evento) {
    evento.preventDefault();
    executarEquipe(async () => {
      await adicionarCoordenador(id, Number(idNovoCoordenador));
      setIdNovoCoordenador("");
    });
  }

  async function handleBuscarAluno(evento) {
    evento.preventDefault();
    setErroEquipe("");
    try {
      setResultadoBusca(await buscarAlunos(buscaAluno.trim()));
    } catch (e) {
      setErroEquipe(e.message);
    }
  }

  function handleAlterarTipoIntegrante(idAluno, tipoParticipacao) {
    executarEquipe(() => alterarTipoIntegrante(id, idAluno, tipoParticipacao));
  }

  function handleAdicionarAluno(aluno) {
    executarEquipe(async () => {
      await adicionarIntegrante(id, aluno.id);
      setBuscaAluno("");
      setResultadoBusca(null);
    });
  }

  function handleRemoverIntegrante(idAluno) {
    if (!window.confirm("Remover este aluno da atividade acadêmica?")) return;
    executarEquipe(() => removerIntegrante(id, idAluno));
  }

  const professoresDisponiveis = professores.filter(
    (p) => !projeto.coordenadores.some((c) => c.id === p.id)
  );

  return (
    <div className="projeto-page">
      <div className="projeto-container">
        <VoltarButton to="/" texto="Voltar para o feed" />

        {/* CABEÇALHO */}
        <section className="projeto-header-card">
          <ImagensProjeto
            projeto={projeto}
            podeEditar={ehCoordenador && projeto.status !== "cancelado"}
            onAtualizar={recarregar}
          />

          <div className="projeto-header-topo">
            <div className="projeto-header-tags">
              <span className="tag-area">{projeto.area}</span>
              <span className="tag-tipo">{projeto.tipo}</span>
              {projeto.status !== "ativo" && (
                <span className={`pg-badge ${projeto.status}`}>{ROTULO_STATUS[projeto.status]}</span>
              )}
      
      </div>

            <div className="projeto-header-acoes">
              {usuarioLogado && <SeguirButton seguindo={dados.seguindo} onClick={handleSeguir} />}

              {ehCoordenador && ativo && (
                <>
                  <Link to={`/projetos/${id}/editar`} className="pg-btn sec">Editar</Link>
                  <button type="button" className="pg-btn sec" onClick={handleEncerrar}>Encerrar</button>
                </>
              )}

              {admin && projeto.status === "cancelado" && (
                <button type="button" className="pg-btn" onClick={handleAtivar}>Ativar atividade</button>
              )}
      
      </div>
    
      </div>

          <h1>{projeto.nome}</h1>

          {projeto.tags.length > 0 && (
            <div className="projeto-tags-linha">
              {projeto.tags.map((tag) => (
                <span key={tag} className="tag-assunto">#{tag}</span>
              ))}
      
      </div>
          )}

          {erroGeral && <p className="erro-post">{erroGeral}</p>}

          {dados.conviteCoordenador && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
                padding: "12px 16px",
                marginBottom: "14px",
                borderRadius: "10px",
                background: "#eef3ff",
                border: "1px solid #cfe0fc",
              }}
            >
              <span style={{ color: "#16264d", fontSize: "14.5px", fontWeight: 600 }}>
                Você foi convidado para cocoordenar este projeto.
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="pg-btn"
                  onClick={() => executarEquipe(() => responderConviteCoordenador(id, true))}
                >
                  Aceitar
                </button>
                <button
                  type="button"
                  className="pg-btn sec"
                  onClick={() => executarEquipe(() => responderConviteCoordenador(id, false))}
                >
                  Recusar
                </button>
        
      </div>
      
      </div>
          )}

          <div className="projeto-objetivo">
            <h3>Objetivo</h3>
            <p>{projeto.objetivo}</p>
    
      </div>

          {projeto.descricao && (
            <div className="projeto-descricao">
              <h3>Sobre a atividade acadêmica</h3>
              <p>{projeto.descricao}</p>
      
      </div>
          )}

          <div className="projeto-info-grid">
            <div>
              <span>Inscrições</span>
              {(() => {
                let texto = "Não está com inscrições abertas";
                let cor = "#111827";

                if (ativo && projeto.vagasTotais != null) {
                  const agora = new Date();
                  const inicio = projeto.inicioInscricao ? new Date(projeto.inicioInscricao) : null;
                  const fim = projeto.fimInscricao ? new Date(projeto.fimInscricao) : null;
                  const quinzeDiasMs = 15 * 24 * 60 * 60 * 1000;

                  if (inicio && inicio > agora) {
                    texto = "Em breve";
                    cor = "#b45309";
                  } else if (fim && fim < agora) {
                    if (agora - fim <= quinzeDiasMs) {
                      texto = "Encerradas";
                      cor = "#b91c1c";
                    } else {
                      texto = "Não está com inscrições abertas";
                      cor = "#111827";
                    }
                  } else if (projeto.vagasOcupadas >= projeto.vagasTotais) {
                    texto = "Encerradas";
                    cor = "#b91c1c";
                  } else {
                    texto = "Em andamento";
                    cor = "#15803d";
                  }
                }

                return <strong style={{ color: cor }}>{texto}</strong>;
              })()}
      
      </div>
    
      </div>
        </section>

        <div className="projeto-grid">
          {/* COLUNA PRINCIPAL */}
          <section className="projeto-coluna-principal">
            {ehAluno(usuarioLogado) && (
              <CandidaturaBox projeto={projeto} candidatura={dados.candidatura} onMudou={recarregar} />
            )}

            {ehCoordenador && ativo && <InscricoesBox projeto={projeto} onMudou={recarregar} />}

            {ehCoordenador && <GerenciarCandidatos projeto={projeto} onMudou={recarregar} />}

            <div className="projeto-secao-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
                <h2 style={{ margin: 0 }}>Publicações</h2>
                {projeto.posts.length > 0 && (
                  <button
                    type="button"
                    className="pg-btn sec"
                    onClick={() => setPublicacoesAbertas((v) => !v)}
                  >
                    {publicacoesAbertas ? "Ocultar publicações" : `Ver publicações (${projeto.posts.length})`}
                  </button>
                )}
        
      </div>

              {podePublicar && (
                <form onSubmit={handlePublicar} className="form-post">
                  <textarea
                    placeholder="Compartilhe uma novidade, cole um link..."
                    value={textoPost}
                    onChange={(e) => setTextoPost(e.target.value)}
                    rows={3}
                  />

                  {!ehCoordenador && (
                    <p className="aviso-aprovacao">
                      Suas publicações passam pela aprovação do orientador antes de aparecer no feed.
                    </p>
                  )}

                  {arquivos.length > 0 && (
                    <ul className="arquivos-selecionados">
                      {arquivos.map((arquivo, indice) => (
                        <li key={`${arquivo.name}-${indice}`}>
                          <span>{arquivo.name}</span>
                          <button type="button" onClick={() => removerArquivo(indice)} aria-label={`Remover ${arquivo.name}`}>
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="form-post-opcoes">
                    <label className="botao-anexar">
                      Adicionar foto ou vídeo
                      <input
                        key={chaveInputArquivo}
                        type="file"
                        accept="image/*,video/*"
                        multiple
                        onChange={handleEscolherArquivos}
                      />
                    </label>

                    {ehCoordenador && (
                      <label className="opcao-vaga">
                        <input type="checkbox" checked={ehVaga} onChange={(e) => setEhVaga(e.target.checked)} />
                        Esta publicação é uma vaga aberta
                      </label>
                    )}

                    {ehCoordenador && ehVaga && (
                      <input
                        type="number"
                        min="1"
                        className="campo-vagas"
                        placeholder="Nº de vagas"
                        value={quantidadeVagas}
                        onChange={(e) => setQuantidadeVagas(e.target.value)}
                      />
                    )}
            
      </div>

                  {erroPost && <p className="erro-post">{erroPost}</p>}
                  {avisoPost && <p className="aviso-post-enviado">{avisoPost}</p>}

                  <button type="submit" className="botao-publicar" disabled={publicando}>
                    {publicando
                      ? "Enviando..."
                      : ehCoordenador
                        ? "Publicar no feed"
                        : "Enviar para aprovação"}
                  </button>
                </form>
              )}

              {/* Publicações que ainda aguardam aprovação ou foram rejeitadas */}
              {postsPendentes.length > 0 && (
                <div className="posts-pendentes">
                  <h3>{ehCoordenador ? "Aguardando sua aprovação" : "Suas publicações"}</h3>

                  {postsPendentes.map((post) => (
                    <article key={post.id} className="post-card post-pendente">
                      <Avatar className="post-avatar" nome={post.autorNome} foto={post.autorFoto} />
                      <div className="post-conteudo">
                        <div className="post-cabecalho">
                          <strong>{post.autorNome}</strong>
                          <span>{formatarData(post.data)}</span>
                          <span className={`selo-post ${post.status}`}>
                            {post.status === "rejeitado" ? "Não aprovada" : "Aguardando aprovação"}
                          </span>
                  
      </div>

                        <ConteudoPost post={post} />

                        <div className="post-decisao">
                          {ehCoordenador && post.status === "pendente" && (
                            <>
                              <button type="button" className="pg-btn" onClick={() => setDecisaoPostModal({ postId: post.id, aprovar: true })}>
                                Aprovar
                              </button>
                              <button type="button" className="pg-btn sec" onClick={() => setDecisaoPostModal({ postId: post.id, aprovar: false })}>
                                Rejeitar
                              </button>
                            </>
                          )}
                          {!ehCoordenador && (
                            <button type="button" className="botao-excluir-post" onClick={() => handleExcluirPost(post.id)}>
                              Excluir
                            </button>
                          )}
                  
      </div>
                
      </div>
                    </article>
                  ))}
          
      </div>
              )}

              {projeto.posts.length === 0 ? (
                <p className="vazio-mensagem">Ainda não há publicações neste projeto.</p>
              ) : publicacoesAbertas && (
                <div className="lista-posts">
                  {projeto.posts.map((post) => (
                    <article key={post.id} className="post-card">
                      <Avatar className="post-avatar" nome={post.autorNome} foto={post.autorFoto} />
                      <div className="post-conteudo">
                        <div className="post-cabecalho">
                          <strong>{post.autorNome}</strong>
                          <span>{formatarData(post.data)}</span>

                          {usuarioLogado && Number(post.autorId) === Number(usuarioLogado.id) && (
                            <button
                              type="button"
                              className="botao-excluir-post"
                              onClick={() => {
                                setEditandoPostId(post.id);
                                setTextoEdicaoPost(post.texto || "");
                              }}
                              aria-label="Editar publicação"
                            >
                              Editar
                            </button>
                          )}

                          {(ehCoordenador || admin) && (
                            <button
                              type="button"
                              className="botao-excluir-post"
                              onClick={() => handleExcluirPost(post.id)}
                              aria-label="Excluir publicação"
                            >
                              Excluir
                            </button>
                          )}
                  
      </div>
                        {editandoPostId === post.id ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                            <textarea
                              rows={3}
                              maxLength={5000}
                              value={textoEdicaoPost}
                              onChange={(e) => setTextoEdicaoPost(e.target.value)}
                              style={{ width: "100%", padding: "10px", borderRadius: "8px", border: "1px solid #d7e0f5", fontFamily: "inherit" }}
                            />
                            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                              <button
                                type="button"
                                className="pg-btn sec"
                                onClick={() => setEditandoPostId(null)}
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                className="pg-btn"
                                disabled={!textoEdicaoPost.trim()}
                                onClick={() => handleSalvarEdicaoPost(post.id)}
                              >
                                Salvar
                              </button>
                      
      </div>
                    
      </div>
                        ) : (
                          <ConteudoPost post={post} />
                        )}
                
      </div>
                    </article>
                  ))}
          
      </div>
              )}
      
      </div>

            {/* LINHA DO TEMPO (editável pelo coordenador: ano + o que aconteceu) */}
            <HistoricoProjeto projeto={projeto} podeEditar={ehCoordenador} onMudou={recarregar} />
          </section>

          {/* COLUNA LATERAL: EQUIPE */}
          <aside className="projeto-coluna-lateral">
            <div className="projeto-secao-card">
              <h2>Coordenadores</h2>
              <ul className="lista-membros">
                {projeto.coordenadores.map((c, idx) => (
                  <li key={c.id}>
                    <span className="membro-avatar">{getIniciais(c.nome)}</span>
                    <span className="membro-info">
                      <Link to={`/usuarios/${c.id}`} className="membro-link">{c.nome}</Link>
                      <small style={{ color: "#1748dc", fontWeight: 600 }}>
                        {idx === 0 ? "Coordenador" : "Cocoordenador"}
                      </small>
                    </span>
                    {ehCoordenador && Number(c.id) !== Number(usuarioLogado?.id) && (
                      <button
                        type="button"
                        className="botao-remover-membro"
                        onClick={() => setCoordParaRemover(c)}
                        aria-label={`Remover ${c.nome}`}
                      >
                        ×
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              {ehCoordenador && ativo && (
                <form onSubmit={handleAdicionarCoordenador} className="form-adicionar">
                  <select value={idNovoCoordenador} onChange={(e) => setIdNovoCoordenador(e.target.value)}>
                    <option value="">Adicionar coordenador...</option>
                    {professoresDisponiveis.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                  <button type="submit" disabled={!idNovoCoordenador}>Adicionar</button>
                </form>
              )}
      
      </div>

            <div className="projeto-secao-card">
              <h2>Alunos participantes</h2>

              {projeto.integrantes.length === 0 ? (
                <p className="vazio-mensagem">Nenhum aluno participando ainda.</p>
              ) : (
                <ul className="lista-membros">
                  {projeto.integrantes.map((i) => (
                    <li key={i.id}>
                      <span className="membro-avatar">{getIniciais(i.nome)}</span>
                      <span className="membro-info">
                        <Link to={`/usuarios/${i.id}`} className="membro-link">{i.nome}</Link>
                        {i.matricula && ehCoordenador && <small>Matrícula {i.matricula}</small>}
                        {i.tipoParticipacao && (
                          <small style={{ color: "#1748dc", fontWeight: 600 }}>
                            {i.tipoParticipacao === "bolsista" ? "Bolsista" : "Voluntário"}
                          </small>
                        )}
                      </span>

                      {ehCoordenador && (
                        <select
                          value={i.tipoParticipacao || ""}
                          onChange={(e) => handleAlterarTipoIntegrante(i.id, e.target.value)}
                          aria-label={`Classificar ${i.nome}`}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "8px",
                            border: "1px solid #d7e0f5",
                            background: "#f8fafd",
                            fontSize: "12.5px",
                            color: "#16264d",
                          }}
                        >
                          <option value="">Classificar...</option>
                          <option value="bolsista">Bolsista</option>
                          <option value="voluntario">Voluntário</option>
                        </select>
                      )}

                      {ehCoordenador && (
                        <button
                          type="button"
                          className="botao-remover-membro"
                          onClick={() => handleRemoverIntegrante(i.id)}
                          aria-label={`Remover ${i.nome}`}
                        >
                          ×
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {ehCoordenador && ativo && (
                <div className="busca-aluno">
                  <form onSubmit={handleBuscarAluno} className="form-adicionar">
                    <input
                      type="text"
                      value={buscaAluno}
                      onChange={(e) => {
                        setBuscaAluno(e.target.value);
                        setResultadoBusca(null);
                      }}
                      placeholder="Nome ou matrícula do aluno"
                    />
                    <button type="submit" disabled={buscaAluno.trim().length < 2}>Buscar</button>
                  </form>

                  {resultadoBusca && resultadoBusca.length === 0 && (
                    <p className="busca-aluno-vazio">
                      Nenhum aluno encontrado. Confira o nome ou a matrícula.
                    </p>
                  )}

                  {resultadoBusca &&
                    resultadoBusca.map((aluno) => {
                      const jaParticipa = projeto.integrantes.some((i) => i.id === aluno.id);

                      return (
                        <div key={aluno.id} className="resultado-aluno">
                          <span className="resultado-aluno-dados">
                            {aluno.nome}
                            <small>Matrícula {aluno.matricula} · {aluno.curso}</small>
                          </span>

                          {jaParticipa ? (
                            <span className="resultado-aluno-ja">Já participa</span>
                          ) : (
                            <button type="button" onClick={() => handleAdicionarAluno(aluno)}>
                              Adicionar
                            </button>
                          )}
                  
      </div>
                      );
                    })}
          
      </div>
              )}

              {erroEquipe && <p className="erro-post">{erroEquipe}</p>}
      
      </div>
          </aside>
  
      </div>

        {admin && projeto.status !== "cancelado" && (
          <div className="projeto-rodape-acoes">
            <button type="button" className="botao-excluir-projeto" onClick={handleExcluirProjeto}>
              Desativar atividade
            </button>
    
      </div>
        )}

        {decisaoPostModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              background: "rgba(16, 28, 56, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => setDecisaoPostModal(null)}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                padding: "22px 24px",
                maxWidth: "400px",
                width: "100%",
                boxShadow: "0 12px 32px rgba(16, 28, 56, 0.2)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: "0 0 8px", color: "#16264d", fontSize: "17px" }}>
                {decisaoPostModal.aprovar ? "Confirmar aprovação" : "Confirmar rejeição"}
              </h3>
              <p style={{ margin: "0 0 18px", color: "#475569", fontSize: "14.5px", lineHeight: 1.5 }}>
                {decisaoPostModal.aprovar
                  ? "Tem certeza que deseja aprovar esta publicação? Ela ficará visível no feed do projeto."
                  : "Tem certeza que deseja rejeitar esta publicação?"}
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="pg-btn sec"
                  onClick={() => setDecisaoPostModal(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className={decisaoPostModal.aprovar ? "pg-btn" : "pg-btn perigo"}
                  onClick={() => {
                    const { postId, aprovar } = decisaoPostModal;
                    setDecisaoPostModal(null);
                    handleDecidirPost(postId, aprovar);
                  }}
                >
                  {decisaoPostModal.aprovar ? "Aprovar" : "Rejeitar"}
                </button>
        
      </div>
      
      </div>
    
      </div>
        )}
        {coordParaRemover && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              background: "rgba(16, 28, 56, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => setCoordParaRemover(null)}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                padding: "22px 24px",
                maxWidth: "400px",
                width: "100%",
                boxShadow: "0 12px 32px rgba(16, 28, 56, 0.2)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: "0 0 8px", color: "#16264d", fontSize: "17px" }}>
                Remover cocoordenador
              </h3>
              <p style={{ margin: "0 0 18px", color: "#475569", fontSize: "14.5px", lineHeight: 1.5 }}>
                Tem certeza que deseja remover <strong>{coordParaRemover.nome}</strong> da cocoordenação?
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="pg-btn sec"
                  onClick={() => setCoordParaRemover(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="pg-btn perigo"
                  onClick={() => {
                    const alvo = coordParaRemover.id;
                    setCoordParaRemover(null);
                    executarEquipe(() => removerCoordenador(id, alvo));
                  }}
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Projeto;
