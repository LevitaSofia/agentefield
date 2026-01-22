-- Schema do banco de dados SQLite
-- MVP Field Control + WhatsApp Bot

-- Tabela principal de orçamentos
CREATE TABLE IF NOT EXISTS orcamentos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fieldcontrol_id TEXT UNIQUE NOT NULL,
    cliente_nome TEXT,
    cliente_telefone TEXT,
    valor REAL,
    status TEXT DEFAULT 'APROVADO',
    aprovado_em DATETIME,
    atualizado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    responsavel TEXT,
    tags TEXT,
    resumo TEXT,
    payload_original TEXT
);

-- Índices para buscas comuns
CREATE INDEX IF NOT EXISTS idx_orcamentos_status ON orcamentos(status);
CREATE INDEX IF NOT EXISTS idx_orcamentos_aprovado_em ON orcamentos(aprovado_em);
CREATE INDEX IF NOT EXISTS idx_orcamentos_fieldcontrol_id ON orcamentos(fieldcontrol_id);

-- Tabela de eventos para deduplicação de webhooks
CREATE TABLE IF NOT EXISTS eventos_webhook (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    delivery_id TEXT UNIQUE NOT NULL,
    tipo_evento TEXT,
    payload TEXT,
    recebido_em DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índice para busca rápida de eventos existentes
CREATE INDEX IF NOT EXISTS idx_eventos_delivery_id ON eventos_webhook(delivery_id);
