import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItem } from './cart-item.entity';
import { ProductsService } from '../products/products.service';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem)
    private cartRepository: Repository<CartItem>,
    private productsService: ProductsService,
  ) {}

  async getCart(userId: string) {
    return this.cartRepository.find({
      where: { userId },
      relations: { product: true },
    });
  }

  async addItem(userId: string, productId: string, quantity: number = 1) {
    const product = await this.productsService.findOne(productId);
    if (!product.isPublished) {
      throw new BadRequestException('Product is not available');
    }

    let cartItem = await this.cartRepository.findOne({
      where: { userId, productId },
    });

    if (cartItem) {
      cartItem.quantity += quantity;
    } else {
      cartItem = this.cartRepository.create({ userId, productId, quantity });
    }

    return this.cartRepository.save(cartItem);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cartItem = await this.cartRepository.findOne({
      where: { id: itemId, userId },
    });
    if (!cartItem) throw new NotFoundException('Cart item not found');

    if (quantity < 1) {
      return this.removeItem(userId, itemId);
    }

    cartItem.quantity = quantity;
    return this.cartRepository.save(cartItem);
  }

  async removeItem(userId: string, itemId: string) {
    const cartItem = await this.cartRepository.findOne({
      where: { id: itemId, userId },
    });
    if (!cartItem) throw new NotFoundException('Cart item not found');
    return this.cartRepository.remove(cartItem);
  }

  async clearCart(userId: string) {
    await this.cartRepository.delete({ userId });
    return { message: 'Cart cleared' };
  }
}
