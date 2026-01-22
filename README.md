# Field Control + WhatsApp Bot MVP

Sistema para capturar aprovações de orçamentos do Field Control, registrar no banco e gerenciar via WhatsApp.

## 🚀 Quick Start

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Edite o .env com suas credenciais

# 3. Iniciar servidor
npm run dev
```

## ⚙️ Configuração (.env)

```env
PORT=3000
EVOLUTION_API_URL=https://sua-evolution.com
EVOLUTION_API_KEY=sua-api-key
EVOLUTION_INSTANCE=sua-instancia
AUTHORIZED_NUMBERS=5511999999999
ADMIN_NUMBER=5511999999999
```

## 📡 Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/health` | Status do servidor |
| POST | `/webhooks/fieldcontrol` | Recebe aprovações |
| POST | `/webhooks/evolution/inbound` | Recebe mensagens WhatsApp |
| GET | `/webhooks/evolution/status` | Status da Evolution API |

## 💬 Comandos WhatsApp

| Comando | Descrição |
|---------|-----------|
| `aprovados hoje` | Lista aprovados do dia |
| `aprovados 7d` | Lista últimos 7 dias |
| `pendentes` | Aprovados sem ação |
| `orcamento {id}` | Detalhes do orçamento |
| `marcar pago {id}` | Marcar como pago |
| `marcar os {id}` | OS gerada |
| `responsavel {id} {nome}` | Definir responsável |
| `ajuda` | Lista comandos |

## 🔔 Automações

- **Alerta de parados**: A cada hora, verifica orçamentos aprovados há >24h
- **Resumo diário**: Enviado às 8h

## 📁 Estrutura

```
src/
├── server.js              # Express + rotas
├── database/
│   ├── schema.sql         # Tabelas SQLite
│   └── db.js              # CRUD
├── webhooks/
│   ├── fieldcontrol.js    # Webhook aprovações
│   └── evolution.js       # Webhook WhatsApp
├── services/
│   ├── evolution.js       # Enviar mensagens
│   ├── commands.js        # Parser comandos
│   └── scheduler.js       # Jobs agendados
└── utils/
    └── helpers.js         # Formatação
```

## 🔧 Produção (PM2)

```bash
# Instalar PM2
npm install -g pm2

# Iniciar
pm2 start src/server.js --name fieldcontrol-bot

# Logs
pm2 logs fieldcontrol-bot

# Status
pm2 status
```

## 📝 Configurar Webhook no Field Control

1. Acesse configurações do Field Control
2. Configure webhook para:
   - URL: `https://seu-servidor.com/webhooks/fieldcontrol`
   - Evento: Orçamento Aprovado
   - Método: POST

## 📝 Configurar Webhook na Evolution API

1. Acesse painel da Evolution
2. Configure webhook para:
   - URL: `https://seu-servidor.com/webhooks/evolution/inbound`
   - Eventos: messages.upsert
