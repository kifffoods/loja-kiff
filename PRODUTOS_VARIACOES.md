# 🎯 Sistema de Produtos com Variações - KIFF

Documentação completa do sistema de produtos com múltiplas variações (tamanhos) implementado na loja KIFF.

---

## 📋 **Visão Geral**

O sistema foi completamente redesenhado para suportar produtos com **múltiplas variações** (tamanhos diferentes com preços independentes), organizados por **fabricante** e **categoria**.

### **Exemplo Prático:**
```
Produto: Peri Peri Sauce Hot
├─ Fabricante: KREM
├─ Categoria: Molhos e Condimentos
├─ Imagem: peri-peri-hot.jpg
└─ Variações:
    ├─ 125ml - R$ 15,90 (B2C) / R$ 12,50 (B2B) - Disponível
    ├─ 250ml - R$ 28,50 (B2C) / R$ 22,00 (B2B) - Disponível
    ├─ 500ml - R$ 52,00 (B2C) / R$ 40,00 (B2B) - Disponível
    ├─ 1L - R$ 95,00 (B2C) / R$ 75,00 (B2B) - Disponível
    └─ 5L - R$ 420,00 (B2C) / R$ 350,00 (B2B) - Indisponível
```

---

## 🗄️ **Estrutura do Banco de Dados**

### **Novos Modelos:**

#### **1. Manufacturer (Fabricante)**
```prisma
model Manufacturer {
  id          String    @id @default(cuid())
  name        String
  slug        String    @unique
  description String?
  logo        String?
  website     String?
  active      Boolean   @default(true)
  products    Product[]
}
```

**Uso:** Organizar produtos por fabricante (KREM, etc.)

---

#### **2. ProductVariant (Variações)**
```prisma
model ProductVariant {
  id              String    @id @default(cuid())
  size            String    // Ex: "125ml", "250ml", "500g"
  sku             String?   @unique
  priceB2C        Float     // Preço à vista para B2C
  priceB2B        Float     // Preço à vista para B2B
  stock           Int       @default(0)
  minStock        Int       @default(10)
  available       Boolean   @default(true)  // Disponibilidade
  productId       String
  product         Product   @relation(...)
  cartItems       CartItem[]
  orderItems      OrderItem[]
}
```

**Uso:** Armazenar cada tamanho/variação do produto com seu próprio preço e estoque

---

#### **3. Product (Atualizado)**
```prisma
model Product {
  id              String    @id @default(cuid())
  name            String
  slug            String    @unique
  description     String
  image           String?   // Nome do arquivo
  unit            String    @default("UN")
  
  categoryId      String
  category        Category  @relation(...)
  
  manufacturerId  String?
  manufacturer    Manufacturer? @relation(...)
  
  variants        ProductVariant[]  // ← NOVO!
}
```

**Mudanças:**
- ✅ Adicionado `manufacturerId` e `manufacturer`
- ✅ Adicionado `variants` (array de variações)
- ❌ Removido `priceB2C` e `priceB2B` (agora estão nas variações)
- ❌ Removido `stock` (agora está nas variações)

---

#### **4. CartItem (Atualizado)**
```prisma
model CartItem {
  id          String    @id @default(cuid())
  quantity    Int
  
  userId      String
  user        User      @relation(...)
  
  productId   String
  product     Product   @relation(...)
  
  variantId   String?             // ← NOVO!
  variant     ProductVariant?     // ← NOVO!
  
  @@unique([userId, productId, variantId])  // ← Atualizado!
}
```

**Mudança:** Agora vincula ao `variantId` para rastrear qual tamanho foi adicionado

---

#### **5. OrderItem (Atualizado)**
```prisma
model OrderItem {
  id          String    @id @default(cuid())
  quantity    Int
  price       Float
  subtotal    Float
  size        String?   // ← NOVO! Histórico do tamanho
  
  orderId     String
  order       Order     @relation(...)
  
  productId   String
  product     Product   @relation(...)
  
  variantId   String?             // ← NOVO!
  variant     ProductVariant?     // ← NOVO!
}
```

**Mudança:** Armazena `size` e `variantId` para histórico do pedido

---

## 🎨 **Interface do Usuário**

