const axios = require('axios');

const FIELDCONTROL_API_URL = 'https://carchost.fieldcontrol.com.br';
const FIELDCONTROL_API_KEY = process.env.FIELDCONTROL_API_KEY;

/**
 * Cliente axios configurado para Field Control API
 */
const fieldControlClient = axios.create({
    baseURL: FIELDCONTROL_API_URL,
    headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': FIELDCONTROL_API_KEY
    },
    timeout: 10000
});

/**
 * Busca dados do cliente pelo ID
 * @param {string} customerId - ID do cliente (formato Base64)
 */
async function getCustomer(customerId) {
    try {
        if (!customerId || !FIELDCONTROL_API_KEY) {
            return null;
        }

        const response = await fieldControlClient.get(`/customers/${customerId}`);
        return response.data;
    } catch (error) {
        console.error('[FieldControl API] Erro ao buscar cliente:', error.message);
        return null;
    }
}

/**
 * Busca dados do orçamento/quotation pelo ID
 * @param {string} quotationId - ID do orçamento
 */
async function getQuotation(quotationId) {
    try {
        if (!quotationId || !FIELDCONTROL_API_KEY) {
            return null;
        }

        const response = await fieldControlClient.get(`/quotations/${quotationId}`);
        return response.data;
    } catch (error) {
        console.error('[FieldControl API] Erro ao buscar orçamento:', error.message);
        return null;
    }
}

/**
 * Busca nome do cliente a partir do ID
 * @param {string} customerId - ID do cliente
 * @returns {string|null} Nome do cliente ou null
 */
async function getCustomerName(customerId) {
    const customer = await getCustomer(customerId);
    return customer?.name || null;
}

module.exports = {
    getCustomer,
    getQuotation,
    getCustomerName
};
