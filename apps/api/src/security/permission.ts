// Everything a staff member can be allowed to do. The owner can pick any mix for each person.
export const PERMISSIONS = [
  { key: 'dashboard', label: 'Dashboard', group: 'General', desc: 'See the admin dashboard summary' },
  { key: 'farmers', label: 'Farmers', group: 'Warehouse', desc: 'View and register farmers' },
  { key: 'receipts', label: 'Receipts', group: 'Warehouse', desc: 'Create and view intake receipts' },
  { key: 'warehouses', label: 'Warehouses', group: 'Warehouse', desc: 'Manage warehouse locations' },
  { key: 'storage_fees', label: 'Storage fees', group: 'Warehouse', desc: 'See and recalculate storage fees' },
  { key: 'payments', label: 'Payments', group: 'Money', desc: 'Record and view farmer payments' },
  { key: 'financing', label: 'Input financing', group: 'Money', desc: 'Manage input financing and repayments' },
  { key: 'revenue', label: 'Revenue', group: 'Money', desc: 'See company revenue and profit' },
  { key: 'reports', label: 'Reports', group: 'Money', desc: 'See business reports' },
  { key: 'trading', label: 'Trading', group: 'Selling', desc: 'Buy receipts into stock and sell stock' },
  { key: 'marketplace', label: 'Marketplace', group: 'Selling', desc: 'List stock, confirm orders, payment methods' },
  { key: 'buyers', label: 'Buyers', group: 'Selling', desc: 'Buyer accounts and purchases' },
  { key: 'leads', label: 'Buyer leads', group: 'Selling', desc: 'Follow up inquiries and leads' },
  { key: 'prices', label: 'Price board', group: 'Prices', desc: 'Enter and edit market prices (farmgate and wholesale)' },
  { key: 'analytics', label: 'Price analytics', group: 'Prices', desc: 'See price trends and margins' },
  { key: 'agents', label: 'Field agents', group: 'People', desc: 'Create agents and reset their PINs' },
  { key: 'sms', label: 'SMS', group: 'People', desc: 'See and send SMS messages' },
];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

// Quick starting points the owner can tick with one tap and then adjust
export const PRESETS = [
  { name: 'Price clerk', permissions: ['dashboard', 'prices', 'analytics'] },
  { name: 'Warehouse clerk', permissions: ['dashboard', 'farmers', 'receipts', 'warehouses', 'storage_fees'] },
  { name: 'Accountant', permissions: ['dashboard', 'payments', 'storage_fees', 'financing', 'reports', 'revenue'] },
  { name: 'Sales officer', permissions: ['dashboard', 'trading', 'marketplace', 'buyers', 'leads'] },
  { name: 'Customer care', permissions: ['dashboard', 'farmers', 'leads', 'sms'] },
];
