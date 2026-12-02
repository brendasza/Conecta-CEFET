USE conecta_cefet;
SET NAMES utf8mb4;

ALTER TABLE usuario
    ADD COLUMN foto_perfil VARCHAR(255) NULL;

ALTER TABLE atividade_post
    ADD COLUMN status ENUM('pendente', 'aprovado', 'rejeitado') NOT NULL DEFAULT 'aprovado',
    ADD COLUMN id_decisor BIGINT UNSIGNED NULL,
    ADD COLUMN data_decisao DATETIME NULL,
    ADD CONSTRAINT fk_post_decisor FOREIGN KEY (id_decisor)
        REFERENCES usuario (id_usuario) ON DELETE SET NULL,
    ADD INDEX idx_post_status (id_atividade, status, data_publicacao);