import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import {
  getPagarmeClient,
  formatCustomerData,
  formatAddress,
  formatOrderItems,
  parseTransactionResponse,
  mapPaymentStatus,
} from "@/lib/pagarme";

/**
 * POST /api/payment/checkout
 * Processa o pagamento via Pagar.me
 */
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
    const session = await getServerSession();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Não autenticado" },
        { status: 401 }
      );
    }

    // Buscar usuário
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Parse do body
    const body = await request.json();
    const {
      cartItems,
      paymentMethod,
      shippingAddress,
      cardData,
      installments = 1,
    } = body;

    // Validar dados obrigatórios
    if (!cartItems || cartItems.length === 0) {
      return NextResponse.json(
        { error: "Carrinho vazio" },
        { status: 400 }
      );
    }

    if (!paymentMethod) {
      return NextResponse.json(
        { error: "Método de pagamento não especificado" },
        { status: 400 }
      );
    }

    if (!shippingAddress) {
      return NextResponse.json(
        { error: "Endereço de entrega não especificado" },
        { status: 400 }
      );
    }

    // Buscar produtos e calcular totais
    const productIds = cartItems.map((item: any) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    let subtotal = 0;
    const orderItems = cartItems.map((item: any) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) {
        throw new Error(`Produto ${item.productId} não encontrado`);
      }

      const price = user.userType === "B2B" ? product.priceB2B : product.priceB2C;
      const itemSubtotal = price * item.quantity;
      subtotal += itemSubtotal;

      return {
        productId: product.id,
        name: product.name,
        quantity: item.quantity,
        price,
        subtotal: itemSubtotal,
      };
    });

    const shipping = 0; // TODO: Calcular frete
    const total = subtotal + shipping;

    // Gerar número do pedido
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Preparar dados para o Pagar.me
    const client = await getPagarmeClient();
    const customer = formatCustomerData(user, user.userType);
    const billing = formatAddress(shippingAddress);
    const shipping_data = {
      ...formatAddress(shippingAddress),
      name: user.name,
      fee: Math.round(shipping * 100), // Centavos
    };
    const items = formatOrderItems(orderItems);

    // Preparar objeto de transação
    const transactionData: any = {
      amount: Math.round(total * 100), // Centavos
      payment_method: paymentMethod.toLowerCase(),
      customer,
      billing,
      shipping: shipping_data,
      items,
      metadata: {
        order_number: orderNumber,
        user_id: user.id,
      },
    };

    // Adicionar dados específicos por método de pagamento
    if (paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") {
      if (!cardData) {
        return NextResponse.json(
          { error: "Dados do cartão não fornecidos" },
          { status: 400 }
        );
      }

      transactionData.card_number = cardData.number.replace(/\s/g, "");
      transactionData.card_holder_name = cardData.holderName;
      transactionData.card_expiration_date = cardData.expirationDate.replace("/", "");
      transactionData.card_cvv = cardData.cvv;
      transactionData.installments = installments;
      
      if (paymentMethod === "DEBIT_CARD") {
        transactionData.payment_method = "debit_card";
      }
    } else if (paymentMethod === "BOLETO") {
      transactionData.payment_method = "boleto";
      transactionData.boleto_expiration_date = new Date(
        Date.now() + 3 * 24 * 60 * 60 * 1000
      ).toISOString(); // 3 dias
    } else if (paymentMethod === "PIX") {
      transactionData.payment_method = "pix";
      transactionData.pix_expiration_date = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      ).toISOString(); // 24 horas
    }

    // Processar pagamento no Pagar.me
    let transaction;
    try {
      transaction = await client.transactions.create(transactionData);
    } catch (pagarmeError: any) {
      console.error("Erro Pagar.me:", pagarmeError);
      return NextResponse.json(
        {
          error: "Erro ao processar pagamento",
          details: pagarmeError.response?.errors || pagarmeError.message,
        },
        { status: 400 }
      );
    }

    const paymentResponse = parseTransactionResponse(transaction);

    // Criar pedido no banco de dados
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: user.id,
        status: "PENDING",
        subtotal,
        shipping,
        total,
        
        // Endereço
        shippingStreet: shippingAddress.street,
        shippingNumber: shippingAddress.number,
        shippingComplement: shippingAddress.complement,
        shippingNeighborhood: shippingAddress.neighborhood,
        shippingCity: shippingAddress.city,
        shippingState: shippingAddress.state,
        shippingZipCode: shippingAddress.zipCode,
        
        // Pagamento
        paymentMethod: paymentMethod as any,
        paymentStatus: mapPaymentStatus(transaction.status) as any,
        paymentId: transaction.id.toString(),
        installments,
        
        // Detalhes do pagamento
        cardLastDigits: paymentResponse.card_last_digits,
        cardBrand: paymentResponse.card_brand,
        cardHolderName: paymentResponse.card_holder_name,
        boletoUrl: paymentResponse.boleto_url,
        boletoBarcode: paymentResponse.boleto_barcode,
        boletoExpiresAt: paymentResponse.boleto_expiration_date
          ? new Date(paymentResponse.boleto_expiration_date)
          : null,
        pixQrCode: paymentResponse.pix_qr_code,
        pixExpiresAt: paymentResponse.pix_expiration_date
          ? new Date(paymentResponse.pix_expiration_date)
          : null,
        
        // Itens do pedido
        items: {
          create: orderItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          })),
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    // Limpar carrinho do usuário
    await prisma.cartItem.deleteMany({
      where: { userId: user.id },
    });

    // Retornar resultado
    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        total: order.total,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        
        // Dados específicos para o frontend
        boletoUrl: order.boletoUrl,
        boletoBarcode: order.boletoBarcode,
        pixQrCode: order.pixQrCode,
      },
    });
  } catch (error: any) {
    console.error("Erro no checkout:", error);
    return NextResponse.json(
      {
        error: "Erro ao processar checkout",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
