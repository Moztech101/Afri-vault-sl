import { Controller, Get } from '@nestjs/common';
import { FxService } from './fx.service';

// Public: the price list and the exchange rates used to show it in other currencies.
@Controller('fx')
export class FxController {
  constructor(private readonly fx: FxService) {}

  @Get('rates')
  rates() {
    return this.fx.rates();
  }

  @Get('board')
  board() {
    return this.fx.board();
  }
}
