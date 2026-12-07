import { Controller, Get, Post, Body, Param, Query, Headers, Res } from '@nestjs/common';
import type { Response } from 'express';
import { MarketplaceService } from './marketplace.service';

@Controller('marketplace')
export class MarketplaceController {
  constructor(private readonly svc: MarketplaceService) {}

  // Public
  @Get('listings')
  listings(@Query() q: any) {
    return this.svc.listings(q);
  }

  @Get('listings/:id')
  listing(@Param('id') id: string) {
    return this.svc.listing(id);
  }

  // How buyers can pay, and how to reach AgriVault
  @Get('config')
  config() {
    return this.svc.config();
  }

  @Get('photo/:id')
  async photo(@Param('id') id: string, @Res() res: Response) {
    const src = await this.svc.photoSource(id);
    if (!src) return res.status(404).send('No photo');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const m = /^data:([^;]+);base64,([\s\S]+)$/.exec(src);
    if (m) {
      res.setHeader('Content-Type', m[1]);
      return res.send(Buffer.from(m[2], 'base64'));
    }
    if (/^https?:\/\//i.test(src)) return res.redirect(src);
    return res.status(404).send('No photo');
  }

  // Anyone, no account: becomes a Buyer Lead
  @Post('guest-orders')
  guest(@Body() body: any) {
    return this.svc.guestOrder(body);
  }

  // Buyer (signed-in): place an order for the cart
  @Post('orders')
  order(@Headers('authorization') auth: string, @Body() body: any) {
    return this.svc.createOrder(auth, body);
  }

  // Buyer (signed-in): tell us the payment reference
  @Post('orders/reference')
  reference(@Headers('authorization') auth: string, @Body() body: any) {
    return this.svc.submitReference(auth, body);
  }

  // Admin
  @Get('admin/items')
  adminItems(@Headers('x-admin-id') adminId: string) {
    return this.svc.adminItems(adminId);
  }

  @Post('admin/items/:id')
  adminUpdate(@Headers('x-admin-id') adminId: string, @Param('id') id: string, @Body() body: any) {
    return this.svc.adminUpdateItem(adminId, id, body);
  }

  @Get('admin/orders')
  adminOrders(@Headers('x-admin-id') adminId: string) {
    return this.svc.adminOrders(adminId);
  }

  @Post('admin/orders/:id/confirm')
  confirm(@Headers('x-admin-id') adminId: string, @Param('id') id: string) {
    return this.svc.adminConfirmOrder(adminId, id);
  }

  @Post('admin/orders/:id/cancel')
  cancel(@Headers('x-admin-id') adminId: string, @Param('id') id: string) {
    return this.svc.adminCancelOrder(adminId, id);
  }

  @Get('admin/payment-methods')
  paymentMethods(@Headers('x-admin-id') adminId: string) {
    return this.svc.adminPaymentMethods(adminId);
  }

  @Post('admin/payment-methods/:code')
  updatePaymentMethod(@Headers('x-admin-id') adminId: string, @Param('code') code: string, @Body() body: any) {
    return this.svc.adminUpdatePaymentMethod(adminId, code, body);
  }

  @Get('admin/contact')
  contact(@Headers('x-admin-id') adminId: string) {
    return this.svc.adminContact(adminId);
  }

  @Post('admin/contact')
  saveContact(@Headers('x-admin-id') adminId: string, @Body() body: any) {
    return this.svc.adminSaveContact(adminId, body);
  }
}
