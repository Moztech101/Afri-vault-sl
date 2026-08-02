import { IsString, IsNotEmpty, Matches, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: '+23276123456' })
  @IsString()
  @Matches(/^\+232[0-9]{8}$/)
  phone_number: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @Length(4, 6)
  pin: string;

  device_id?: string;
}
