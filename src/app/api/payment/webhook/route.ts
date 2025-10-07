import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mapPaymentStatus } from "@/lib/pagarme";

/**
 * POST /api/payment/webhook
 * Webhook para receber notificações de mudança de status do Pagar.me
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    console.log("📩 Webhook recebido:", JSON.stringify(body, null, 2));

    // Validar se é um evento válido
    if (!body.id || !body.current_status) {
      return NextResponse.json(
        { error: "Payload inválido" },
        { status: 400 }
      );
    }

    const transactionId = body.id.toString();
    const newStatus = body.current_status;
    const fingerprint = body.fingerprint;

    // TODO: Validar fingerprint/signature para garantir que o webhook é legítimo
    // Pagar.me envia um hash que deve ser validado com sua chave secreta

    // Buscar pedido pelo paymentId
    const order = await prisma.order.findFirst({
      where: { paymentId: transactionId },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    if (!order) {
      console.warn(`⚠️ Pedido não encontrado para transação ${transactionId}`);
      return NextResponse.json(
        { error: "Pedido não encontrado" },
        { status: 404 }
      );
    }

    // Mapear status do Pagar.me para nosso sistema
    const mappedStatus = mapPaymentStatus(newStatus);

    // Atualizar status do pedido
    const updatedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: mappedStatus as any,
        status:
          mappedStatus === "PAID"
            ? "CONFIRMED"
            : mappedStatus === "FAILED"
            ? "CANCELLED"
            : order.status,
        paidAt: mappedStatus === "PAID" && !order.paidAt ? new Date() : order.paidAt,
        updatedAt: new Date(),
      },
    });

    console.log(
      `✅ Pedido ${order.orderNumber} atualizado: ${order.paymentStatus} → ${mappedStatus}`
    );

    // TODO: Enviar email de confirmação ao cliente quando status = PAID
    if (mappedStatus === "PAID") {
      console.log(`📧 Enviar email de confirmação para ${order.user.email}`);
      // Implementar envio de email aqui
    }

    // TODO: Enviar email de falha quando status = FAILED
    if (mappedStatus === "FAILED") {
      console.log(`📧 Enviar email de falha para ${order.user.email}`);
      // Implementar envio de email aqui
    }

    return NextResponse.json({
      success: true,
      order: {
        orderNumber: updatedOrder.orderNumber,
        oldStatus: order.paymentStatus,
        newStatus: mappedStatus,
      },
    });
  } catch (error: any) {
    console.error("❌ Erro ao processar webhook:", error);
    return NextResponse.json(
      {
        error: "Erro ao processar webhook",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payment/webhook
 * Endpoint de verificação (health check)
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    message: "Webhook endpoint ativo",
  });
}
