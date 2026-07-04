import { Injectable, BadRequestException } from '@nestjs/common';
import { PaystackProvider } from './providers/paystack.provider';
import { OrdersService } from '../orders/orders.service';
import { v4 as uuidv4 } from 'uuid';
import { InitializePaymentDto } from './dto/initialize-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private paystackProvider: PaystackProvider,
    private ordersService: OrdersService,
  ) {}

  async initializePayment(
    userId: string,
    userEmail: string,
    dto: InitializePaymentDto,
  ) {
    const order = await this.ordersService.findOne(dto.orderId, userId);
    if (!order) throw new BadRequestException('Order not found');

    const reference = `PAY-${uuidv4()}`;
    await this.ordersService.updatePaymentReference(order.id, reference);

    const response = await this.paystackProvider.initializeTransaction({
      email: userEmail,
      amount: Number(order.total),
      reference,
      metadata: { orderId: order.id, userId },
    });

    return response;
  }

  async verifyPayment(reference: string) {
    const response = await this.paystackProvider.verifyTransaction(reference);
    return response;
  }

  async handleWebhook(payload: any) {
    if (payload.event === 'charge.success' && payload.data?.reference) {
      const order = await this.ordersService.findByPaymentReference(
        payload.data.reference,
      );
      if (order) {
        await this.ordersService.updateStatus(order.id, 'confirmed' as any);
      }
    }
    return { received: true };
  }
}
