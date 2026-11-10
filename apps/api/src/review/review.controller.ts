import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ReviewService } from './review.service';

@Controller('review')
export class ReviewController {
  constructor(private readonly review: ReviewService) {}

  // Public: what a scanned QR code opens
  @Get('public/:code')
  publicVerify(@Param('code') code: string) {
    return this.review.publicVerify(code);
  }

  // Farmer: confirm PIN once, then read their own receipts
  @Post('farmer/session')
  farmerSession(@Body() body: any) {
    return this.review.farmerSession(body?.phone, body?.pin);
  }

  @Get('farmer/receipts')
  farmerReceipts(@Headers('authorization') auth: string) {
    return this.review.farmerReceipts(auth);
  }

  @Get('farmer/receipts/:id/photos')
  farmerReceiptPhotos(@Headers('authorization') auth: string, @Param('id') id: string) {
    return this.review.farmerReceiptPhotos(auth, id);
  }

  // Admin
  @Get('farmers')
  farmers(@Headers('x-admin-id') adminId: string) {
    return this.review.adminFarmers(adminId);
  }

  @Get('farmers/:id')
  farmer(@Headers('x-admin-id') adminId: string, @Param('id') id: string) {
    return this.review.adminFarmerProfile(adminId, id);
  }

  @Get('receipts')
  receipts(@Headers('x-admin-id') adminId: string) {
    return this.review.adminReceipts(adminId);
  }

  @Get('receipts/:id')
  receiptPhotos(@Headers('x-admin-id') adminId: string, @Param('id') id: string) {
    return this.review.adminReceiptPhotos(adminId, id);
  }

  // Agent (their own records only)
  @Get('agent/farmers')
  agentFarmers(@Headers('x-agent-id') agentId: string) {
    return this.review.agentFarmers(agentId);
  }

  @Get('agent/receipts')
  agentReceipts(@Headers('x-agent-id') agentId: string) {
    return this.review.agentReceipts(agentId);
  }
}
