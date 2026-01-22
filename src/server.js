require('dotenv').config();

const express = require('express');
const fieldcontrolWebhook = require('./webhooks/fieldcontrol');
const evolutionWebhook = require('./webhooks/evolution');
const scheduler = require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// ==================== MIDDLEWARES ====================

// Parse JSON
app.use(express.json({ limit: '10mb' }));

// Log de requisições
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path}`);
    next();
});

// ==================== ROTAS ====================

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Webhooks
app.use('/webhooks/fieldcontrol', fieldcontrolWebhook);
app.use('/webhooks/evolution', evolutionWebhook);

// 404
app.use((req, res) => {
    res.status(404).json({ error: 'Rota não encontrada' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('[Server] Erro:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
});

// ==================== INICIALIZAÇÃO ====================

app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 Field Control + WhatsApp Bot');
    console.log('='.repeat(50));
    console.log(`📡 Servidor rodando na porta ${PORT}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    console.log('');
    console.log('📌 Endpoints:');
    console.log(`   POST /webhooks/fieldcontrol`);
    console.log(`   POST /webhooks/evolution/inbound`);
    console.log(`   GET  /webhooks/evolution/status`);
    console.log('='.repeat(50));

    // Inicia scheduler
    scheduler.startScheduler();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n[Server] Encerrando...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n[Server] Encerrando...');
    process.exit(0);
});
