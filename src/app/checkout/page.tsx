"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/cartStore";
import Header from "@/components/Header";
import PaymentForm from "@/components/PaymentForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/utils";
import {
  CheckCircle,
  MapPin,
  Package,
  CreditCard,
  Loader2,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";

export default function CheckoutPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { items, getTotalPrice, clearCart } = useCartStore();

  const [step, setStep] = useState(1); // 1: Endereço, 2: Pagamento, 3: Confirmação
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<any>(null);

  // Dados de endereço
  const [address, setAddress] = useState({
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    zipCode: "",
  });

  // Redirecionar se não autenticado
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Redirecionar se carrinho vazio
  useEffect(() => {
    if (items.length === 0 && step < 3) {
      router.push("/carrinho");
    }
  }, [items, step, router]);

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handlePaymentSubmit = async (paymentData: any) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/payment/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cartItems: items,
          paymentMethod: paymentData.paymentMethod,
          shippingAddress: address,
          cardData: paymentData.cardData,
          installments: paymentData.installments || 1,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Erro ao processar pagamento");
      }

      setOrderResult(data.order);
      setStep(3);
      clearCart();
    } catch (err: any) {
      console.error("Erro no checkout:", err);
      setError(err.message || "Erro ao processar pagamento");
    } finally {
      setLoading(false);
    }
  };

  const handleCepSearch = async () => {
    const cep = address.zipCode.replace(/\D/g, "");
    if (cep.length !== 8) return;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();

      if (!data.erro) {
        setAddress((prev) => ({
          ...prev,
          street: data.logradouro || prev.street,
          neighborhood: data.bairro || prev.neighborhood,
          city: data.localidade || prev.city,
          state: data.uf || prev.state,
        }));
      }
    } catch (error) {
      console.error("Erro ao buscar CEP:", error);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const total = getTotalPrice();

  // Página de confirmação
  if (step === 3 && orderResult) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="container mx-auto px-4 pt-32 pb-20">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="p-8 text-center">
              <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h1 className="text-3xl font-bold mb-2">Pedido Realizado!</h1>
              <p className="text-gray-600 mb-6">
                Número do pedido:{" "}
                <span className="font-bold">{orderResult.orderNumber}</span>
              </p>

              <div className="bg-gray-50 rounded-lg p-6 mb-6 text-left">
                <h3 className="font-semibold mb-4">Detalhes do Pagamento:</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Método:</span>
                    <span className="font-semibold">
                      {orderResult.paymentMethod === "CREDIT_CARD" &&
                        "Cartão de Crédito"}
                      {orderResult.paymentMethod === "DEBIT_CARD" &&
                        "Cartão de Débito"}
                      {orderResult.paymentMethod === "PIX" && "PIX"}
                      {orderResult.paymentMethod === "BOLETO" && "Boleto"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <span className="font-semibold text-lg text-primary">
                      {formatCurrency(orderResult.total)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span
                      className={`font-semibold ${
                        orderResult.paymentStatus === "PAID"
                          ? "text-green-600"
                          : "text-yellow-600"
                      }`}
                    >
                      {orderResult.paymentStatus === "PAID"
                        ? "✓ Pago"
                        : "⏳ Aguardando pagamento"}
                    </span>
                  </div>
                </div>
              </div>

              {/* PIX */}
              {orderResult.paymentMethod === "PIX" && orderResult.pixQrCode && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                  <h3 className="font-semibold mb-4 text-blue-900">
                    Pague com PIX
                  </h3>
                  <div className="bg-white p-4 rounded-lg mb-4">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                        orderResult.pixQrCode
                      )}`}
                      alt="QR Code PIX"
                      className="mx-auto"
                    />
                  </div>
                  <p className="text-sm text-blue-800 mb-2">
                    Escaneie o QR Code com o app do seu banco
                  </p>
                  <div className="bg-white p-3 rounded border text-xs font-mono break-all">
                    {orderResult.pixQrCode}
                  </div>
                </div>
              )}

              {/* Boleto */}
              {orderResult.paymentMethod === "BOLETO" &&
                orderResult.boletoUrl && (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 mb-6">
                    <h3 className="font-semibold mb-4 text-orange-900">
                      Boleto Bancário
                    </h3>
                    <p className="text-sm text-orange-800 mb-4">
                      Clique no botão abaixo para visualizar e imprimir o
                      boleto
                    </p>
                    <Button asChild className="w-full mb-3">
                      <a
                        href={orderResult.boletoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Visualizar Boleto
                      </a>
                    </Button>
                    {orderResult.boletoBarcode && (
                      <div className="text-xs font-mono bg-white p-3 rounded border">
                        {orderResult.boletoBarcode}
                      </div>
                    )}
                  </div>
                )}

              <div className="space-y-3">
                <Button asChild className="w-full" size="lg">
                  <Link href="/pedidos">Ver Meus Pedidos</Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/">Voltar para Home</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 pt-32 pb-20">
        <h1 className="text-4xl font-bold mb-8">Finalizar Compra</h1>

        {/* Indicador de Etapas */}
        <div className="flex items-center justify-center mb-8 space-x-4">
          <div
            className={`flex items-center ${
              step >= 1 ? "text-primary" : "text-gray-400"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                step >= 1 ? "bg-primary text-white" : "bg-gray-200"
              }`}
            >
              <MapPin className="w-5 h-5" />
            </div>
            <span className="ml-2 font-semibold hidden sm:inline">
              Endereço
            </span>
          </div>

          <div className="w-12 h-0.5 bg-gray-300"></div>

          <div
            className={`flex items-center ${
              step >= 2 ? "text-primary" : "text-gray-400"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                step >= 2 ? "bg-primary text-white" : "bg-gray-200"
              }`}
            >
              <CreditCard className="w-5 h-5" />
            </div>
            <span className="ml-2 font-semibold hidden sm:inline">
              Pagamento
            </span>
          </div>

          <div className="w-12 h-0.5 bg-gray-300"></div>

          <div
            className={`flex items-center ${
              step >= 3 ? "text-primary" : "text-gray-400"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                step >= 3 ? "bg-primary text-white" : "bg-gray-200"
              }`}
            >
              <CheckCircle className="w-5 h-5" />
            </div>
            <span className="ml-2 font-semibold hidden sm:inline">
              Confirmação
            </span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Conteúdo Principal */}
          <div className="lg:col-span-2">
            {error && (
              <Card className="mb-6 bg-red-50 border-red-200">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-red-900 mb-1">
                        Erro no Pagamento
                      </h3>
                      <p className="text-sm text-red-800">{error}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Etapa 1: Endereço */}
            {step === 1 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="w-5 h-5 mr-2" />
                    Endereço de Entrega
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddressSubmit} className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-2">
                        <Label htmlFor="zipCode">CEP</Label>
                        <Input
                          id="zipCode"
                          value={address.zipCode}
                          onChange={(e) =>
                            setAddress({ ...address, zipCode: e.target.value })
                          }
                          onBlur={handleCepSearch}
                          placeholder="00000-000"
                          required
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleCepSearch}
                          className="w-full"
                        >
                          Buscar
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-4">
                      <div className="col-span-3">
                        <Label htmlFor="street">Rua</Label>
                        <Input
                          id="street"
                          value={address.street}
                          onChange={(e) =>
                            setAddress({ ...address, street: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="number">Número</Label>
                        <Input
                          id="number"
                          value={address.number}
                          onChange={(e) =>
                            setAddress({ ...address, number: e.target.value })
                          }
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="complement">
                        Complemento (opcional)
                      </Label>
                      <Input
                        id="complement"
                        value={address.complement}
                        onChange={(e) =>
                          setAddress({ ...address, complement: e.target.value })
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="neighborhood">Bairro</Label>
                      <Input
                        id="neighborhood"
                        value={address.neighborhood}
                        onChange={(e) =>
                          setAddress({
                            ...address,
                            neighborhood: e.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-2">
                        <Label htmlFor="city">Cidade</Label>
                        <Input
                          id="city"
                          value={address.city}
                          onChange={(e) =>
                            setAddress({ ...address, city: e.target.value })
                          }
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="state">Estado</Label>
                        <Input
                          id="state"
                          value={address.state}
                          onChange={(e) =>
                            setAddress({ ...address, state: e.target.value })
                          }
                          maxLength={2}
                          required
                        />
                      </div>
                    </div>

                    <Button type="submit" className="w-full" size="lg">
                      Continuar para Pagamento
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* Etapa 2: Pagamento */}
            {step === 2 && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center">
                        <MapPin className="w-5 h-5 mr-2" />
                        Endereço de Entrega
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setStep(1)}
                      >
                        Editar
                      </Button>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm">
                      {address.street}, {address.number}
                      {address.complement && ` - ${address.complement}`}
                    </p>
                    <p className="text-sm">
                      {address.neighborhood} - {address.city}/{address.state}
                    </p>
                    <p className="text-sm">CEP: {address.zipCode}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <CreditCard className="w-5 h-5 mr-2" />
                      Forma de Pagamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <PaymentForm total={total} onSubmit={handlePaymentSubmit} />
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* Resumo do Pedido */}
          <div className="lg:col-span-1">
            <Card className="sticky top-32">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  Resumo do Pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.productId} className="flex justify-between text-sm">
                      <span>
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Frete</span>
                    <span className="text-green-600">Grátis</span>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span className="text-primary">{formatCurrency(total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
