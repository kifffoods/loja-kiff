"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Search, SlidersHorizontal, X } from "lucide-react";

interface Manufacturer {
  id: string;
  name: string;
  slug: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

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
  shortDescription?: string;
  image?: string;
  unit: string;
  manufacturer?: Manufacturer;
  category: Category;
  variants: ProductVariant[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedManufacturer, setSelectedManufacturer] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(true);

  useEffect(() => {
    // TODO: Buscar da API
    // Mock data
    const mockManufacturers: Manufacturer[] = [
      { id: "1", name: "KREM", slug: "krem" },
      { id: "2", name: "Marca Nacional", slug: "marca-nacional" },
    ];

    const mockCategories: Category[] = [
      { id: "1", name: "Molhos e Condimentos", slug: "molhos-condimentos" },
      { id: "2", name: "Grãos e Cereais", slug: "graos-cereais" },
      { id: "3", name: "Óleos e Azeites", slug: "oleos-azeites" },
    ];

    const mockProducts: Product[] = [
      {
        id: "1",
        name: "Peri Peri Sauce Hot",
        slug: "peri-peri-hot",
        shortDescription: "Molho picante de pimenta africana",
        image: "/products/peri-peri-hot.jpg",
        unit: "UN",
        manufacturer: mockManufacturers[0],
        category: mockCategories[0],
        variants: [
          { id: "v1", size: "125ml", priceB2C: 15.90, priceB2B: 12.50, stock: 50, available: true },
          { id: "v2", size: "250ml", priceB2C: 28.50, priceB2B: 22.00, stock: 35, available: true },
        ],
      },
      {
        id: "2",
        name: "Arroz Tipo 1 - Saco 5kg",
        slug: "arroz-tipo-1-5kg",
        shortDescription: "Arroz branco tipo 1, grãos longos e soltos",
        unit: "UN",
        manufacturer: mockManufacturers[1],
        category: mockCategories[1],
        variants: [
          { id: "v3", size: "5kg", priceB2C: 25.90, priceB2B: 22.50, stock: 150, available: true },
        ],
      },
      {
        id: "3",
        name: "Azeite Extra Virgem",
        slug: "azeite-extra-virgem",
        shortDescription: "Azeite de oliva extra virgem premium",
        unit: "UN",
        manufacturer: mockManufacturers[1],
        category: mockCategories[2],
        variants: [
          { id: "v4", size: "500ml", priceB2C: 35.90, priceB2B: 30.00, stock: 80, available: true },
          { id: "v5", size: "1L", priceB2C: 65.90, priceB2B: 55.00, stock: 40, available: true },
        ],
      },
    ];

    setManufacturers(mockManufacturers);
    setCategories(mockCategories);
    setProducts(mockProducts);
    setLoading(false);
  }, []);

  // Filter products
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      searchQuery === "" ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.shortDescription?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesManufacturer =
      !selectedManufacturer || product.manufacturer?.id === selectedManufacturer;

    const matchesCategory = !selectedCategory || product.category.id === selectedCategory;

