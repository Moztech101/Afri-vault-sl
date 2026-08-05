import { ApiProperty } from '@nestjs/swagger';

export class CreateFarmerDto {
  @ApiProperty({ example: 'Moses', description: 'First name' })
  first_name: string;

  @ApiProperty({ example: 'Turay', description: 'Last name' })
  last_name: string;

  @ApiProperty({ example: 'SL123456789', description: 'National ID number' })
  national_id: string;

  @ApiProperty({ example: '+23277123456', description: 'Phone number' })
  phone_number: string;

  @ApiProperty({ example: 'Western Area', description: 'District' })
  district: string;

  @ApiProperty({ example: 'Freetown', description: 'Chiefdom' })
  chiefdom: string;

  @ApiProperty({ example: 'Lumley', description: 'Village' })
  village: string;

  @ApiProperty({ example: '8.4844,-13.2344', description: 'GPS coordinates', required: false })
  gps_coordinates?: string;
}
