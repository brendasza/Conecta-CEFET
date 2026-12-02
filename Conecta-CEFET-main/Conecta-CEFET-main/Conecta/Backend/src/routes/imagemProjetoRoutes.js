// Foto de perfil e foto de capa das atividades acadêmicas
import { Router } from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import pool from "../config/database.js";
import { autenticar, exigirTipo } from "../middlewares/autenticar.js";
import { PASTA_UPLOADS, LIMITE_IMAGEM } from "../middlewares/upload.js";
import * as ProjetoRepository from "../repositories/ProjetoRepository.js";
import { invalido, proibido, naoEncontrado } from "../utils/erros.js";
import { inteiroPositivo } from "../utils/texto.js";

const COLUNAS = { perfil: "foto_perfil", capa: "foto_capa" };
const EXTENSOES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const upload = multer({
  storage: multer.diskStorage({
    destination: PASTA_UPLOADS,
    filename: (req, arquivo, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXTENSOES[arquivo.mimetype]}`),
  }),
  limits: { fileSize: LIMITE_IMAGEM, files: 1 },
  fileFilter: (req, arquivo, cb) => {
    if (!Object.hasOwn(EXTENSOES, arquivo.mimetype)) return cb(invalido("Envie uma foto JPG, PNG ou WEBP"));
    cb(null, true);
  },
});

// confere a permissão ANTES de salvar o arquivo
async function verificar(req, res, next) {
  const id = inteiroPositivo(req.params.id, "id");
  if (!Object.hasOwn(COLUNAS, req.params.tipo)) throw invalido("Tipo de foto inválido");

  const projeto = await ProjetoRepository.buscarBruto(id);
  if (!projeto || projeto.status === "cancelado") throw naoEncontrado("Atividade não encontrada");
  if (!(await ProjetoRepository.ehCoordenador(id, req.usuario.id))) {
    throw proibido("Apenas os coordenadores podem alterar as fotos");
  }

  req.atividade = { id, coluna: COLUNAS[req.params.tipo], anterior: projeto[COLUNAS[req.params.tipo]] };
  next();
}

const apagar = async (url) => {
  if (url) await fs.unlink(path.join(PASTA_UPLOADS, path.basename(url))).catch(() => {});
};

async function gravar(req, res, url) {
  const { id, coluna, anterior } = req.atividade;
  await pool.query(`UPDATE atividade_academica SET ${coluna} = ? WHERE id_atividade = ?`, [url, id]);
  await apagar(anterior);
  res.json({ url });
}

const router = Router();
const coordenacao = [autenticar, exigirTipo("professor", "administrador"), verificar];

router.put("/projetos/:id/imagens/:tipo", ...coordenacao, upload.single("arquivo"), async (req, res) => {
  if (!req.file) throw invalido("Escolha uma foto");
  const url = `/uploads/${req.file.filename}`;
  try {
    await gravar(req, res, url);
  } catch (erro) {
    await apagar(url);
    throw erro;
  }
});

router.delete("/projetos/:id/imagens/:tipo", ...coordenacao, (req, res) => gravar(req, res, null));

export default router;