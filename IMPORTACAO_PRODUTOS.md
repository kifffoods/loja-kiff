# 📦 Guia de Importação de Produtos KREM

Documentação completa para importar o catálogo de produtos KREM na Loja KIFF.

## 📋 Índice

1. [Visão Geral](#visão-geral)
2. [Estrutura de Dados](#estrutura-de-dados)
3. [Preparação dos Dados](#preparação-dos-dados)
4. [Importação](#importação)
5. [Troubleshooting](#troubleshooting)

---

## 🎯 Visão Geral

O sistema suporta produtos com **múltiplas variações** (tamanhos diferentes com preços diferentes) e organização por **fabricante** e **categoria**.

### **Estrutura:**
```
Fabricante (KREM)
  └─ Categoria (Molhos e Condimentos)
      └─ Produto (Peri Peri Sauce Hot)
          ├─ Variação 1 (125ml - R$ 15,90)
          ├─ Variação 2 (250ml - R$ 28,50)
          ├─ Variação 3 (500ml - R$ 52,00)
          └─ ...
```

---

## 📊 Estrutura de Dados

### **Campos Obrigatórios:**

| Campo | Tipo | Descrição | Exemplo |
|-------|------|-----------|---------|
| **Fabricante** | Texto | Nome do fabricante | `KREM` |
| **Categoria** | Texto | Categoria do produto | `Molhos e Condimentos` |
| **Nome da Imagem** | Texto | Nome do arquivo com extensão | `peri-peri-hot.jpg` |
| **Nome do Produto** | Texto | Nome completo do produto | `Peri Peri Sauce Hot` |
| **Descrição** | Texto | Descrição detalhada | `Molho picante...` |
| **Tamanho** | Texto | Tamanho/variação | `125ml`, `500g`, `1kg` |
| **Disponibilidade** | Sim/Não | Produto disponível? | `Sim` ou `Não` |
| **Preço à Vista B2C** | Número | Preço varejo (R$) | `15.90` ou `15,90` |
| **Preço à Vista B2B** | Número | Preço atacado (R$) | `12.50` ou `12,50` |

---

## 🛠️ Preparação dos Dados

### **Passo 1: Criar Planilha Excel**

1. Abra o arquivo `TEMPLATE_PRODUTOS_KREM.csv` como referência
2. Crie uma nova planilha no Excel com as colunas:
   ```
   Fabricante | Categoria | Nome da Imagem | Nome do Produto | Descrição | Tamanho | Disponibilidade | Preço à Vista B2C | Preço à Vista B2B
   ```

3. **Preencha os dados:**
   - **Um produto com múltiplos tamanhos** = múltiplas linhas com mesmo nome
   - Use vírgula (`,`) ou ponto (`.`) para decimais
   - Disponibilidade: apenas `Sim` ou `Não`

**Exemplo:**
```csv
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante,125ml,Sim,15.90,12.50
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante,250ml,Sim,28.50,22.00
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante,500ml,Não,52.00,40.00
```

4. **Salvar como CSV:**
   - Arquivo → Salvar Como
   - Tipo: `CSV (separado por vírgulas) (*.csv)`
   - Nome: `produtos-krem.csv`
   - Local: pasta `loja-kiff`

---

### **Passo 2: Preparar Imagens**

1. **Copie as imagens** dos produtos para:
   ```
   loja-kiff/public/products/
   ```

2. **Nomenclatura das imagens:**
   - Use apenas letras minúsculas, números e hífen
   - Sem espaços ou caracteres especiais
   - Extensões: `.jpg`, `.jpeg`, `.png`, `.webp`

**Exemplos corretos:**
- ✅ `peri-peri-hot.jpg`
- ✅ `molho-tomate-500ml.png`
- ✅ `azeite-extra-virgem.jpg`

**Exemplos incorretos:**
- ❌ `Peri Peri Hot.jpg` (maiúsculas e espaços)
- ❌ `molho & tomate.jpg` (caracteres especiais)
- ❌ `produto final.PNG` (espaços e maiúsculas)

3. **Renomear em lote (se necessário):**
   - Selecione todos os arquivos
   - F2 → digite nome base → Enter
   - Windows adiciona números automaticamente

---

## 🚀 Importação

### **Pré-requisitos:**

```bash
cd loja-kiff
npm install
```

### **Passo 1: Atualizar Banco de Dados**

Execute a nova migração do Prisma:

```bash
npx prisma migrate dev --name add_product_variants
npx prisma generate
```

### **Passo 2: Instalar Dependência CSV**

```bash
npm install csv-parse
npm install --save-dev @types/node
```

### **Passo 3: Executar Importação**

```bash
# Usando o arquivo padrão (TEMPLATE_PRODUTOS_KREM.csv)
npx ts-node scripts/import-products.ts

# OU especificando o arquivo
npx ts-node scripts/import-products.ts produtos-krem.csv
```

### **Saída Esperada:**

```
🚀 Iniciando importação de produtos KREM...

📦 150 registros encontrados no CSV

📊 42 produtos únicos identificados

✅ Fabricante criado: KREM
✅ Categoria criada: Molhos e Condimentos
✅ Produto criado: Peri Peri Sauce Hot
  ✅ Variação: 125ml - R$ 15.9
  ✅ Variação: 250ml - R$ 28.5
  ✅ Variação: 500ml - R$ 52
  ✅ Variação: 1L - R$ 95
  ✅ Variação: 5L - R$ 420

...

📈 RESUMO DA IMPORTAÇÃO:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ Fabricantes criados: 1
✅ Categorias criadas: 8
✅ Produtos importados: 42
✅ Variações criadas: 150
❌ Erros: 0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 🎨 Verificar Importação

### **1. Via Prisma Studio:**

```bash
npx prisma studio
```

Navegue em:
- `Manufacturer` → Verifique fabricantes
- `Category` → Verifique categorias
- `Product` → Verifique produtos
- `ProductVariant` → Verifique variações com preços

### **2. Via Site:**

```bash
npm run dev
```

Acesse `http://localhost:3002` e navegue no catálogo.

---

## 🔧 Troubleshooting

### **Erro: "Cannot find module 'csv-parse'"**

**Solução:**
```bash
npm install csv-parse
```

---

### **Erro: "File not found: produtos-krem.csv"**

**Solução:**
- Verifique se o arquivo está na pasta `loja-kiff`
- Use caminho completo:
  ```bash
  npx ts-node scripts/import-products.ts C:\caminho\completo\produtos-krem.csv
  ```

---

### **Erro: "Produto já existe"**

**Comportamento:**
- O script detecta produtos duplicados
- Atualiza o produto existente
- Adiciona novas variações

**Solução:**
- Normal! O script evita duplicações
- Para reimportar, delete produtos manualmente via Prisma Studio

---

### **Imagens não aparecem no site**

**Causas possíveis:**

1. **Imagem não está na pasta correta:**
   ```bash
   # Verificar se imagem existe
   dir public\products\peri-peri-hot.jpg
   ```

2. **Nome do arquivo não corresponde:**
   - CSV: `peri-peri-hot.jpg`
   - Arquivo real: `Peri-Peri-Hot.jpg` ❌
   - Deve ser EXATAMENTE igual (case-sensitive)

3. **Extensão incorreta:**
   - CSV diz `.jpg` mas arquivo é `.png`

**Solução:**
- Renomeie arquivos conforme CSV
- OU atualize CSV conforme arquivos

---

### **Preços com vírgula não funcionam**

**Problema:**
```csv
KREM,Molhos,produto.jpg,Nome,Desc,125ml,Sim,15,90,12,50
```
Isso será interpretado como colunas extras!

**Solução correta:**
```csv
KREM,Molhos,produto.jpg,Nome,Desc,125ml,Sim,15.90,12.50
```
Use **ponto** como separador decimal.

---

### **Caracteres especiais (ã, ç, é)**

**Problema:**
Acentos aparecem estranhos (�, ?, etc.)

**Solução:**
1. Ao salvar CSV no Excel:
   - Arquivo → Salvar Como
   - Tipo: **CSV UTF-8 (delimitado por vírgulas)**
   
2. Ou use Google Sheets:
   - Arquivo → Baixar → CSV (.csv)

---

## 📝 Dicas e Boas Práticas

### **✅ Faça:**

1. **Teste com poucos produtos primeiro:**
   - Crie CSV com 2-3 produtos
   - Importe e verifique
   - Depois importe o catálogo completo

2. **Backup do banco:**
   ```bash
   # Antes de importar:
   pg_dump nome_do_banco > backup.sql
   ```

3. **Organize imagens por categoria:**
   ```
   public/products/
   ├── molhos/
   ├── temperos/
   └── conservas/
   ```
   E no CSV: `molhos/peri-peri-hot.jpg`

4. **Use Excel para organizar:**
   - Fórmulas para gerar nomes de imagem
   - Validação de dados (Sim/Não)
   - Formatação de preços

---

### **❌ Evite:**

1. **Espaços em nomes de arquivo:**
   - ❌ `peri peri.jpg`
   - ✅ `peri-peri.jpg`

2. **Caracteres especiais:**
   - ❌ `molho&tomate.jpg`
   - ✅ `molho-tomate.jpg`

3. **Maiúsculas inconsistentes:**
   - ❌ `PeriPeri.jpg`
   - ✅ `peri-peri.jpg`

4. **Produtos sem variações:**
   - Todo produto deve ter pelo menos 1 variação
   - Mesmo que seja tamanho "único"

---

## 🔄 Atualizar Produtos

Para **atualizar preços** ou **adicionar novos tamanhos**:

1. Edite o CSV
2. Execute o script novamente
3. O sistema:
   - Cria novos produtos/variações
   - Atualiza existentes
   - Não deleta nada automaticamente

**Para deletar:**
- Use Prisma Studio
- Ou crie script de limpeza personalizado

---

## 📞 Suporte

**Problemas na importação?**

1. Verifique os logs do script
2. Confira formato do CSV (use template como base)
3. Teste com arquivo pequeno primeiro
4. Verifique se imagens existem

**Arquivos importantes:**
- `TEMPLATE_PRODUTOS_KREM.csv` - Template de exemplo
- `scripts/import-products.ts` - Script de importação
- `prisma/schema.prisma` - Estrutura do banco
- `IMPORTACAO_PRODUTOS.md` - Este guia (você está aqui!)

---

**✅ Pronto!** Seu catálogo KREM está configurado e pronto para importação! 🎉
