const db = require('../database/db');
const helpers = require('../utils/helpers');
const ai = require('./ai');

/**
 * Parser de comandos do WhatsApp
 * Recebe a mensagem e retorna a resposta apropriada
 */
async function parseCommand(message) {
    const text = message.toLowerCase().trim();

    // ==================== COMANDOS RÁPIDOS (SEM IA) ====================
    // Mantemos alguns comandos "hardcoded" para resposta instantânea e baixo custo

    // COMANDO: ajuda
    if (text === 'ajuda' || text === 'help' || text === '?') {
        // A ajuda agora pode ser dinâmica, mas vamos manter simples por enquanto
        // ou podemos deixar a IA responder a ajuda também.
        // Vamos deixar passar para a IA para ela explicar o que pode fazer.
    }

    // COMANDO: stats (Dashboard rápido)
    if (text === 'stats' || text === 'estatisticas') {
        return getStats();
    }

    // ==================== PROCESSAMENTO INTELIGENTE (IA) ====================

    try {
        console.log(`[AI] Processando mensagem: "${message}"`);
        const aiResponse = await ai.processMessage(message);

        // Executa as ações solicitadas pela IA (se houver)
        if (aiResponse.actions && aiResponse.actions.length > 0) {
            console.log(`[AI] Executando ${aiResponse.actions.length} ações...`);
            await executeActions(aiResponse.actions);
        }

        return aiResponse.text;

    } catch (error) {
        console.error('[Commands] Erro no processamento IA:', error);
        return "⚠️ Erro ao processar sua mensagem. Tente novamente.";
    }
}

/**
 * Executa as ações retornadas pela IA
 */
async function executeActions(actions) {
    for (const action of actions) {
        try {
            console.log(`[Action] Executing ${action.type}`, action);

            switch (action.type) {
                case 'CHARGE_SENT':
                    // Registra que uma cobrança foi feita
                    // TODO: Criar tabela de histórico de cobranças
                    // Por enquanto, podemos adicionar uma tag ou logar
                    console.log(`[Action] Cobrança registrada para budget ${action.budget_id}: ${action.amount}`);
                    break;

                case 'PAYMENT_RECORDED':
                    // Atualiza status para PAGO (parcial ou total)
                    // A IA deve decidir se é PAGO_TOTAL, mas por segurança vamos marcar PAGO
                    db.updateStatus(action.budget_id, 'PAGO');
                    console.log(`[Action] Pagamento registrado para budget ${action.budget_id}: ${action.amount}`);
                    break;

                case 'UPDATE_STATUS':
                    db.updateStatus(action.budget_id, action.new_status);
                    break;

                default:
                    console.warn(`[Action] Tipo desconhecido: ${action.type}`);
            }
        } catch (e) {
            console.error(`[Action] Falha ao executar ação ${action.type}:`, e);
        }
    }
}

// ==================== HANDLERS LEGADOS (MANTIDOS COMO OBSERVAÇÃO) ====================
// As funções abaixo (listAprovados, etc) foram substituídas pela inteligência da IA
// Mantemos apenas helpers úteis se necessário

function getStats() {
    const stats = db.getStats();
    return `📊 *Estatísticas*

📦 *Total:* ${stats.total} orçamentos
✅ *Aprovados:* ${stats.aprovados}
💰 *Pagos:* ${stats.pagos}
📋 *OS Geradas:* ${stats.osGerada}
💵 *Valor Total:* ${helpers.formatCurrency(stats.valorTotal)}`;
}

module.exports = {
    parseCommand
};

