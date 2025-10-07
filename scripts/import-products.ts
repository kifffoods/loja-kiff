import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

interface ProductRow {
  Fabricante: string;
  Categoria: string;
  'Nome da Imagem': string;
  'Nome do Produto': string;
  'Descrição': string;
  Tamanho: string;
  Disponibilidade: string;
  'Preço à Vista B2C': string;
  'Preço à Vista B2B': string;
}

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

function parsePrice(price: string): number {
  return parseFloat(price.replace(',', '.'));
}

function parseAvailability(value: string): boolean {
  return value.toLowerCase() === 'sim';
}

async function importProducts(csvPath: string) {
  console.log('🚀 Iniciando importação de produtos KREM...\n');

  // Ler o arquivo CSV
  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  const records: ProductRow[] = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    delimiter: ',',
  });

  console.log(`📦 ${records.length} registros encontrados no CSV\n`);

  // Agrupar por produto (mesmo nome + categoria)
  const productsMap = new Map<string, {
    manufacturer: string;
    category: string;
    image: string;
    name: string;
    description: string;
    variants: Array<{
      size: string;
      priceB2C: number;
      priceB2B: number;
      available: boolean;
    }>;
  }>();

  for (const row of records) {
    const key = `${row.Fabricante}|${row.Categoria}|${row['Nome do Produto']}`;
    
    if (!productsMap.has(key)) {
      productsMap.set(key, {
        manufacturer: row.Fabricante,
        category: row.Categoria,
        image: row['Nome da Imagem'],
        name: row['Nome do Produto'],
        description: row['Descrição'],
        variants: [],
      });
    }

    productsMap.get(key)!.variants.push({
      size: row.Tamanho,
      priceB2C: parsePrice(row['Preço à Vista B2C']),
      priceB2B: parsePrice(row['Preço à Vista B2B']),
      available: parseAvailability(row.Disponibilidade),
    });
  }

  console.log(`📊 ${productsMap.size} produtos únicos identificados\n`);

  let stats = {
    manufacturers: 0,
    categories: 0,
    products: 0,
    variants: 0,
    errors: 0,
  };

  // Processar cada produto
  for (const [, productData] of productsMap) {
    try {
      // 1. Criar ou buscar fabricante
      let manufacturer = await prisma.manufacturer.findUnique({
        where: { slug: slugify(productData.manufacturer) },
      });

      if (!manufacturer) {
        manufacturer = await prisma.manufacturer.create({
          data: {
            name: productData.manufacturer,
            slug: slugify(productData.manufacturer),
            active: true,
          },
        });
        stats.manufacturers++;
        console.log(`✅ Fabricante criado: ${manufacturer.name}`);
      }

      // 2. Criar ou buscar categoria
      let category = await prisma.category.findUnique({
        where: { slug: slugify(productData.category) },
      });

      if (!category) {
        category = await prisma.category.create({
          data: {
            name: productData.category,
            slug: slugify(productData.category),
            active: true,
          },
        });
        stats.categories++;
        console.log(`✅ Categoria criada: ${category.name}`);
      }

      // 3. Criar produto
      const productSlug = slugify(productData.name);
      
      // Verificar se produto já existe
      let product = await prisma.product.findUnique({
        where: { slug: productSlug },
      });

      if (product) {
        console.log(`⚠️  Produto já existe: ${productData.name} - Atualizando...`);
        
        // Atualizar produto existente
        product = await prisma.product.update({
          where: { id: product.id },
          data: {
            description: productData.description,
            image: productData.image,
            manufacturerId: manufacturer.id,
            categoryId: category.id,
          },
        });
      } else {
        // Criar novo produto
        product = await prisma.product.create({
          data: {
            name: productData.name,
            slug: productSlug,
            description: productData.description,
            image: productData.image,
            active: true,
            featured: false,
            categoryId: category.id,
            manufacturerId: manufacturer.id,
          },
        });
        stats.products++;
        console.log(`✅ Produto criado: ${product.name}`);
      }

      // 4. Criar variações do produto
      for (const variantData of productData.variants) {
        const variant = await prisma.productVariant.create({
          data: {
            size: variantData.size,
            priceB2C: variantData.priceB2C,
            priceB2B: variantData.priceB2B,
            available: variantData.available,
            stock: variantData.available ? 100 : 0, // Stock inicial
            productId: product.id,
          },
        });
        stats.variants++;
        console.log(`  ✅ Variação: ${variant.size} - R$ ${variant.priceB2C}`);
      }

      console.log('');
    } catch (error) {
      console.error(`❌ Erro ao processar produto: ${productData.name}`);
      console.error(error);
      stats.errors++;
    }
  }

  console.log('\n📈 RESUMO DA IMPORTAÇÃO:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`✅ Fabricantes criados: ${stats.manufacturers}`);
  console.log(`✅ Categorias criadas: ${stats.categories}`);
  console.log(`✅ Produtos importados: ${stats.products}`);
  console.log(`✅ Variações criadas: ${stats.variants}`);
  console.log(`❌ Erros: ${stats.errors}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// Executar importação
const csvPath = process.argv[2] || path.join(__dirname, '../TEMPLATE_PRODUTOS_KREM.csv');

importProducts(csvPath)
  .catch((error) => {
    console.error('❌ Erro fatal na importação:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
