"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCartStore } from "@/store/cartStore";
import { useSession } from "next-auth/react";
import { formatCurrency } from "@/lib/utils";
import { ShoppingCart, Package, Minus, Plus, ChevronLeft, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

interface ProductVariant {
  id: string;
  size: string;
  priceB2C: number;
  priceB2B: number;
  stock: number;
  available: boolean;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  unit: string;
  manufacturer?: {
    name: string;
  };
  category: {
    name: string;
  };
  variants: ProductVariant[];
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const addItem = useCartStore((state) => state.addItem);

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  const userType = (session?.user as any)?.userType || "B2C";

  useEffect(() => {
    // TODO: Buscar produto da API
    // Por enquanto, usando dados mockados
    const mockProduct: Product = {
      id: "1",
      name: "Peri Peri Sauce Hot",
      slug: params.slug as string,
      description: "Molho picante de pimenta africana tradicional. Perfeito para dar aquele toque especial aos seus pratos. Produto autêntico da África do Sul com sabor intenso e marcante.",
      image: "/products/peri-peri-hot.jpg",
      unit: "UN",
      manufacturer: {
        name: "KREM",
      },
      category: {
        name: "Molhos e Condimentos",
      },
      variants: [
        { id: "v1", size: "125ml", priceB2C: 15.90, priceB2B: 12.50, stock: 50, available: true },
        { id: "v2", size: "250ml", priceB2C: 28.50, priceB2B: 22.00, stock: 35, available: true },
        { id: "v3", size: "500ml", priceB2C: 52.00, priceB2B: 40.00, stock: 20, available: true },
        { id: "v4", size: "1L", priceB2C: 95.00, priceB2B: 75.00, stock: 15, available: true },
        { id: "v5", size: "5L", priceB2C: 420.00, priceB2B: 350.00, stock: 0, available: false },
      ],
    };

    setProduct(mockProduct);
    setSelectedVariant(mockProduct.variants[0]);
    setLoading(false);
  }, [params.slug]);

  const handleAddToCart = () => {
    if (!product || !selectedVariant) return;

    const price = userType === "B2B" ? selectedVariant.priceB2B : selectedVariant.priceB2C;
    const cartId = `${product.id}-${selectedVariant.id}`;

    addItem({
      id: cartId,
      productId: product.id,
      variantId: selectedVariant.id,
      name: product.name,
      size: selectedVariant.size,
      price,
      image: product.image,
      unit: product.unit,
      quantity,
    });

    // Feedback visual
    alert(`${quantity}x ${product.name} (${selectedVariant.size}) adicionado ao carrinho!`);
  };

  const incrementQuantity = () => {
    if (selectedVariant && quantity < selectedVariant.stock) {
      setQuantity(quantity + 1);
    }
  };

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 pt-40 pb-20">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
              <div className="grid md:grid-cols-2 gap-12">
                <div className="aspect-square bg-gray-200 rounded-lg"></div>
                <div className="space-y-4">
                  <div className="h-10 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 pt-40 pb-20">
          <div className="max-w-6xl mx-auto text-center">
            <h1 className="text-3xl font-bold mb-4">Produto não encontrado</h1>
            <Link href="/produtos">
              <Button>
                <ChevronLeft className="w-4 h-4 mr-2" />
                Voltar para produtos
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentPrice = selectedVariant
    ? userType === "B2B"
      ? selectedVariant.priceB2B
      : selectedVariant.priceB2C
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto px-4 pt-40 pb-20">
        <div className="max-w-6xl mx-auto">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-8">
            <Link href="/" className="hover:text-primary transition">
              Início
            </Link>
            <span>/</span>
            <Link href="/produtos" className="hover:text-primary transition">
              Produtos
            </Link>
            <span>/</span>
            <Link href={`/categorias/${product.category.name.toLowerCase()}`} className="hover:text-primary transition">
              {product.category.name}
            </Link>
            <span>/</span>
            <span className="text-gray-900">{product.name}</span>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Image */}
            <div className="space-y-4">
              <div className="aspect-square bg-white rounded-lg overflow-hidden shadow-lg border border-gray-200">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-contain p-8"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-32 h-32 text-gray-300" />
                  </div>
                )}
              </div>
            </div>

            {/* Product Info */}
            <div className="space-y-6">
              {/* Manufacturer */}
              {product.manufacturer && (
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary">{product.manufacturer.name}</Badge>
                  <Badge variant="outline">{product.category.name}</Badge>
                </div>
              )}

              {/* Title */}
              <h1 className="text-4xl font-bold text-gray-900">{product.name}</h1>

              {/* Description */}
              <p className="text-lg text-gray-600 leading-relaxed">{product.description}</p>

              {/* Size Selection */}
              <div>
                <label className="text-sm font-semibold text-gray-700 mb-3 block">
                  Selecione o Tamanho:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => {
                        setSelectedVariant(variant);
                        setQuantity(1);
                      }}
                      disabled={!variant.available || variant.stock === 0}
                      className={`
                        relative p-4 rounded-lg border-2 transition-all
                        ${
                          selectedVariant?.id === variant.id
                            ? "border-primary bg-primary/5"
                            : "border-gray-200 hover:border-primary/50"
                        }
                        ${
                          !variant.available || variant.stock === 0
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer"
                        }
                      `}
                    >
                      <div className="text-center">
                        <div className="font-bold text-lg">{variant.size}</div>
                        <div className="text-sm text-primary font-semibold mt-1">
                          {formatCurrency(userType === "B2B" ? variant.priceB2B : variant.priceB2C)}
                        </div>
                        {variant.stock > 0 && variant.stock < 10 && variant.available && (
                          <div className="text-xs text-orange-600 mt-1">
                            Apenas {variant.stock} unidades
                          </div>
                        )}
                        {(!variant.available || variant.stock === 0) && (
                          <div className="text-xs text-red-600 mt-1 font-semibold">
                            Indisponível
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Display */}
              {selectedVariant && (
                <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
                  <CardContent className="p-6">
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        {userType === "B2B" ? "Preço Atacado" : "Preço Varejo"}:
                      </span>
                      <span className="text-4xl font-bold text-primary">
                        {formatCurrency(currentPrice)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Tamanho: {selectedVariant.size}</span>
                      <span className="text-gray-600">/{product.unit}</span>
                    </div>

                    {userType === "B2B" && selectedVariant.priceB2C !== selectedVariant.priceB2B && (
                      <div className="mt-3 pt-3 border-t border-primary/20">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Preço Varejo:</span>
                          <span className="text-gray-700 line-through">
                            {formatCurrency(selectedVariant.priceB2C)}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm font-semibold text-green-600 mt-1">
                          <span>Você economiza:</span>
                          <span>{formatCurrency(selectedVariant.priceB2C - selectedVariant.priceB2B)}</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Quantity Selector */}
              {selectedVariant && selectedVariant.available && selectedVariant.stock > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-3 block">
                    Quantidade:
                  </label>
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center border-2 border-gray-300 rounded-lg">
                      <button
                        onClick={decrementQuantity}
                        disabled={quantity <= 1}
                        className="p-3 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="px-6 py-3 text-xl font-bold min-w-[80px] text-center">
                        {quantity}
                      </span>
                      <button
                        onClick={incrementQuantity}
                        disabled={quantity >= selectedVariant.stock}
                        className="p-3 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                    <span className="text-gray-600">
                      {selectedVariant.stock} disponíveis
                    </span>
                  </div>
                </div>
              )}

              {/* Stock Status */}
              {selectedVariant && (
                <div className="flex items-center space-x-2">
                  {selectedVariant.available && selectedVariant.stock > 0 ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-green-600 font-semibold">Em estoque</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-red-600" />
                      <span className="text-red-600 font-semibold">Indisponível</span>
                    </>
                  )}
                </div>
              )}

              {/* Add to Cart Button */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  size="lg"
                  className="flex-1 h-14 text-lg"
                  onClick={handleAddToCart}
                  disabled={!selectedVariant || !selectedVariant.available || selectedVariant.stock === 0}
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Adicionar ao Carrinho
                </Button>
                <Link href="/produtos" className="sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full h-14">
                    <ChevronLeft className="w-5 h-5 mr-2" />
                    Continuar Comprando
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
