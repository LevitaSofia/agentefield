const express = require('express');
const db = require('../database/db');
const evolution = require('../services/evolution');
const fieldcontrol = require('../services/fieldcontrol');
const helpers = require('../utils/helpers');

const router = express.Router();

/**
 * POST /webhooks/fieldcontrol
 * Recebe eventos de orçamentos aprovados do Field Control
 */
router.post('/', async (req, res) => {
    console.log('[Field Control] Webhook recebido');

    try {
        const payload = req.body;

        // Extrai delivery_id para deduplicação
        const deliveryId = req.headers['x-fieldcontrol-delivery'] ||
            req.headers['x-delivery-id'] ||
            payload.delivery_id ||
            payload.id ||
            `fc_${Date.now()}`;

        // Verifica se já processamos este evento
        if (db.checkEventExists(deliveryId)) {
            console.log(`[Field Control] Evento ${deliveryId} já processado (duplicado)`);
            return res.status(200).json({
                status: 'ok',
                message: 'Evento já processado anteriormente'
            });
        }

        // Salva evento para deduplicação futura
        db.saveEvent({
            delivery_id: deliveryId,
            tipo_evento: req.headers['x-fieldcontrol-event'] || payload.event || 'quotation-approved',
            payload: JSON.stringify(payload)
        });

        // Extrai dados do payload
        const dados = helpers.extractFromPayload(payload);

        if (!dados) {
            console.error('[Field Control] Não foi possível extrair dados do payload');
            return res.status(400).json({
                status: 'error',
                message: 'Payload inválido'
            });
        }

        // Tenta buscar nome real do cliente via API
        if (payload.customer?.id) {
            console.log('[Field Control] Buscando dados do cliente:', payload.customer.id);
            const customerName = await fieldcontrol.getCustomerName(payload.customer.id);
            if (customerName) {
                dados.cliente_nome = customerName;
                console.log('[Field Control] Cliente encontrado:', customerName);
            }
        }

        // Adiciona quem aprovou (separado do cliente)
        if (payload.approvedBy) {
            dados.aprovado_por = payload.approvedBy;
        }

        // Gera resumo do orçamento
        dados.resumo = helpers.generateResumo(payload);
        dados.payload_original = JSON.stringify(payload);

        // Salva no banco
        const result = db.saveOrcamento(dados);

        if (!result.success) {
            if (result.error === 'duplicado') {
                console.log(`[Field Control] Orçamento ${dados.fieldcontrol_id} já existe`);
                return res.status(200).json({
                    status: 'ok',
                    message: 'Orçamento já registrado'
                });
            }
            throw new Error(result.error);
        }

        console.log(`[Field Control] Orçamento #${result.id} salvo com sucesso`);

        // Monta notificação
        let notificacao = `✅ *Novo Orçamento Aprovado!*

#${result.id} — ${helpers.formatCurrency(dados.valor)}
👤 *Cliente:* ${dados.cliente_nome}`;

        if (dados.aprovado_por && dados.aprovado_por !== dados.cliente_nome) {
            notificacao += `\n✍️ *Aprovado por:* ${dados.aprovado_por}`;
        }

        notificacao += `
📅 ${helpers.formatDate(dados.aprovado_em)}

_Responda:_ \`orcamento ${result.id}\` para detalhes`;

        const envio = await evolution.sendToAdmin(notificacao);

        if (!envio.success) {
            console.warn('[Field Control] Falha ao enviar notificação:', envio.error);
        }

        res.status(200).json({
            status: 'ok',
            orcamento_id: result.id,
            cliente_nome: dados.cliente_nome,
            notificacao_enviada: envio.success
        });

    } catch (error) {
        console.error('[Field Control] Erro no webhook:', error);
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

module.exports = router;

