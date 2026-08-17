@Post('login')
async login(@Body() body: { phone: string; pin: string }) {
  const farmer = await this.farmersService.findByPhone(body.phone);
  if (!farmer) {
    return { success: false, message: 'Farmer not found' };
  }
  
  // If farmer has no PIN set, allow login with any PIN (MVP)
  // If farmer has PIN set, verify it
  if (farmer.pin && farmer.pin !== body.pin) {
    return { success: false, message: 'Invalid PIN' };
  }
  
  return {
    success: true,
    farmer: {
      id: farmer.id,
      fullName: farmer.full_name,
      phone: farmer.phone,
      location: farmer.location,
      farmSize: farmer.farm_size,
    },
  };
}
