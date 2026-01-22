/**
 * Formata valor em reais
 */
function formatCurrency(value) {
    if (value === null || value === undefined) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

/**
 * Formata data no padrão brasileiro
 */
function formatDate(date) {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Formata apenas hora
 */
function formatTime(date) {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Calcula diferença de tempo em horas
 */
function hoursAgo(date) {
    if (!date) return 0;
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    return Math.floor(diffMs / (1000 * 60 * 60));
}

/**
 * Gera resumo do orçamento a partir do payload do Field Control
 * Adapte conforme a estrutura real do seu webhook
 */
function generateResumo(payload) {
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;

        // Tenta extrair informações comuns
        const parts = [];

        if (data.customer?.name || data.cliente?.nome) {
            parts.push(`Cliente: ${data.customer?.name || data.cliente?.nome}`);
        }

        if (data.description || data.descricao) {
            const desc = data.description || data.descricao;
            parts.push(desc.length > 100 ? desc.substring(0, 100) + '...' : desc);
        }

        if (data.services?.length || data.servicos?.length) {
            const services = data.services || data.servicos;
            parts.push(`${services.length} serviço(s)`);
        }

        return parts.join(' | ') || 'Sem detalhes disponíveis';
    } catch (e) {
        return 'Resumo não disponível';
    }
}

/**
 * Extrai dados do payload do Field Control
 * Formato real do webhook quotation-approved
 */
function extractFromPayload(payload) {
    try {
        const data = typeof payload === 'string' ? JSON.parse(payload) : payload;

        // Formato real do Field Control (quotation-approved)
        // O campo "name" contém quem aprovou, "approvedBy" também
        // O cliente vem só com ID, então usamos "name" ou "approvedBy" como referência
        const clienteNome = data.name ||
            data.approvedBy ||
            data.customer?.name ||
            data.cliente?.nome ||
            'Cliente não informado';

        return {
            fieldcontrol_id: data.id || data.identifier || Date.now().toString(),
            cliente_nome: clienteNome,
            cliente_telefone: data.customer?.phone || data.cliente?.telefone || null,
            valor: parseFloat(data.total || data.subtotal || data.valor || 0),
            aprovado_em: data.approvedAt || data.approved_at || data.createdAt || new Date().toISOString(),
            // Dados extras do Field Control
            identificador: data.identifier || null,
            criado_por: data.createdBy || null,
            aprovado_por: data.approvedBy || null
        };
    } catch (e) {
        console.error('Erro ao extrair dados do payload:', e);
        return null;
    }
}


/**
 * Gera emoji de status
 */
function statusEmoji(status) {
    const emojis = {
        'APROVADO': '✅',
        'PAGO': '💰',
        'OS_GERADA': '📋',
        'CONCLUIDO': '🎉',
        'CANCELADO': '❌'
    };
    return emojis[status] || '📌';
}

/**
 * Formata orçamento para exibição no WhatsApp
 */
function formatOrcamentoSimples(orc) {
    return `#${orc.id} — ${formatCurrency(orc.valor)} — ${orc.cliente_nome} — ${formatTime(orc.aprovado_em)}`;
}

/**
 * Formata orçamento detalhado
 */
function formatOrcamentoDetalhado(orc) {
    const lines = [
        `${statusEmoji(orc.status)} *Orçamento #${orc.id}*`,
        ``,
        `👤 *Cliente:* ${orc.cliente_nome}`,
        `📞 *Telefone:* ${orc.cliente_telefone || 'Não informado'}`,
        `💵 *Valor:* ${formatCurrency(orc.valor)}`,
        `📊 *Status:* ${orc.status}`,
        `📅 *Aprovado em:* ${formatDate(orc.aprovado_em)}`,
    ];

    if (orc.responsavel) {
        lines.push(`👷 *Responsável:* ${orc.responsavel}`);
    }

    if (orc.resumo) {
        lines.push(``, `📝 ${orc.resumo}`);
    }

    lines.push(``, `🕐 *Atualizado:* ${formatDate(orc.atualizado_em)}`);

    return lines.join('\n');
}

module.exports = {
    formatCurrency,
    formatDate,
    formatTime,
    hoursAgo,
    generateResumo,
    extractFromPayload,
    statusEmoji,
    formatOrcamentoSimples,
    formatOrcamentoDetalhado
};