### **1. Página de Produtos (`/produtos`)**

**Recursos:**
- ✅ **Busca** por nome ou descrição
- ✅ **Filtro por Fabricante** (KREM, Marca Nacional, etc.)
- ✅ **Filtro por Categoria** (Molhos, Grãos, Óleos, etc.)
- ✅ **Badges de filtros ativos** (removíveis)
- ✅ **Sidebar responsiva** (oculta no mobile)
- ✅ **Contador de produtos** encontrados
- ✅ **Cards com preço "a partir de"** (menor variação)

**Arquivo:** `loja-kiff/src/app/produtos/page.tsx`

**Uso:**
```
http://localhost:3002/produtos
```

---

### **2. Página de Detalhes do Produto (`/produto/[slug]`)**

**Recursos:**
- ✅ **Seleção visual de tamanhos** (grid de botões)
- ✅ **Preços dinâmicos** por tamanho selecionado
- ✅ **Indicador de disponibilidade** por tamanho
- ✅ **Contador de estoque** baixo (< 10 unidades)
- ✅ **Seletor de quantidade** com limites
- ✅ **Comparação B2C vs B2B** (para usuários B2B)
- ✅ **Cálculo de economia** (desconto B2B)
- ✅ **Breadcrumb** de navegação
- ✅ **Imagem destacada** do produto
- ✅ **Badges** de fabricante e categoria

**Arquivo:** `loja-kiff/src/app/produto/[slug]/page.tsx`

**Uso:**
```
http://localhost:3002/produto/peri-peri-hot
```

**Exemplo de Interface:**

```
┌─────────────────────────────────────────────┐
│  KREM  │  Molhos e Condimentos              │
│                                              │
│  Peri Peri Sauce Hot                        │
│                                              │
│  Molho picante de pimenta africana...       │
│                                              │
│  Selecione o Tamanho:                       │
│  ┌──────┐ ┌──────┐ ┌──────┐                │
│  │125ml │ │250ml │ │500ml │ ...            │
│  │R$15,9│ │R$28,5│ │R$52,0│                │
│  └──────┘ └──────┘ └──────┘                │
│                                              │
│  ╔════════════════════════════════╗         │
│  ║  Preço Varejo:    R$ 15,90    ║         │
│  ║  Tamanho: 125ml                ║         │
│  ╚════════════════════════════════╝         │
│                                              │
│  Quantidade:  [−] 1 [+]  50 disponíveis    │
│                                              │
│  [Adicionar ao Carrinho]                    │
└─────────────────────────────────────────────┘
```

---

### **3. Carrinho (`/carrinho`)**

**Recursos:**
- ✅ **Exibe tamanho selecionado** de cada item
- ✅ **Preço por unidade** do tamanho específico
- ✅ **Seletor de quantidade** independente
- ✅ **Identificação única** por variação (`productId-variantId`)
- ✅ **Resumo do pedido** com total

**Mudanças:**
```tsx
// ANTES:
<h3>{item.name}</h3>

// AGORA:
<h3>{item.name}</h3>
{item.size && (
  <p>Tamanho: <span>{item.size}</span></p>
)}
```

**Arquivo:** `loja-kiff/src/app/carrinho/page.tsx`

---

### **4. ProductCard (Atualizado)**

**Recursos:**
- ✅ **Dois botões:**
  - `Detalhes` - Vai para página do produto
  - `Adicionar` - Adiciona rapidamente ao carrinho (tamanho padrão)
- ✅ **Preço "a partir de"** (menor variação disponível)
- ✅ **Total de estoque** (soma de todas variações)

**Arquivo:** `loja-kiff/src/components/ProductCard.tsx`

---

## 💾 **Store (Zustand) - Cart Store**

### **Interface Atualizada:**

```typescript
export interface CartItem {
  id: string;              // Único: "productId-variantId"
  productId: string;       // ID do produto
  variantId?: string;      // ID da variação (tamanho)
  name: string;            // Nome do produto
  size?: string;           // Tamanho selecionado
  price: number;           // Preço da variação
  quantity: number;        // Quantidade
  image?: string;          // Imagem do produto
  unit: string;            // Unidade (UN, KG, L)
}
```

