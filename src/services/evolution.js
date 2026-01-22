const axios = require('axios');

const EVOLUTION_API_URL = process.env.EVOLUTION_API_URL;
const EVOLUTION_API_KEY = process.env.EVOLUTION_API_KEY;
const EVOLUTION_INSTANCE = process.env.EVOLUTION_INSTANCE;
const ADMIN_NUMBER = process.env.ADMIN_NUMBER;

/**
 * Cliente axios configurado para Evolution API
 */
const evolutionClient = axios.create({
    baseURL: EVOLUTION_API_URL,
    headers: {
        'Content-Type': 'application/json',
        'apikey': EVOLUTION_API_KEY
    },
    timeout: 10000
});

/**
 * Envia mensagem de texto via WhatsApp
 * @param {string} number - Número do destinatário (formato: 5511999999999)
 * @param {string} text - Texto da mensagem
 */
async function sendMessage(number, text) {
    try {
        // Limpa o número (remove caracteres especiais)
        const cleanNumber = number.replace(/\D/g, '');

        const response = await evolutionClient.post(
            `/message/sendText/${EVOLUTION_INSTANCE}`,
            {
                number: cleanNumber,
                text: text
            }
        );

        console.log(`[Evolution] Mensagem enviada para ${cleanNumber}`);
        return { success: true, data: response.data };
    } catch (error) {
        console.error('[Evolution] Erro ao enviar mensagem:', error.message);
        return {
            success: false,
            error: error.response?.data || error.message
        };
    }
}

/**
 * Envia mensagem para o número admin
 * @param {string} text - Texto da mensagem
 */
async function sendToAdmin(text) {
    if (!ADMIN_NUMBER) {
        console.warn('[Evolution] ADMIN_NUMBER não configurado');
        return { success: false, error: 'ADMIN_NUMBER não configurado' };
    }
    return sendMessage(ADMIN_NUMBER, text);
}

/**
 * Envia mensagem para múltiplos números
 * @param {string[]} numbers - Lista de números
 * @param {string} text - Texto da mensagem
 */
async function sendToMultiple(numbers, text) {
    const results = [];
    for (const number of numbers) {
        const result = await sendMessage(number, text);
        results.push({ number, ...result });
        // Pequeno delay para não sobrecarregar a API
        await new Promise(r => setTimeout(r, 500));
    }
    return results;
}

/**
 * Verifica se a Evolution API está funcionando
 */
async function checkHealth() {
    try {
        const response = await evolutionClient.get(`/instance/connectionState/${EVOLUTION_INSTANCE}`);
        return {
            connected: response.data?.instance?.state === 'open',
            data: response.data
        };
    } catch (error) {
        return {
            connected: false,
            error: error.message
        };
    }
}

module.exports = {
    sendMessage,
    sendToAdmin,
    sendToMultiple,
    checkHealth
};
