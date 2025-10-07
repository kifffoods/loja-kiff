import pagarme from "pagarme";

/**
 * Cliente Pagar.me configurado
 * Utiliza as credenciais do ambiente
 */
export async function getPagarmeClient() {
  const apiKey = process.env.PAGARME_API_KEY;
  
  if (!apiKey) {
    throw new Error("PAGARME_API_KEY não configurada no ambiente");
  }

  return pagarme.client.connect({ api_key: apiKey });
}

/**
 * Formata dados do cliente para a API Pagar.me
 */
export function formatCustomerData(user: any, userType: string) {
  const baseData = {
    external_id: user.id,
    name: user.name,
    email: user.email,
    type: userType === "B2B" ? "corporation" : "individual",
    country: "br",
    phone_numbers: user.phone ? [`+55${user.phone.replace(/\D/g, "")}`] : undefined,
    documents: [] as any[],
  };

  // Adicionar documento (CPF ou CNPJ)
  if (userType === "B2C" && user.cpf) {
    baseData.documents.push({
      type: "cpf",
      number: user.cpf.replace(/\D/g, ""),
    });
  } else if (userType === "B2B" && user.cnpj) {
    baseData.documents.push({
      type: "cnpj",
      number: user.cnpj.replace(/\D/g, ""),
    });
  }

  return baseData;
}

/**
 * Formata endereço para a API Pagar.me
 */
export function formatAddress(address: any) {
  return {
    street: address.street || address.shippingStreet,
    street_number: address.number || address.shippingNumber,
    complementary: address.complement || address.shippingComplement || "",
    neighborhood: address.neighborhood || address.shippingNeighborhood,
    city: address.city || address.shippingCity,
    state: address.state || address.shippingState,
    zipcode: (address.zipCode || address.shippingZipCode).replace(/\D/g, ""),
    country: "br",
  };
}

/**
 * Formata itens do pedido para a API Pagar.me
 */
export function formatOrderItems(items: any[]) {
  return items.map((item) => ({
    id: item.productId || item.id,
    title: item.name || item.product?.name,
    unit_price: Math.round(item.price * 100), // Converter para centavos
    quantity: item.quantity,
    tangible: true,
  }));
}

/**
 * Processa resposta de transação
 */
export function parseTransactionResponse(transaction: any) {
  return {
    id: transaction.id,
    status: transaction.status,
    amount: transaction.amount,
    paid_amount: transaction.paid_amount,
    installments: transaction.installments,
    payment_method: transaction.payment_method,
    
    // Cartão
    card_brand: transaction.card?.brand,
    card_last_digits: transaction.card?.last_digits,
    card_holder_name: transaction.card?.holder_name,
    
    // Boleto
    boleto_url: transaction.boleto_url,
    boleto_barcode: transaction.boleto_barcode,
    boleto_expiration_date: transaction.boleto_expiration_date,
    
    // PIX
    pix_qr_code: transaction.pix_qr_code,
    pix_expiration_date: transaction.pix_expiration_date,
  };
}

/**
 * Mapeia status do Pagar.me para status interno
 */
export function mapPaymentStatus(pagarmeStatus: string): string {
  const statusMap: Record<string, string> = {
    processing: "PROCESSING",
    authorized: "PROCESSING",
    paid: "PAID",
    refunded: "REFUNDED",
    waiting_payment: "PENDING",
    pending_refund: "PROCESSING",
    refused: "FAILED",
    chargedback: "REFUNDED",
    analyzing: "PROCESSING",
    pending_review: "PROCESSING",
  };

  return statusMap[pagarmeStatus] || "PENDING";
}