    return matchesSearch && matchesManufacturer && matchesCategory;
  });

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedManufacturer(null);
    setSelectedCategory(null);
  };

  const hasActiveFilters = searchQuery !== "" || selectedManufacturer !== null || selectedCategory !== null;

  // Transform products for ProductCard
  const transformedProducts = filteredProducts.map((product) => {
    const lowestVariant = product.variants
      .filter((v) => v.available)
      .reduce((min, v) => (v.priceB2C < min.priceB2C ? v : min), product.variants[0]);

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      image: product.image,
      priceB2C: lowestVariant.priceB2C,
      priceB2B: lowestVariant.priceB2B,
      stock: product.variants.reduce((sum, v) => sum + v.stock, 0),
      unit: product.unit,
      minQuantityB2B: 1,
    };
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto px-4 pt-40 pb-20">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Nossos Produtos</h1>
            <p className="text-lg text-gray-600">
              Explore nosso catálogo completo de alimentos de qualidade
            </p>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Buscar produtos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg"
              />
            </div>
          </div>

          <div className="flex gap-8">
            {/* Filters Sidebar */}
            <aside className={`${showFilters ? "w-64" : "w-0"} transition-all duration-300 overflow-hidden flex-shrink-0`}>
              <Card className="sticky top-32">
                <CardContent className="p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold flex items-center">
                      <SlidersHorizontal className="w-5 h-5 mr-2" />
                      Filtros
                    </h2>
                    {hasActiveFilters && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="text-primary"
                      >
                        Limpar
                      </Button>
                    )}
                  </div>

                  {/* Manufacturer Filter */}
                  <div>
                    <h3 className="font-semibold mb-3 text-gray-700">Fabricante</h3>
                    <div className="space-y-2">
                      {manufacturers.map((manufacturer) => (
                        <button
                          key={manufacturer.id}
                          onClick={() =>
                            setSelectedManufacturer(
                              selectedManufacturer === manufacturer.id ? null : manufacturer.id
                            )
                          }
                          className={`
                            w-full text-left px-3 py-2 rounded-lg transition-colors
                            ${
                              selectedManufacturer === manufacturer.id
                                ? "bg-primary text-white"
                                : "hover:bg-gray-100 text-gray-700"
                            }
                          `}
                        >
                          {manufacturer.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category Filter */}
                  <div>
                    <h3 className="font-semibold mb-3 text-gray-700">Categoria</h3>
                    <div className="space-y-2">
                      {categories.map((category) => (
                        <button
                          key={category.id}
                          onClick={() =>
                            setSelectedCategory(selectedCategory === category.id ? null : category.id)
                          }
                          className={`
                            w-full text-left px-3 py-2 rounded-lg transition-colors text-sm
                            ${
                              selectedCategory === category.id
                                ? "bg-primary text-white"
                                : "hover:bg-gray-100 text-gray-700"
                            }
                          `}
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </aside>

            {/* Products Grid */}
            <div className="flex-1">
              {/* Active Filters */}
              {hasActiveFilters && (
                <div className="mb-6 flex flex-wrap gap-2 items-center">
                  <span className="text-sm font-semibold text-gray-700">Filtros ativos:</span>
                  {searchQuery && (
                    <Badge variant="secondary" className="flex items-center gap-2">
                      Busca: "{searchQuery}"
                      <X
                        className="w-3 h-3 cursor-pointer"
                        onClick={() => setSearchQuery("")}
                      />
                    </Badge>
                  )}
                  {selectedManufacturer && (
                    <Badge variant="secondary" className="flex items-center gap-2">
                      {manufacturers.find((m) => m.id === selectedManufacturer)?.name}
                      <X
                        className="w-3 h-3 cursor-pointer"
                        onClick={() => setSelectedManufacturer(null)}
                      />
                    </Badge>
                  )}
                  {selectedCategory && (
                    <Badge variant="secondary" className="flex items-center gap-2">
                      {categories.find((c) => c.id === selectedCategory)?.name}
                      <X
                        className="w-3 h-3 cursor-pointer"
                        onClick={() => setSelectedCategory(null)}
                      />
                    </Badge>
                  )}
                </div>
              )}

              {/* Results Count */}
              <div className="mb-6 flex items-center justify-between">
                <p className="text-gray-600">
                  {filteredProducts.length} produto{filteredProducts.length !== 1 ? "s" : ""}{" "}
                  encontrado{filteredProducts.length !== 1 ? "s" : ""}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="md:hidden"
                >
                  <SlidersHorizontal className="w-4 h-4 mr-2" />
                  {showFilters ? "Ocultar" : "Mostrar"} Filtros
                </Button>
              </div>

              {/* Products */}
              {loading ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="aspect-square bg-gray-200 rounded-lg mb-4"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-gray-400 mb-4">
                    <Search className="w-16 h-16 mx-auto" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    Nenhum produto encontrado
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Tente ajustar os filtros ou buscar por outro termo
                  </p>
                  <Button onClick={clearFilters}>Limpar Filtros</Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {transformedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
