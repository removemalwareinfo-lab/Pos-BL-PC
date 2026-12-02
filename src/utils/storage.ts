import { Product, Order, Customer, Shift, HeldOrder, BackupRecord } from '../types';
import { INITIAL_PRODUCTS, INITIAL_CUSTOMERS, INITIAL_ORDERS, INITIAL_SHIFT } from '../data/initialData';

const STORAGE_KEYS = {
  PRODUCTS: 'nexuspos_products_v1',
  ORDERS: 'nexuspos_orders_v1',
  CUSTOMERS: 'nexuspos_customers_v1',
  SHIFT: 'nexuspos_shift_v1',
  HELD_ORDERS: 'nexuspos_held_orders_v1',
  BACKUPS: 'nexuspos_backups_v1',
  SETTINGS: 'nexuspos_settings_v1',
};

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  taxRate: number; // e.g. 0.08 for 8%
  currencySymbol: string;
  receiptFooter: string;
  autoBackupEnabled: boolean;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'NexusPOS Flagship Store #101',
  storeAddress: '742 Evergreen Terrace, Suite 400',
  storePhone: '+63 (2) 8555-NEXUS',
  storeEmail: 'support@nexuspos.retail',
  taxRate: 0.12, // VAT 12% in Philippines
  currencySymbol: '₱',
  receiptFooter: 'Thank you for shopping with us! Mabuhay! Returns accepted within 30 days with original receipt.',
  autoBackupEnabled: true,
};

export function getStoredProducts(): Product[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!data) {
      saveProducts(INITIAL_PRODUCTS);
      return INITIAL_PRODUCTS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load products', e);
    return INITIAL_PRODUCTS;
  }
}

export function saveProducts(products: Product[]): void {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

export function getStoredOrders(): Order[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!data) {
      saveOrders(INITIAL_ORDERS);
      return INITIAL_ORDERS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load orders', e);
    return INITIAL_ORDERS;
  }
}

export function saveOrders(orders: Order[]): void {
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  triggerAutoBackup();
}

export function getStoredCustomers(): Customer[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    if (!data) {
      saveCustomers(INITIAL_CUSTOMERS);
      return INITIAL_CUSTOMERS;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load customers', e);
    return INITIAL_CUSTOMERS;
  }
}

export function saveCustomers(customers: Customer[]): void {
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
}

export function getStoredShift(): Shift {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SHIFT);
    if (!data) {
      saveShift(INITIAL_SHIFT);
      return INITIAL_SHIFT;
    }
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load shift', e);
    return INITIAL_SHIFT;
  }
}

export function saveShift(shift: Shift): void {
  localStorage.setItem(STORAGE_KEYS.SHIFT, JSON.stringify(shift));
}

export function getStoredHeldOrders(): HeldOrder[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.HELD_ORDERS);
    if (!data) return [];
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

export function saveHeldOrders(held: HeldOrder[]): void {
  localStorage.setItem(STORAGE_KEYS.HELD_ORDERS, JSON.stringify(held));
}

export function getStoredSettings(): StoreSettings {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!data) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: StoreSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function getStoredBackups(): BackupRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.BACKUPS);
    if (!data) return [];
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

export function triggerAutoBackup(type: 'auto' | 'manual' = 'auto'): BackupRecord {
  const products = getStoredProducts();
  const orders = getStoredOrders();
  const customers = getStoredCustomers();
  const shift = getStoredShift();
  const heldOrders = getStoredHeldOrders();

  const backupData = {
    products,
    orders,
    customers,
    shifts: [shift],
    heldOrders,
  };

  const jsonString = JSON.stringify(backupData);
  const sizeBytes = new Blob([jsonString]).size;

  const record: BackupRecord = {
    id: 'backup-' + Date.now(),
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    type,
    sizeBytes,
    summary: {
      productsCount: products.length,
      ordersCount: orders.length,
      customersCount: customers.length,
    },
    data: backupData,
  };

  try {
    const backups = getStoredBackups();
    // Keep max 20 automated backups
    const updated = [record, ...backups].slice(0, 20);
    localStorage.setItem(STORAGE_KEYS.BACKUPS, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save backup record', e);
  }

  return record;
}

export function restoreBackup(record: BackupRecord): boolean {
  try {
    if (!record.data || !record.data.products) return false;
    saveProducts(record.data.products);
    saveOrders(record.data.orders);
    saveCustomers(record.data.customers);
    if (record.data.shifts && record.data.shifts.length > 0) {
      saveShift(record.data.shifts[0]);
    }
    if (record.data.heldOrders) {
      saveHeldOrders(record.data.heldOrders);
    }
    return true;
  } catch (e) {
    console.error('Failed to restore backup', e);
    return false;
  }
}

export function resetToDefaultData(): void {
  localStorage.clear();
  saveProducts(INITIAL_PRODUCTS);
  saveOrders(INITIAL_ORDERS);
  saveCustomers(INITIAL_CUSTOMERS);
  saveShift(INITIAL_SHIFT);
  saveHeldOrders([]);
  saveSettings(DEFAULT_SETTINGS);
  triggerAutoBackup('manual');
}
