import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccessGuard } from './access.guard';
import { AuditService } from './audit.service';

// Global: every route in the API passes through AccessGuard before it runs
@Global()
@Module({
  providers: [AuditService, { provide: APP_GUARD, useClass: AccessGuard }],
  exports: [AuditService],
})
export class SecurityModule {}
