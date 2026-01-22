const express = require('express');
const commands = require('../services/commands');
const evolution = require('../services/evolution');

const router = express.Router();

// Números autorizados a usar o bot
const AUTHORIZED_NUMBERS = (process.env.AUTHORIZED_NUMBERS || '')
    .split(',')
    .map(n => n.trim().replace(/\D/g, ''))
    .filter(n => n.length > 0);

/**
 * POST /webhooks/evolution/inbound
 * Recebe mensagens do WhatsApp via Evolution API
 */
router.post(['/inbound', '/inbound/messages-upsert'], async (req, res) => {
    try {
        const payload = req.body;
        console.log('[Debug] Payload completo:', JSON.stringify(payload, null, 2));

        // Evolution API envia diferentes tipos de eventos
        // Filtramos apenas mensagens recebidas
        if (payload.event !== 'messages.upsert') {
            return res.status(200).json({ status: 'ok', ignored: true });
        }

        const message = payload.data;

        // Ignora mensagens enviadas por nós mesmos
        if (message.key?.fromMe) {
            return res.status(200).json({ status: 'ok', ignored: true });
        }

        // Extrai número do remetente
        // Extrai número do remetente
        // Prioriza o campo 'sender' na raiz do payload se existir (Evolution v2)
        const rawSender = payload.sender || message.key?.remoteJid || '';

        // Remove sufixos e caracteres não numéricos
        const senderNumber = rawSender.split('@')[0].replace(/\D/g, '');

        if (!senderNumber) {
            console.log('[Evolution] Mensagem sem remetente identificado');
            return res.status(200).json({ status: 'ok', ignored: true });
        }

        // Verifica se número está autorizado
        if (AUTHORIZED_NUMBERS.length > 0 && !AUTHORIZED_NUMBERS.includes(senderNumber)) {
            console.log(`[Evolution] Número não autorizado: ${senderNumber}`);
            return res.status(200).json({ status: 'ok', unauthorized: true });
        }

        // Extrai texto da mensagem
        const messageText = message.message?.conversation ||
            message.message?.extendedTextMessage?.text ||
            '';

        if (!messageText.trim()) {
            console.log('[Evolution] Mensagem sem texto (mídia/sticker/etc)');
            return res.status(200).json({ status: 'ok', ignored: true });
        }

        console.log(`[Evolution] Mensagem de ${senderNumber}: ${messageText}`);

        // Processa comando
        const response = await commands.parseCommand(messageText);

        // Envia resposta
        const envio = await evolution.sendMessage(senderNumber, response);

        if (!envio.success) {
            console.error('[Evolution] Falha ao enviar resposta:', envio.error);
        }

        res.status(200).json({
            status: 'ok',
            processed: true,
            response_sent: envio.success
        });

    } catch (error) {
        console.error('[Evolution] Erro no webhook:', error);
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

/**
 * GET /webhooks/evolution/status
 * Verifica status da conexão Evolution
 */
router.get('/status', async (req, res) => {
    const status = await evolution.checkHealth();
    res.json(status);
});

module.exports = router;