### **Métodos:**

```typescript
// Adicionar item ao carrinho
addItem({
  id: "produto1-variacao2",
  productId: "produto1",
  variantId: "variacao2",
  name: "Peri Peri Hot",
  size: "250ml",
  price: 28.50,
  image: "/products/peri-peri-hot.jpg",
  unit: "UN",
  quantity: 2
});

// Atualizar quantidade (usa id único)
updateQuantity("produto1-variacao2", 5);

// Remover item (usa id único)
removeItem("produto1-variacao2");
```

**Arquivo:** `loja-kiff/src/store/cartStore.ts`

---

## 📦 **Fluxo de Importação de Produtos**

### **1. Preparar Planilha Excel:**

```csv
Fabricante,Categoria,Nome da Imagem,Nome do Produto,Descrição,Tamanho,Disponibilidade,Preço à Vista B2C,Preço à Vista B2B
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante...,125ml,Sim,15.90,12.50
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante...,250ml,Sim,28.50,22.00
KREM,Molhos,peri-peri-hot.jpg,Peri Peri Hot,Molho picante...,500ml,Sim,52.00,40.00
```

**Regra:** Produtos com mesmo nome = múltiplas linhas (uma por tamanho)

---

### **2. Copiar Imagens:**

```
loja-kiff/public/products/
├── peri-peri-hot.jpg
├── peri-peri-medium.jpg
└── molho-tomate.jpg
```

---

### **3. Executar Importação:**

```bash
cd loja-kiff
npm install
npx prisma migrate dev --name add_product_variants
npx prisma generate
npx ts-node scripts/import-products.ts produtos-krem.csv
```

---

### **4. Verificar:**

```bash
npx prisma studio
```

Navegar em:
- **Manufacturer** → Verificar KREM
- **Category** → Verificar Molhos e Condimentos
- **Product** → Verificar Peri Peri Hot
- **ProductVariant** → Verificar 5 variações

---

## 🚀 **Executar o Projeto**

### **1. Instalar Dependências:**

```bash
cd loja-kiff
npm install
```

---

### **2. Configurar Banco de Dados:**

```bash
# Criar e aplicar migrations
npx prisma migrate dev

# Gerar Prisma Client
npx prisma generate
```

---

### **3. Rodar Servidor:**

```bash
npm run dev
```

**Acesse:**
- 🏠 Home: `http://localhost:3002`
- 🛒 Produtos: `http://localhost:3002/produtos`
- 📦 Detalhes: `http://localhost:3002/produto/peri-peri-hot`
- 🛒 Carrinho: `http://localhost:3002/carrinho`

---

## 📱 **Responsividade**

Todas as páginas são **totalmente responsivas**:

### **Desktop (> 1024px):**
- Grid de 3-4 produtos por linha
- Sidebar de filtros visível
- Seleção de tamanhos em grid 2-3 colunas
- Carrinho em 2 colunas (itens + resumo)

### **Tablet (768px - 1023px):**
- Grid de 2-3 produtos por linha
- Sidebar de filtros visível
- Seleção de tamanhos em grid 2 colunas
- Carrinho em 2 colunas

### **Mobile (< 768px):**
- Grid de 1 produto por linha
- Sidebar de filtros oculta (botão para exibir)
- Seleção de tamanhos em grid 2 colunas
- Carrinho em 1 coluna (stacked)

---

## 🎨 **Recursos Visuais**

### **Indicadores de Status:**

| Status | Cor | Ícone |
|--------|-----|-------|
| **Em Estoque** | Verde | ✓ CheckCircle |
| **Indisponível** | Vermelho | ✗ XCircle |
| **Estoque Baixo** | Laranja | ⚠️ Texto |

---

### **Badges:**

- **Fabricante:** Badge cinza claro
- **Categoria:** Badge com borda
- **Mínimo B2B:** Badge secundário
- **Filtros Ativos:** Badge com X removível

---

### **Cards de Variação:**

```css
/* Selecionado */
border: 2px solid #primary
background: rgba(primary, 0.05)

/* Hover */
border: 2px solid rgba(primary, 0.5)

/* Indisponível */
opacity: 0.5
cursor: not-allowed
```

