const cron = require('node-cron');
const db = require('../database/db');
const evolution = require('./evolution');
const helpers = require('../utils/helpers');

/**
 * Inicia os jobs agendados
 */
function startScheduler() {
    console.log('[Scheduler] Iniciando jobs agendados...');

    // Verifica orçamentos parados a cada hora
    cron.schedule('0 * * * *', async () => {
        console.log('[Scheduler] Verificando orçamentos parados...');
        await checkOrcamentosParados();
    });

    // Resumo diário às 8h
    cron.schedule('0 8 * * *', async () => {
        console.log('[Scheduler] Enviando resumo diário...');
        await sendResumoDiario();
    });

    console.log('[Scheduler] Jobs agendados:');
    console.log('  - Verificação de parados: a cada hora');
    console.log('  - Resumo diário: 8h');
}

/**
 * Verifica orçamentos aprovados há mais de 24h sem ação
 */
async function checkOrcamentosParados() {
    try {
        const parados = db.listParados();

        if (parados.length === 0) {
            console.log('[Scheduler] Nenhum orçamento parado.');
            return;
        }

        console.log(`[Scheduler] ${parados.length} orçamento(s) parado(s) encontrado(s).`);

        // Envia alerta para cada orçamento parado
        for (const orc of parados) {
            const horas = helpers.hoursAgo(orc.aprovado_em);

            const message = `⏳ *Orçamento Parado!*

#${orc.id} — ${helpers.formatCurrency(orc.valor)}
👤 ${orc.cliente_nome}
⏰ Aprovado há ${horas}h sem OS/Pagamento

_Responda:_
• \`marcar pago ${orc.id}\`
• \`marcar os ${orc.id}\``;

            await evolution.sendToAdmin(message);

            // Delay entre mensagens
            await new Promise(r => setTimeout(r, 1000));
        }

    } catch (error) {
        console.error('[Scheduler] Erro ao verificar parados:', error);
    }
}

/**
 * Envia resumo diário às 8h
 */
async function sendResumoDiario() {
    try {
        const stats = db.getStats();
        const pendentes = db.listPendentes();
        const hoje = db.listAprovadosHoje();

        const lines = [
            `☀️ *Bom dia! Resumo do dia*`,
            ``,
            `📊 *Geral:*`,
            `• Total: ${stats.total} orçamentos`,
            `• Aprovados: ${stats.aprovados}`,
            `• Pagos: ${stats.pagos}`,
            `• OS Geradas: ${stats.osGerada}`,
            ``
        ];

        if (pendentes.length > 0) {
            lines.push(`⚠️ *${pendentes.length} pendente(s) para acompanhar*`);
            lines.push(`_Digite:_ \`pendentes\` para ver`);
        } else {
            lines.push(`✅ *Nenhum pendente!* Tudo em dia!`);
        }

        if (hoje.length > 0) {
            lines.push(``);
            lines.push(`📥 *${hoje.length} aprovado(s) ontem*`);
        }

        lines.push(``);
        lines.push(`Bom trabalho! 💪`);

        await evolution.sendToAdmin(lines.join('\n'));

    } catch (error) {
        console.error('[Scheduler] Erro ao enviar resumo diário:', error);
    }
}

/**
 * Executa verificação manual (para testes)
 */
async function runManualCheck() {
    console.log('[Scheduler] Executando verificação manual...');
    await checkOrcamentosParados();
}

module.exports = {
    startScheduler,
    checkOrcamentosParados,
    sendResumoDiario,
    runManualCheck
};
