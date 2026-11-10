import { Controller, Get, Headers, Param } from '@nestjs/common';
import { ReviewService } from './review.service';

@Controller('review')
export class ReviewController {
  constructor(private readonly review: ReviewService) {}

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
