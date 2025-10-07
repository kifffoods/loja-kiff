# 💳 Sistema de Pagamento - Pagar.me (Stone)

Documentação completa da integração de pagamentos na Loja KIFF.

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Configuração Inicial](#configuração-inicial)
3. [Métodos de Pagamento](#métodos-de-pagamento)
4. [Fluxo de Pagamento](#fluxo-de-pagamento)
5. [Webhooks](#webhooks)
6. [Testes](#testes)
7. [Produção](#produção)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

A loja está integrada com **Pagar.me** (Stone) para processar pagamentos online com segurança.

### Métodos Disponíveis

- ✅ **Cartão de Crédito** - Parcelamento em até 12x
- ✅ **Cartão de Débito** - Pagamento à vista
- ✅ **PIX** - Aprovação imediata
- ✅ **Boleto Bancário** - Vencimento em 3 dias

### Arquitetura

```
Frontend (Next.js)
    ↓
API Route (/api/payment/checkout)
    ↓
Pagar.me API
    ↓
Banco de Dados (Prisma + PostgreSQL)
    ↑
Webhook (/api/payment/webhook)
    ↑
Pagar.me (notificações)
```

---

## ⚙️ Configuração Inicial

### 1. Criar Conta no Pagar.me

1. Acesse [dashboard.pagar.me](https://dashboard.pagar.me)
2. Crie sua conta (gratuito)
3. Preencha os dados da empresa
4. Aguarde aprovação (1-2 dias úteis)

### 2. Obter Chaves de API

No dashboard do Pagar.me:

1. Vá em **Configurações** → **Chaves de API**
2. Copie as chaves:
   - **API Key** (sk_test_... para testes)
   - **Encryption Key** (ek_test_... para testes)

### 3. Configurar Variáveis de Ambiente

Edite o arquivo `.env` na raiz do projeto `loja-kiff`:

```bash
# Pagar.me - Sandbox (Testes)
PAGARME_API_KEY="sk_test_sua_chave_aqui"
PAGARME_ENCRYPTION_KEY="ek_test_sua_chave_aqui"

# Pagar.me - Produção (quando aprovado)
# PAGARME_API_KEY="sk_live_sua_chave_aqui"
# PAGARME_ENCRYPTION_KEY="ek_live_sua_chave_aqui"
```

### 4. Instalar Dependências

```bash
cd loja-kiff
npm install
```

Isso instalará o pacote `pagarme` (v4.30.0).

### 5. Atualizar Banco de Dados

Execute a migração para adicionar os novos campos de pagamento:

```bash
npx prisma migrate dev --name add_payment_fields
npx prisma generate
```

---

## 💳 Métodos de Pagamento

### Cartão de Crédito

**Características:**
- Parcelamento em até 12x
- Aprovação instantânea (ou análise de risco)
- Captura automática

**Dados necessários:**
- Número do cartão
- Nome no cartão
- Validade (MM/AA)
- CVV
- Quantidade de parcelas

**Bandeiras suportadas:**
- Visa
- Mastercard
- Elo
- American Express
- Hipercard
- Diners Club

### Cartão de Débito

**Características:**
- Pagamento à vista
- Aprovação instantânea
- Requer autenticação 3DS (em breve)

**Bandeiras suportadas:**
- Visa Electron
- Maestro

### PIX

**Características:**
- Pagamento instantâneo
- QR Code gerado automaticamente
- Validade de 24 horas
- Confirmação automática via webhook

**Como funciona:**
1. Cliente finaliza pedido
2. Sistema gera QR Code PIX
3. Cliente escaneia com app do banco
4. Pagamento confirmado instantaneamente
5. Webhook atualiza status do pedido

### Boleto Bancário

**Características:**
- Vencimento em 3 dias úteis
- Compensação em 1-3 dias após pagamento
- URL e código de barras gerados automaticamente

**Como funciona:**
1. Cliente finaliza pedido
2. Sistema gera boleto
3. Cliente paga em banco/app
4. Após compensação, webhook atualiza pedido

---

## 🔄 Fluxo de Pagamento

### 1. Cliente Adiciona Produtos ao Carrinho

```typescript
// useCartStore
addItem(product, quantity)
```

### 2. Cliente Vai para Checkout

**Etapa 1: Endereço**
- Preenche endereço de entrega
- Busca automática de CEP via ViaCEP

**Etapa 2: Pagamento**
- Escolhe método de pagamento
- Preenche dados (cartão, etc.)
- Confirma pedido

### 3. Processamento Backend

**API Route:** `/api/payment/checkout`

```typescript
// 1. Valida usuário e dados
// 2. Calcula totais
// 3. Cria transação no Pagar.me
// 4. Salva pedido no banco
// 5. Limpa carrinho
// 6. Retorna resultado
```

### 4. Confirmação

Cliente vê página de confirmação com:
- Número do pedido
- Status do pagamento
- QR Code PIX (se aplicável)
- Boleto para download (se aplicável)

### 5. Webhook (Assíncrono)

**API Route:** `/api/payment/webhook`

Pagar.me notifica mudanças de status:
- `paid` → Pagamento confirmado
- `waiting_payment` → Aguardando
- `refused` → Recusado
- `refunded` → Estornado

---

## 🔔 Webhooks

### Configurar no Pagar.me

1. Dashboard → **Configurações** → **Webhooks**
2. Adicionar nova URL:
   - **Desenvolvimento:** `https://sua-url-ngrok.ngrok.io/api/payment/webhook`
   - **Produção:** `https://loja-kiff.vercel.app/api/payment/webhook`
3. Eventos a monitorar:
   - ✅ `transaction_status_changed`
   - ✅ `transaction_refunded`

### Testar Webhook Localmente

Use **ngrok** para expor localhost:

```bash
# Instalar ngrok (se não tiver)
# https://ngrok.com/download

# Expor porta 3002
ngrok http 3002
```

Copie a URL gerada (ex: `https://abc123.ngrok.io`) e configure no Pagar.me.

### Segurança do Webhook

⚠️ **IMPORTANTE:** Valide sempre a origem do webhook!

```typescript
// TODO: Implementar validação de assinatura
// Pagar.me envia um hash que deve ser verificado
```

---

## 🧪 Testes

### Cartões de Teste

Use estes cartões no ambiente de **Sandbox**:

| Situação | Número | CVV | Validade |
|----------|--------|-----|----------|
| ✅ Aprovado | 4111 1111 1111 1111 | 123 | 12/30 |
| ❌ Recusado | 4000 0000 0000 0002 | 123 | 12/30 |
| ⏳ Processando | 4000 0000 0000 0010 | 123 | 12/30 |

**Nome no cartão:** Qualquer nome  
**Parcelas:** 1x até 12x

### Testar PIX (Sandbox)

1. Gere o QR Code PIX
2. No dashboard Pagar.me, vá em **Transações**
3. Encontre a transação
4. Clique em **Simular Pagamento PIX**

### Testar Boleto (Sandbox)

1. Gere o boleto
2. No dashboard, encontre a transação
3. Clique em **Simular Pagamento Boleto**

### Testar Webhook

```bash
# Terminal 1: Rodar aplicação
npm run dev

# Terminal 2: Expor com ngrok
ngrok http 3002

# Terminal 3: Simular webhook
curl -X POST http://localhost:3002/api/payment/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "id": "123456",
    "current_status": "paid"
  }'
```

---

## 🚀 Produção

### Checklist para Go-Live

- [ ] Conta Pagar.me aprovada
- [ ] Chaves de produção obtidas (sk_live_...)
- [ ] Variáveis de ambiente atualizadas na Vercel
- [ ] Webhook configurado com URL de produção
- [ ] Schema do banco em produção atualizado
- [ ] Testes realizados em sandbox
- [ ] Emails de confirmação configurados (opcional)
- [ ] Monitoramento de erros ativo (Sentry)

### Atualizar Variáveis na Vercel

1. Dashboard Vercel → Projeto `loja-kiff`
2. **Settings** → **Environment Variables**
3. Adicionar/atualizar:
   ```
   PAGARME_API_KEY=sk_live_sua_chave_producao
   PAGARME_ENCRYPTION_KEY=ek_live_sua_chave_producao
   ```
4. **Redeploy** o projeto

### Configurar Webhook em Produção

URL do webhook: `https://loja-kiff.vercel.app/api/payment/webhook`

No Pagar.me dashboard:
1. Configurações → Webhooks
2. Adicionar URL de produção
3. Testar endpoint
4. Ativar

### Monitoramento

Acompanhe as transações:
- Dashboard Pagar.me: [dashboard.pagar.me](https://dashboard.pagar.me)
- Logs Vercel: `vercel logs --project=loja-kiff`
- Banco de dados: Verificar tabela `Order`

---

## 🔧 Troubleshooting

### Erro: "PAGARME_API_KEY não configurada"

**Causa:** Variável de ambiente não definida.

**Solução:**
```bash
# Verificar se .env existe
cat .env

# Adicionar chave
echo 'PAGARME_API_KEY="sk_test_sua_chave"' >> .env

# Reiniciar servidor
npm run dev
```

### Erro: "Erro ao processar pagamento"

**Causa:** Dados inválidos ou cartão recusado.

**Solução:**
1. Verificar logs: Console do navegador e terminal
2. Testar com cartão de teste válido
3. Conferir formato dos dados (número sem espaços, CVV com 3-4 dígitos)

### Webhook não está sendo recebido

**Causa:** URL incorreta ou não acessível.

**Solução:**
1. Verificar URL no dashboard Pagar.me
2. Testar endpoint: `curl https://sua-url/api/payment/webhook`
3. Se localhost, usar ngrok
4. Verificar logs: `console.log` no `/api/payment/webhook/route.ts`

### Pedido criado mas pagamento pendente

**Causa:** Normal para boleto e PIX (pagamento assíncrono).

**Solução:**
- **PIX:** Cliente precisa escanear QR Code
- **Boleto:** Cliente precisa pagar e aguardar compensação
- **Cartão:** Verificar se não foi recusado

### Erro de migração Prisma

**Causa:** Schema desatualizado.

**Solução:**
```bash
# Resetar banco (CUIDADO: apaga dados)
npx prisma migrate reset

# Ou apenas migrar
npx prisma migrate dev

# Gerar client
npx prisma generate
```

### Transação aprovada mas status não atualizado

**Causa:** Webhook não está funcionando.

**Solução:**
1. Verificar se webhook está configurado
2. Testar endpoint manualmente
3. Verificar logs de erro no servidor
4. Consultar transação no dashboard Pagar.me

---

## 📊 Banco de Dados

### Novos Campos na Tabela `Order`

```prisma
paymentMethod       PaymentMethod   // Enum: CREDIT_CARD, DEBIT_CARD, PIX, BOLETO
paymentStatus       PaymentStatus   // Enum: PENDING, PROCESSING, PAID, FAILED, REFUNDED
paymentId           String?         // ID da transação no Pagar.me
installments        Int             // Número de parcelas
cardLastDigits      String?         // Últimos 4 dígitos do cartão
cardBrand           String?         // Bandeira do cartão
boletoUrl           String?         // URL do boleto
boletoBarcode       String?         // Código de barras
pixQrCode           String?         // Código PIX
paidAt              DateTime?       // Data de confirmação do pagamento
```

### Consultas Úteis

```sql
-- Listar pedidos pagos hoje
SELECT * FROM "Order" 
WHERE "paymentStatus" = 'PAID' 
AND "paidAt" >= CURRENT_DATE;

-- Verificar pagamentos pendentes
SELECT "orderNumber", "paymentMethod", "createdAt" 
FROM "Order" 
WHERE "paymentStatus" = 'PENDING';

-- Total de vendas por método
SELECT "paymentMethod", COUNT(*), SUM("total") 
FROM "Order" 
WHERE "paymentStatus" = 'PAID' 
GROUP BY "paymentMethod";
```

---

## 📞 Suporte

### Documentação Pagar.me

- [Documentação Oficial](https://docs.pagar.me)
- [API Reference](https://docs.pagar.me/reference)
- [Suporte](https://suporte.pagar.me)

### Suporte Stone

- Email: suporte@pagar.me
- Chat: Dashboard Pagar.me

### Issues Conhecidos

1. **3DS para débito:** Não implementado ainda
2. **Validação de webhook:** Implementar verificação de assinatura
3. **Email de confirmação:** Requer configuração SMTP
4. **Cálculo de frete:** Atualmente fixo em R$ 0

---

## 🎯 Próximas Melhorias

- [ ] Implementar 3D Secure para débito
- [ ] Adicionar validação de assinatura no webhook
- [ ] Sistema de email para confirmação de pedidos
- [ ] Cálculo dinâmico de frete via Correios
- [ ] Dashboard admin para gerenciar pedidos
- [ ] Exportação de relatórios financeiros
- [ ] Sistema de cupons de desconto
- [ ] Cashback/Programa de fidelidade
- [ ] Split de pagamento (marketplace)
- [ ] Recorrência/Assinaturas

---

**Desenvolvido para KIFF - Kiff Foods**  
**Integração Pagar.me v4 + Next.js 14**  
**Data:** Outubro 2025
