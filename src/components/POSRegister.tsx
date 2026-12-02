import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Barcode, 
  Plus, 
  Minus, 
  Trash2, 
  User, 
  Pause, 
  Play, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  Tag, 
  Percent, 
  Check, 
  X,
  AlertCircle,
  ShoppingBag,
  Package
} from 'lucide-react';
import { Product, CartItem, Customer, Order, ProductCategory, PaymentMethod, HeldOrder, Shift } from '../types';
import { StoreSettings } from '../utils/storage';

interface POSRegisterProps {
  products: Product[];
  customers: Customer[];
  shift: Shift;
  heldOrders: HeldOrder[];
  settings: StoreSettings;
  onCompleteOrder: (order: Order, updatedProducts: Product[]) => void;
  onSaveHeldOrder: (held: HeldOrder[]) => void;
}

export const POSRegister: React.FC<POSRegisterProps> = ({
  products,
  customers,
  shift,
  heldOrders,
  settings,
  onCompleteOrder,
  onSaveHeldOrder,
}) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isHoldModalOpen, setIsHoldModalOpen] = useState(false);
  const [holdNote, setHoldNote] = useState('');
  
  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [amountPaidInput, setAmountPaidInput] = useState('');
  const [orderDiscount, setOrderDiscount] = useState(0); // fixed discount

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const categories: (ProductCategory | 'All')[] = ['All', 'Electronics', 'Apparel', 'Groceries', 'Accessories', 'Home & Living'];

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         p.barcode.includes(searchQuery);
    return matchesCategory && matchesQuery;
  });

  const handleAddToCart = (product: Product) => {
    if (product.stock <= 0) {
      alert('Product is out of stock!');
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          alert('Cannot add more than available stock.');
          return prev;
        }
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, discount: 0 }];
    });
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.product.stock) {
            alert('Stock limit reached.');
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean) as CartItem[];
    });
  };

  const handleRemoveItem = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity - item.discount), 0);
  const tax = subtotal * settings.taxRate;
  const total = Math.max(0, subtotal + tax - orderDiscount);

  // Barcode quick scan simulation
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = products.find(p => p.barcode === searchQuery.trim() || p.sku.toLowerCase() === searchQuery.trim().toLowerCase());
    if (found) {
      handleAddToCart(found);
      setSearchQuery('');
    } else if (filteredProducts.length === 1) {
      handleAddToCart(filteredProducts[0]);
      setSearchQuery('');
    }
  };

  const handleHoldOrder = () => {
    if (cart.length === 0) return;
    const newHeld: HeldOrder = {
      id: 'held-' + Date.now(),
      name: holdNote.trim() || `Order #${heldOrders.length + 1} (${new Date().toLocaleTimeString()})`,
      timestamp: new Date().toISOString(),
      items: cart,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
    };
    onSaveHeldOrder([...heldOrders, newHeld]);
    setCart([]);
    setSelectedCustomer(null);
    setHoldNote('');
    setIsHoldModalOpen(false);
  };

  const handleResumeOrder = (held: HeldOrder) => {
    setCart(held.items);
    if (held.customerId) {
      const cust = customers.find(c => c.id === held.customerId);
      if (cust) setSelectedCustomer(cust);
    }
    onSaveHeldOrder(heldOrders.filter(h => h.id !== held.id));
  };

  const handleCheckoutSubmit = () => {
    if (cart.length === 0) return;
    const paid = parseFloat(amountPaidInput) || total;
    if (paymentMethod === 'cash' && paid < total) {
      alert('Amount paid cannot be less than total.');
      return;
    }

    const changeDue = paymentMethod === 'cash' ? Math.max(0, paid - total) : 0;
    const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderItems = cart.map(item => ({
      productId: item.product.id,
      sku: item.product.sku,
      name: item.product.name,
      price: item.product.price,
      cost: item.product.cost,
      quantity: item.quantity,
      discount: item.discount,
    }));

    const newOrder: Order = {
      id: 'ord-' + Date.now(),
      receiptNumber,
      timestamp: new Date().toISOString(),
      items: orderItems,
      subtotal,
      tax,
      discountTotal: orderDiscount,
      total,
      paymentMethod,
      amountPaid: paid,
      changeDue,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      cashierName: shift.cashierName,
      status: 'completed',
    };

    // Update product stock counts
    const updatedProducts = products.map(p => {
      const cartItem = cart.find(ci => ci.product.id === p.id);
      if (cartItem) {
        return { ...p, stock: Math.max(0, p.stock - cartItem.quantity) };
      }
      return p;
    });

    onCompleteOrder(newOrder, updatedProducts);

    // Reset register
    setCart([]);
    setSelectedCustomer(null);
    setAmountPaidInput('');
    setOrderDiscount(0);
    setIsPaymentModalOpen(false);
  };

  return (
    <div className="flex-1 grid grid-cols-12 gap-6 p-6 overflow-hidden bg-slate-100 dark:bg-slate-950">
      
      {/* Left 7 Columns: Product Catalog & Search */}
      <div className="col-span-12 lg:col-span-7 flex flex-col gap-4 overflow-hidden">
        
        {/* Search & Barcode Bar */}
        <form onSubmit={handleBarcodeSubmit} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search products by name, SKU, or scan barcode (Ctrl + F)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 rounded-xl text-indigo-600 dark:text-indigo-400 text-xs font-semibold shrink-0">
            <Barcode className="w-4 h-4" />
            <span className="hidden sm:inline">Scanner Ready</span>
          </div>
        </form>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 md:grid-cols-3 gap-3.5 content-start">
          {filteredProducts.map(product => {
            const isOutOfStock = product.stock <= 0;
            const isLowStock = product.stock <= product.minStock && !isOutOfStock;

            return (
              <button
                key={product.id}
                onClick={() => handleAddToCart(product)}
                disabled={isOutOfStock}
                className={`group flex flex-col justify-between p-3 rounded-xl border text-left transition-all overflow-hidden ${
                  isOutOfStock
                    ? 'bg-slate-100 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60 cursor-not-allowed'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="w-full h-28 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden mb-2 relative flex items-center justify-center">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Package className="w-8 h-8 text-slate-400" />
                    )}
                    <span className={`absolute top-2 right-2 text-[10px] font-medium px-1.5 py-0.5 rounded backdrop-blur-md shadow-sm ${
                      isOutOfStock 
                        ? 'bg-rose-500 text-white' 
                        : isLowStock 
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-900/80 text-white'
                    }`}>
                      {isOutOfStock ? 'Out of Stock' : `${product.stock} left`}
                    </span>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400 uppercase">{product.category}</span>
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {product.name}
                  </h4>
                </div>

                <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 w-full">
                  <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                    ₱{product.price.toFixed(2)}
                  </span>
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </div>

      {/* Right 5 Columns: Cart & Checkout Panel */}
      <div className="col-span-12 lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        
        {/* Cart Header / Customer Selector */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-500" />
            {selectedCustomer ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">{selectedCustomer.name}</span>
                <button 
                  onClick={() => setSelectedCustomer(null)}
                  className="text-slate-400 hover:text-rose-500 text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsCustomerModalOpen(true)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                + Assign Customer
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {heldOrders.length > 0 && (
              <button
                onClick={() => setIsHoldModalOpen(true)}
                className="px-2.5 py-1 text-xs font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 rounded-lg flex items-center gap-1"
              >
                <Play className="w-3 h-3" />
                Held ({heldOrders.length})
              </button>
            )}
            <button
              onClick={() => {
                if (cart.length === 0) return;
                setIsHoldModalOpen(true);
              }}
              disabled={cart.length === 0}
              className="px-2.5 py-1 text-xs font-medium bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg flex items-center gap-1 disabled:opacity-50"
            >
              <Pause className="w-3 h-3" />
              Hold
            </button>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 divide-y divide-slate-100 dark:divide-slate-800/60">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 p-8 space-y-2">
              <ShoppingBag className="w-10 h-10 stroke-1 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-medium">Cart is empty</p>
              <p className="text-xs text-slate-400">Select items from catalog or scan barcode to start sale</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product.id} className="pt-3 first:pt-0 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.product.name}</h5>
                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono mt-0.5">
                    <span>₱{item.product.price.toFixed(2)} ea</span>
                    <span>·</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">₱{(item.product.price * item.quantity - item.discount).toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => handleUpdateQuantity(item.product.id, -1)}
                      className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold font-mono text-slate-900 dark:text-white">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item.product.id, 1)}
                      className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => handleRemoveItem(item.product.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Summary Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-2.5">
          <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono">₱{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>VAT (12%)</span>
              <span className="font-mono">₱{tax.toFixed(2)}</span>
            </div>
            {orderDiscount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount</span>
                <span className="font-mono">-₱{orderDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Total Due</span>
              <span className="font-mono text-indigo-600 dark:text-indigo-400">₱{total.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={() => {
              if (cart.length === 0) return;
              setAmountPaidInput(total.toFixed(2));
              setIsPaymentModalOpen(true);
            }}
            disabled={cart.length === 0}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-sm"
          >
            <span>Proceed to Payment</span>
            <span className="font-mono bg-indigo-500 px-2 py-0.5 rounded text-xs">₱{total.toFixed(2)}</span>
          </button>
        </div>

      </div>

      {/* Customer Selection Modal */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Select Customer</h3>
              <button onClick={() => setIsCustomerModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh] space-y-2">
              {customers.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCustomer(c);
                    setIsCustomerModalOpen(false);
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-800 text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.email} · {c.phone}</div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{c.loyaltyPoints} pts</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Payment Checkout Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Payment Checkout</h3>
              <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex justify-between items-center p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800">
                <div>
                  <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Total Amount Due</div>
                  <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">₱{total.toFixed(2)}</div>
                </div>
                {selectedCustomer && (
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Customer</div>
                    <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{selectedCustomer.name}</div>
                  </div>
                )}
              </div>

              {/* Payment Methods */}
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'cash', label: 'Cash', icon: Banknote },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                  { id: 'store_credit', label: 'Credit', icon: Tag },
                ].map(m => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                        paymentMethod === m.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-5 h-5 mb-1.5" />
                      <span className="text-xs font-medium">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'cash' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Amount Tendered (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={amountPaidInput}
                      onChange={(e) => setAmountPaidInput(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-lg font-mono font-bold text-slate-900 dark:text-white"
                    />
                  </div>
                  {/* Quick Cash Buttons */}
                  <div className="grid grid-cols-5 gap-2">
                    {[total, 100, 500, 1000, 5000].map((val, idx) => {
                      const amount = idx === 0 ? total : Math.max(total, val);
                      return (
                        <button
                          key={idx}
                          onClick={() => setAmountPaidInput(amount.toFixed(2))}
                          className="py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-mono font-bold"
                        >
                          ₱{amount.toFixed(0)}
                        </button>
                      );
                    })}
                  </div>
                  {/* Change due */}
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-100 dark:bg-slate-950 font-mono text-sm">
                    <span className="text-slate-500">Change Due:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      ₱{Math.max(0, (parseFloat(amountPaidInput) || 0) - total).toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckoutSubmit}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Complete Sale & Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Held Orders Modal */}
      {isHoldModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Held Orders Management</h3>
              <button onClick={() => setIsHoldModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {cart.length > 0 && (
                <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 space-y-2">
                  <label className="block text-xs font-semibold text-indigo-900 dark:text-indigo-300">Hold Current Cart</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Note (e.g. Table 4, John Doe)..."
                      value={holdNote}
                      onChange={(e) => setHoldNote(e.target.value)}
                      className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs"
                    />
                    <button
                      onClick={handleHoldOrder}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-sm"
                    >
                      Save Hold
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                <h4 className="text-xs font-semibold text-slate-500">Active Held Orders ({heldOrders.length})</h4>
                {heldOrders.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No held orders found.</p>
                ) : (
                  heldOrders.map(held => (
                    <div key={held.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <div>
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">{held.name}</div>
                        <div className="text-[10px] text-slate-400">{held.items.length} items · {new Date(held.timestamp).toLocaleTimeString()}</div>
                      </div>
                      <button
                        onClick={() => {
                          handleResumeOrder(held);
                          setIsHoldModalOpen(false);
                        }}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm"
                      >
                        Resume
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
