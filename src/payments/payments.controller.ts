import { Controller, Post, Get, Body, Param, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { InitializePaymentDto } from './dto/initialize-payment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { Request } from 'express';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private paymentsService: PaymentsService) {}

  @Post('initialize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initialize a payment' })
  initialize(@CurrentUser() user: any, @Body() dto: InitializePaymentDto) {
    return this.paymentsService.initializePayment(user.id, user.email, dto);
  }

  @Get('verify/:reference')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify a payment' })
  verify(@Param('reference') reference: string) {
    return this.paymentsService.verifyPayment(reference);
  }

  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Paystack webhook' })
  handleWebhook(@Req() req: Request) {
    return this.paymentsService.handleWebhook(req.body);
  }
}
