const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Garante que a pasta data existe
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'database.sqlite');
const db = new Database(dbPath);

// Habilita WAL mode para melhor performance
db.pragma('journal_mode = WAL');

// Inicializa o schema
const schemaPath = path.join(__dirname, 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');
db.exec(schema);

// ==================== ORÇAMENTOS ====================

/**
 * Salva um novo orçamento aprovado
 */
function saveOrcamento(data) {
    const stmt = db.prepare(`
        INSERT INTO orcamentos (
            fieldcontrol_id, cliente_nome, cliente_telefone, valor,
            status, aprovado_em, resumo, payload_original
        ) VALUES (?, ?, ?, ?, 'APROVADO', ?, ?, ?)
    `);

    try {
        const result = stmt.run(
            data.fieldcontrol_id,
            data.cliente_nome,
            data.cliente_telefone,
            data.valor,
            data.aprovado_em || new Date().toISOString(),
            data.resumo,
            data.payload_original
        );
        return { success: true, id: result.lastInsertRowid };
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return { success: false, error: 'duplicado' };
        }
        throw error;
    }
}

/**
 * Busca orçamento por ID interno ou fieldcontrol_id
 */
function getOrcamento(id) {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE id = ? OR fieldcontrol_id = ?
    `);
    return stmt.get(id, String(id));
}

/**
 * Atualiza status do orçamento
 */
function updateStatus(id, status) {
    const stmt = db.prepare(`
        UPDATE orcamentos 
        SET status = ?, atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ? OR fieldcontrol_id = ?
    `);
    const result = stmt.run(status, id, String(id));
    return result.changes > 0;
}

/**
 * Define responsável pelo orçamento
 */
function setResponsavel(id, responsavel) {
    const stmt = db.prepare(`
        UPDATE orcamentos 
        SET responsavel = ?, atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ? OR fieldcontrol_id = ?
    `);
    const result = stmt.run(responsavel, id, String(id));
    return result.changes > 0;
}

/**
 * Lista orçamentos aprovados hoje
 */
function listAprovadosHoje() {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE date(aprovado_em) = date('now', 'localtime')
        ORDER BY aprovado_em DESC
    `);
    return stmt.all();
}

/**
 * Lista orçamentos aprovados nos últimos 7 dias
 */
function listAprovados7d() {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE aprovado_em >= datetime('now', '-7 days', 'localtime')
        ORDER BY aprovado_em DESC
    `);
    return stmt.all();
}

/**
 * Lista orçamentos pendentes (aprovados mas sem próximo passo)
 */
function listPendentes() {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE status = 'APROVADO'
        ORDER BY aprovado_em ASC
    `);
    return stmt.all();
}

/**
 * Lista orçamentos "parados" (aprovados há mais de 24h)
 */
function listParados() {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE status = 'APROVADO'
        AND aprovado_em < datetime('now', '-24 hours', 'localtime')
        ORDER BY aprovado_em ASC
    `);
    return stmt.all();
}

/**
 * Lista por status específico
 */
function listByStatus(status) {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE status = ?
        ORDER BY aprovado_em DESC
    `);
    return stmt.all(status);
}

/**
 * Busca orçamentos por nome do cliente
 */
function searchByCliente(termo) {
    const stmt = db.prepare(`
        SELECT * FROM orcamentos 
        WHERE cliente_nome LIKE ?
        ORDER BY aprovado_em DESC
        LIMIT 20
    `);
    return stmt.all(`%${termo}%`);
}


// ==================== EVENTOS WEBHOOK ====================

/**
 * Verifica se evento já foi processado (deduplicação)
 */
function checkEventExists(deliveryId) {
    const stmt = db.prepare(`
        SELECT id FROM eventos_webhook WHERE delivery_id = ?
    `);
    return stmt.get(deliveryId) !== undefined;
}

/**
 * Salva evento de webhook
 */
function saveEvent(data) {
    const stmt = db.prepare(`
        INSERT INTO eventos_webhook (delivery_id, tipo_evento, payload)
        VALUES (?, ?, ?)
    `);

    try {
        stmt.run(data.delivery_id, data.tipo_evento, data.payload);
        return { success: true };
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return { success: false, error: 'duplicado' };
        }
        throw error;
    }
}

// ==================== ESTATÍSTICAS ====================

/**
 * Retorna estatísticas gerais
 */
function getStats() {
    const total = db.prepare('SELECT COUNT(*) as count FROM orcamentos').get();
    const aprovados = db.prepare("SELECT COUNT(*) as count FROM orcamentos WHERE status = 'APROVADO'").get();
    const pagos = db.prepare("SELECT COUNT(*) as count FROM orcamentos WHERE status = 'PAGO'").get();
    const osGerada = db.prepare("SELECT COUNT(*) as count FROM orcamentos WHERE status = 'OS_GERADA'").get();
    const valorTotal = db.prepare('SELECT SUM(valor) as total FROM orcamentos').get();

    return {
        total: total.count,
        aprovados: aprovados.count,
        pagos: pagos.count,
        osGerada: osGerada.count,
        valorTotal: valorTotal.total || 0
    };
}

module.exports = {
    db,
    saveOrcamento,
    getOrcamento,
    updateStatus,
    setResponsavel,
    listAprovadosHoje,
    listAprovados7d,
    listPendentes,
    listParados,
    listByStatus,
    searchByCliente,
    checkEventExists,
    saveEvent,
    getStats
};

