export type ProductCategory = 'Electronics' | 'Apparel' | 'Groceries' | 'Accessories' | 'Home & Living';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  barcode: string;
  image?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  discount: number; // percentage or fixed amount
}

export type PaymentMethod = 'cash' | 'card' | 'mobile' | 'store_credit';

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  discount: number;
}

export interface Order {
  id: string;
  receiptNumber: string;
  timestamp: string; // ISO string
  items: OrderItem[];
  subtotal: number;
  tax: number;
  discountTotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeDue: number;
  customerId?: string;
  customerName?: string;
  cashierName: string;
  status: 'completed' | 'refunded' | 'voided';
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  loyaltyPoints: number;
  storeCredit: number;
  totalSpent: number;
  createdAt: string;
}

export interface CashLog {
  id: string;
  timestamp: string;
  type: 'float_in' | 'cash_sale' | 'cash_in' | 'cash_out' | 'payout';
  amount: number;
  reason: string;
  cashier: string;
}

export interface Shift {
  id: string;
  openedAt: string;
  closedAt?: string;
  openingFloat: number;
  expectedCash: number;
  actualCash?: number;
  cashSales: number;
  cardSales: number;
  mobileSales: number;
  totalSales: number;
  status: 'open' | 'closed';
  cashierName: string;
  logs: CashLog[];
}

export interface BackupRecord {
  id: string;
  timestamp: string;
  version: string;
  type: 'auto' | 'manual';
  sizeBytes: number;
  summary: {
    productsCount: number;
    ordersCount: number;
    customersCount: number;
  };
  data: {
    products: Product[];
    orders: Order[];
    customers: Customer[];
    shifts: Shift[];
    heldOrders: HeldOrder[];
  };
}

export interface HeldOrder {
  id: string;
  name: string;
  timestamp: string;
  items: CartItem[];
  customerId?: string;
  customerName?: string;
}
