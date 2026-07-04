import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { CartService } from '../cart/cart.service';
import { ProductsService } from '../products/products.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private orderItemRepository: Repository<OrderItem>,
    private cartService: CartService,
    private productsService: ProductsService,
  ) {}

  async findAll(userId?: string) {
    const where = userId ? { userId } : {};
    return this.orderRepository.find({
      where,
      relations: { items: { product: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, userId?: string) {
    const where: any = { id };
    if (userId) where.userId = userId;

    const order = await this.orderRepository.findOne({
      where,
      relations: { items: { product: true } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async create(userId: string, dto: CreateOrderDto) {
    const cartItems = await this.cartService.getCart(userId);
    if (!cartItems.length) {
      throw new BadRequestException('Cart is empty');
    }

    let total = 0;
    const orderItems: OrderItem[] = [];

    for (const cartItem of cartItems) {
      const product = cartItem.product;
      if (product.stock < cartItem.quantity) {
        throw new BadRequestException(`Insufficient stock for ${product.name}`);
      }

      const itemTotal = Number(product.price) * cartItem.quantity;
      total += itemTotal;

      const orderItem = this.orderItemRepository.create({
        productId: product.id,
        price: Number(product.price),
        quantity: cartItem.quantity,
      });
      orderItems.push(orderItem);
    }

    const order = this.orderRepository.create({
      userId,
      total,
      status: OrderStatus.PENDING,
      shippingAddress: dto.shippingAddress,
      phone: dto.phone,
      items: orderItems,
    });

    const savedOrder = await this.orderRepository.save(order);

    for (const cartItem of cartItems) {
      await this.productsService.updateStock(
        cartItem.productId,
        cartItem.quantity,
      );
    }

    await this.cartService.clearCart(userId);

    return this.findOne(savedOrder.id);
  }

  async updateStatus(id: string, status: OrderStatus) {
    const order = await this.findOne(id);
    order.status = status;
    return this.orderRepository.save(order);
  }

  async findByPaymentReference(reference: string) {
    return this.orderRepository.findOne({
      where: { paymentReference: reference },
    });
  }

  async updatePaymentReference(id: string, reference: string) {
    const order = await this.findOne(id);
    order.paymentReference = reference;
    return this.orderRepository.save(order);
  }
}
