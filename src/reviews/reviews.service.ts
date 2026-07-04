import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from './review.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private reviewRepository: Repository<Review>,
  ) {}

  async findByProduct(productId: string) {
    return this.reviewRepository.find({
      where: { productId },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(
    userId: string,
    productId: string,
    rating: number,
    comment?: string,
  ) {
    const existing = await this.reviewRepository.findOne({
      where: { productId, userId },
    });
    if (existing)
      throw new ConflictException('You already reviewed this product');

    const review = this.reviewRepository.create({
      userId,
      productId,
      rating,
      comment,
    });
    return this.reviewRepository.save(review);
  }

  async remove(id: string, userId: string) {
    const review = await this.reviewRepository.findOne({
      where: { id, userId },
    });
    if (!review) throw new NotFoundException('Review not found');
    return this.reviewRepository.remove(review);
  }
}
