export class RegisterFarmerDto {
  firstName: string;
  lastName: string;
  nationalId: string;
  phoneNumber: string;
  email?: string;
  district: string;
  chiefdom: string;
  village: string;
  pin: string;
  idCardBase64?: string;
}
