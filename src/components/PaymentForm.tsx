"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  CreditCard,
  Smartphone,
  FileText,
  QrCode,
  Loader2,
} from "lucide-react";

interface PaymentFormProps {
  total: number;
  onSubmit: (paymentData: any) => Promise<void>;
}

export default function PaymentForm({ total, onSubmit }: PaymentFormProps) {
  const [paymentMethod, setPaymentMethod] = useState<string>("CREDIT_CARD");
  const [installments, setInstallments] = useState<number>(1);
  const [loading, setLoading] = useState(false);

  // Dados do cartão
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  const handleCardNumberChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    const formatted = cleaned.replace(/(\d{4})/g, "$1 ").trim();
    setCardNumber(formatted);
  };

  const handleExpiryChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 2) {
      setCardExpiry(cleaned);
    } else {
      setCardExpiry(`${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`);
    }
  };

  const handleCvvChange = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 4);
    setCardCvv(cleaned);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const paymentData: any = {
        paymentMethod,
        installments,
      };

      if (paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") {
        paymentData.cardData = {
          number: cardNumber.replace(/\s/g, ""),
          holderName: cardName,
          expirationDate: cardExpiry,
          cvv: cardCvv,
        };
      }

      await onSubmit(paymentData);
    } finally {
      setLoading(false);
    }
  };

  const getInstallmentOptions = () => {
    const maxInstallments = 12;
    const installmentValue = total / maxInstallments;
    const options = [];

    for (let i = 1; i <= maxInstallments; i++) {
      const value = total / i;
      options.push({
        value: i,
        label:
          i === 1
            ? `À vista - R$ ${total.toFixed(2)}`
            : `${i}x de R$ ${value.toFixed(2)}`,
      });
    }

    return options;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <Label className="text-lg font-semibold mb-4 block">
          Selecione a forma de pagamento
        </Label>

        <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
          <div className="space-y-3">
            {/* Cartão de Crédito */}
            <Card
              className={`cursor-pointer transition ${
                paymentMethod === "CREDIT_CARD"
                  ? "border-primary border-2"
                  : "hover:border-gray-400"
              }`}
              onClick={() => setPaymentMethod("CREDIT_CARD")}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="CREDIT_CARD" id="credit-card" />
                  <CreditCard className="w-6 h-6 text-primary" />
                  <div className="flex-1">
                    <Label htmlFor="credit-card" className="cursor-pointer">
                      Cartão de Crédito
                    </Label>
                    <p className="text-sm text-gray-500">
                      Parcelamento em até 12x
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cartão de Débito */}
            <Card
              className={`cursor-pointer transition ${
                paymentMethod === "DEBIT_CARD"
                  ? "border-primary border-2"
                  : "hover:border-gray-400"
              }`}
              onClick={() => setPaymentMethod("DEBIT_CARD")}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="DEBIT_CARD" id="debit-card" />
                  <Smartphone className="w-6 h-6 text-primary" />
                  <div className="flex-1">
                    <Label htmlFor="debit-card" className="cursor-pointer">
                      Cartão de Débito
                    </Label>
                    <p className="text-sm text-gray-500">
                      Pagamento à vista
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PIX */}
            <Card
              className={`cursor-pointer transition ${
                paymentMethod === "PIX"
                  ? "border-primary border-2"
                  : "hover:border-gray-400"
              }`}
              onClick={() => setPaymentMethod("PIX")}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="PIX" id="pix" />
                  <QrCode className="w-6 h-6 text-primary" />
                  <div className="flex-1">
                    <Label htmlFor="pix" className="cursor-pointer">
                      PIX
                    </Label>
                    <p className="text-sm text-gray-500">
                      Aprovação imediata
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Boleto */}
            <Card
              className={`cursor-pointer transition ${
                paymentMethod === "BOLETO"
                  ? "border-primary border-2"
                  : "hover:border-gray-400"
              }`}
              onClick={() => setPaymentMethod("BOLETO")}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="BOLETO" id="boleto" />
                  <FileText className="w-6 h-6 text-primary" />
                  <div className="flex-1">
                    <Label htmlFor="boleto" className="cursor-pointer">
                      Boleto Bancário
                    </Label>
                    <p className="text-sm text-gray-500">
                      Vencimento em 3 dias úteis
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </RadioGroup>
      </div>

      {/* Formulário de Cartão */}
      {(paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") && (
        <Card>
          <CardContent className="p-6 space-y-4">
            <div>
              <Label htmlFor="cardNumber">Número do Cartão</Label>
              <Input
                id="cardNumber"
                placeholder="0000 0000 0000 0000"
                value={cardNumber}
                onChange={(e) => handleCardNumberChange(e.target.value)}
                maxLength={19}
                required
              />
            </div>

            <div>
              <Label htmlFor="cardName">Nome no Cartão</Label>
              <Input
                id="cardName"
                placeholder="Como está impresso no cartão"
                value={cardName}
                onChange={(e) => setCardName(e.target.value.toUpperCase())}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cardExpiry">Validade</Label>
                <Input
                  id="cardExpiry"
                  placeholder="MM/AA"
                  value={cardExpiry}
                  onChange={(e) => handleExpiryChange(e.target.value)}
                  maxLength={5}
                  required
                />
              </div>

              <div>
                <Label htmlFor="cardCvv">CVV</Label>
                <Input
                  id="cardCvv"
                  type="password"
                  placeholder="000"
                  value={cardCvv}
                  onChange={(e) => handleCvvChange(e.target.value)}
                  maxLength={4}
                  required
                />
              </div>
            </div>

            {/* Parcelamento (apenas para crédito) */}
            {paymentMethod === "CREDIT_CARD" && (
              <div>
                <Label htmlFor="installments">Parcelamento</Label>
                <select
                  id="installments"
                  value={installments}
                  onChange={(e) => setInstallments(Number(e.target.value))}
                  className="w-full p-2 border rounded-lg"
                >
                  {getInstallmentOptions().map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Informações PIX/Boleto */}
      {paymentMethod === "PIX" && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <p className="text-sm text-blue-900">
              ℹ️ Após confirmar o pedido, você receberá o QR Code PIX para
              efetuar o pagamento. O pagamento é aprovado instantaneamente.
            </p>
          </CardContent>
        </Card>
      )}

      {paymentMethod === "BOLETO" && (
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="p-4">
            <p className="text-sm text-orange-900">
              ℹ️ Após confirmar o pedido, você receberá o boleto para pagamento.
              O prazo de compensação é de 1-3 dias úteis após o pagamento.
            </p>
          </CardContent>
        </Card>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Processando...
          </>
        ) : (
          `Finalizar Pagamento - R$ ${total.toFixed(2)}`
        )}
      </Button>

      <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
        <span>Pagamento 100% seguro via Pagar.me (Stone)</span>
      </div>
    </form>
  );
}
