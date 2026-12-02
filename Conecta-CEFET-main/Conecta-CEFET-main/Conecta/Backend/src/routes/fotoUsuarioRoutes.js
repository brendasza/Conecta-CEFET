// Foto de perfil do usuário (colocar, trocar e remover)
import { Router } from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import pool from "../config/database.js";
import { autenticar } from "../middlewares/autenticar.js";
import { PASTA_UPLOADS, LIMITE_IMAGEM } from "../middlewares/upload.js";
import { invalido } from "../utils/erros.js";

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

const apagar = async (url) => {
  if (url) await fs.unlink(path.join(PASTA_UPLOADS, path.basename(url))).catch(() => {});
};

async function gravar(idUsuario, url) {
  const [[atual]] = await pool.query("SELECT foto_perfil FROM usuario WHERE id_usuario = ?", [idUsuario]);
  await pool.query("UPDATE usuario SET foto_perfil = ? WHERE id_usuario = ?", [url, idUsuario]);
  await apagar(atual?.foto_perfil); // some com a foto antiga
}

const router = Router();

router.put("/me/foto", autenticar, upload.single("arquivo"), async (req, res) => {
  if (!req.file) throw invalido("Escolha uma foto");
  const url = `/uploads/${req.file.filename}`;
  try {
    await gravar(req.usuario.id, url);
    res.json({ url });
  } catch (erro) {
    await apagar(url);
    throw erro;
  }
});

router.delete("/me/foto", autenticar, async (req, res) => {
  await gravar(req.usuario.id, null);
  res.json({ url: null });
});

export default router;