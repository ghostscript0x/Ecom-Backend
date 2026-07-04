import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import appConfig from '../../config/app.config';
import type { ConfigType } from '@nestjs/config';

@Injectable()
export class PaystackProvider {
  private headers: Record<string, string>;
  private baseUrl: string;

  constructor(
    private httpService: HttpService,
    @Inject(appConfig.KEY)
    config: ConfigType<typeof appConfig>,
  ) {
    this.headers = {
      Authorization: `Bearer ${config.paystack.secretKey}`,
      'Content-Type': 'application/json',
    };
    this.baseUrl = config.paystack.baseUrl;
  }

  async initializeTransaction(params: {
    email: string;
    amount: number;
    reference: string;
    metadata?: Record<string, any>;
  }) {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.getBaseUrl()}/transaction/initialize`,
          {
            email: params.email,
            amount: params.amount * 100,
            reference: params.reference,
            metadata: params.metadata,
            callback_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/payment/callback`,
          },
          { headers: this.headers },
        ),
      );
      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data || 'Payment initialization failed',
        error.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  async verifyTransaction(reference: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `${this.getBaseUrl()}/transaction/verify/${reference}`,
          { headers: this.headers },
        ),
      );
      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data || 'Payment verification failed',
        error.response?.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  private getBaseUrl(): string {
    return this.baseUrl;
  }
}