---

## 🔧 **Arquivos Criados/Modificados**

### **Banco de Dados:**
- ✅ `prisma/schema.prisma` - Modelos atualizados

### **Scripts:**
- ✅ `scripts/import-products.ts` - Importação CSV

### **Páginas:**
- ✅ `src/app/produtos/page.tsx` - Lista com filtros
- ✅ `src/app/produto/[slug]/page.tsx` - Detalhes + seleção
- ✅ `src/app/carrinho/page.tsx` - Carrinho atualizado

### **Componentes:**
- ✅ `src/components/ProductCard.tsx` - Card atualizado

### **Store:**
- ✅ `src/store/cartStore.ts` - Suporte a variações

### **Documentação:**
- ✅ `IMPORTACAO_PRODUTOS.md` - Guia de importação
- ✅ `PRODUTOS_VARIACOES.md` - Este arquivo
- ✅ `TEMPLATE_PRODUTOS_KREM.csv` - Template exemplo

### **Estrutura:**
- ✅ `public/products/` - Pasta para imagens
- ✅ `public/products/.gitkeep` - Mantém pasta no Git

---

## 📊 **Exemplo de Dados**

### **Manufacturer:**
```json
{
  "id": "clx123",
  "name": "KREM",
  "slug": "krem",
  "active": true
}
```

### **Product:**
```json
{
  "id": "clx456",
  "name": "Peri Peri Sauce Hot",
  "slug": "peri-peri-hot",
  "description": "Molho picante de pimenta africana...",
  "image": "peri-peri-hot.jpg",
  "unit": "UN",
  "categoryId": "clx789",
  "manufacturerId": "clx123"
}
```

### **ProductVariant:**
```json
[
  {
    "id": "clxv1",
    "productId": "clx456",
    "size": "125ml",
    "priceB2C": 15.90,
    "priceB2B": 12.50,
    "stock": 50,
    "available": true
  },
  {
    "id": "clxv2",
    "productId": "clx456",
    "size": "250ml",
    "priceB2C": 28.50,
    "priceB2B": 22.00,
    "stock": 35,
    "available": true
  }
]
```

---

## ⚠️ **Importante**

### **Migrações Obrigatórias:**

O banco de dados foi **completamente reestruturado**. Você **DEVE** executar:

```bash
npx prisma migrate dev --name add_product_variants
```

Isso criará:
- Tabela `Manufacturer`
- Tabela `ProductVariant`
- Campos novos em `Product`, `CartItem`, `OrderItem`

---

### **Produtos Existentes:**

Produtos antigos **sem variações** precisarão ser:
1. Deletados OU
2. Migrados manualmente criando ao menos 1 variação

---

### **Imagens:**

As imagens **DEVEM** estar em:
```
public/products/nome-arquivo.jpg
```

E referenciadas no CSV apenas como:
```
nome-arquivo.jpg
```

---

## 🎯 **Próximos Passos Sugeridos**

### **Backend (Prioridade Alta):**

1. **Criar API Routes:**
   - `GET /api/products` - Listar produtos com filtros
   - `GET /api/products/[slug]` - Detalhes do produto
   - `GET /api/manufacturers` - Listar fabricantes
   - `GET /api/categories` - Listar categorias

2. **Integrar com Prisma:**
   - Substituir dados mockados pelas queries reais

---

### **Features Adicionais:**

1. **Upload de Imagens:**
   - Interface admin para upload
   - Integração com Cloudinary ou AWS S3

2. **Gestão de Estoque:**
   - Alertas de estoque baixo
   - Histórico de movimentações

3. **Relatórios:**
   - Produtos mais vendidos por tamanho
   - Receita por fabricante
   - Análise de conversão

4. **SEO:**
   - Metadata dinâmica
   - Schema.org para produtos
   - Sitemap XML

---

## 📞 **Suporte**

**Dúvidas sobre:**
- ✅ Importação de produtos → Veja `IMPORTACAO_PRODUTOS.md`
- ✅ Estrutura do banco → Veja `prisma/schema.prisma`
- ✅ Uso da interface → Teste em `http://localhost:3002`

---

**✅ Sistema completo implementado e documentado!** 🎉
