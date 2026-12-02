import React, { useState, useEffect } from 'react';
import { 
  getStoredProducts, 
  saveProducts, 
  getStoredOrders, 
  saveOrders, 
  getStoredCustomers, 
  saveCustomers, 
  getStoredShift, 
  saveShift, 
  getStoredHeldOrders, 
  saveHeldOrders, 
  getStoredSettings, 
  getStoredBackups 
} from './utils/storage';
import { Product, Order, Customer, Shift, HeldOrder, BackupRecord } from './types';
import { Navbar } from './components/Navbar';
import { POSRegister } from './components/POSRegister';
import { InventoryManager } from './components/InventoryManager';
import { SalesHistory } from './components/SalesHistory';
import { CustomerManager } from './components/CustomerManager';
import { ShiftManagement } from './components/ShiftManagement';
import { BackupManager } from './components/BackupManager';
import { ReceiptModal } from './components/ReceiptModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<'pos' | 'inventory' | 'sales' | 'customers' | 'shift' | 'backup'>('pos');
  
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [shift, setShift] = useState<Shift>(getStoredShift());
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  
  const [viewingReceiptOrder, setViewingReceiptOrder] = useState<Order | null>(null);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const settings = getStoredSettings();

  // Load initial data on mount
  const refreshData = () => {
    setProducts(getStoredProducts());
    setOrders(getStoredOrders());
    setCustomers(getStoredCustomers());
    setShift(getStoredShift());
    setHeldOrders(getStoredHeldOrders());
    setBackups(getStoredBackups());
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Keyboard shortcuts listener for F1-F7 navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setActiveTab('pos');
      } else if (e.key === 'F2') {
        e.preventDefault();
        setActiveTab('inventory');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setActiveTab('sales');
      } else if (e.key === 'F4') {
        e.preventDefault();
        setActiveTab('customers');
      } else if (e.key === 'F5') {
        e.preventDefault();
        setActiveTab('shift');
      } else if (e.key === 'F6') {
        e.preventDefault();
        setActiveTab('backup');
      } else if (e.key === 'F7') {
        e.preventDefault();
        setIsShortcutsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handlers
  const handleCompleteOrder = (newOrder: Order, updatedProducts: Product[]) => {
    const newOrders = [newOrder, ...orders];
    saveOrders(newOrders);
    saveProducts(updatedProducts);
    
    // Update shift cash/card sales
    const updatedShift = {
      ...shift,
      cashSales: newOrder.paymentMethod === 'cash' ? shift.cashSales + newOrder.total : shift.cashSales,
      cardSales: newOrder.paymentMethod === 'card' ? shift.cardSales + newOrder.total : shift.cardSales,
      mobileSales: newOrder.paymentMethod === 'mobile' || newOrder.paymentMethod === 'store_credit' ? shift.mobileSales + newOrder.total : shift.mobileSales,
      expectedCash: newOrder.paymentMethod === 'cash' ? shift.expectedCash + newOrder.total : shift.expectedCash,
    };
    saveShift(updatedShift);

    refreshData();
    setViewingReceiptOrder(newOrder);
  };

  const handleSaveProducts = (newProducts: Product[]) => {
    saveProducts(newProducts);
    refreshData();
  };

  const handleUpdateOrders = (newOrders: Order[]) => {
    saveOrders(newOrders);
    refreshData();
  };

  const handleSaveCustomers = (newCustomers: Customer[]) => {
    saveCustomers(newCustomers);
    refreshData();
  };

  const handleUpdateShift = (newShift: Shift) => {
    saveShift(newShift);
    refreshData();
  };

  const handleSaveHeldOrders = (newHeld: HeldOrder[]) => {
    saveHeldOrders(newHeld);
    refreshData();
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 font-sans antialiased text-slate-100 select-none">
      
      {/* Navbar matching Top Bar Contract */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        shift={shift} 
        onOpenShortcuts={() => setIsShortcutsOpen(true)} 
      />

      {/* Main Tab Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeTab === 'pos' && (
          <POSRegister
            products={products}
            customers={customers}
            shift={shift}
            heldOrders={heldOrders}
            settings={settings}
            onCompleteOrder={handleCompleteOrder}
            onSaveHeldOrder={handleSaveHeldOrders}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryManager
            products={products}
            onSaveProducts={handleSaveProducts}
          />
        )}

        {activeTab === 'sales' && (
          <SalesHistory
            orders={orders}
            settings={settings}
            onUpdateOrders={handleUpdateOrders}
            onViewReceipt={(ord) => setViewingReceiptOrder(ord)}
          />
        )}

        {activeTab === 'customers' && (
          <CustomerManager
            customers={customers}
            orders={orders}
            onSaveCustomers={handleSaveCustomers}
          />
        )}

        {activeTab === 'shift' && (
          <ShiftManagement
            shift={shift}
            orders={orders}
            onUpdateShift={handleUpdateShift}
          />
        )}

        {activeTab === 'backup' && (
          <BackupManager
            backups={backups}
            onRefresh={refreshData}
          />
        )}
      </main>

      {/* Receipt Modal */}
      {viewingReceiptOrder && (
        <ReceiptModal
          order={viewingReceiptOrder}
          settings={settings}
          onClose={() => setViewingReceiptOrder(null)}
        />
      )}

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

    </div>
  );
}
