import React from 'react';
import { Printer, Download, X, CheckCircle2, Store } from 'lucide-react';
import { Order } from '../types';
import { StoreSettings } from '../utils/storage';

interface ReceiptModalProps {
  order: Order | null;
  settings: StoreSettings;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, settings, onClose }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const text = `
${settings.storeName}
${settings.storeAddress}
Tel: ${settings.storePhone}
----------------------------------------
Receipt #: ${order.receiptNumber}
Date: ${new Date(order.timestamp).toLocaleString()}
Cashier: ${order.cashierName}
${order.customerName ? `Customer: ${order.customerName}` : ''}
----------------------------------------
ITEM                     QTY   PRICE   TOTAL
----------------------------------------
${order.items.map(i => `${i.name.padEnd(24, ' ')} ${String(i.quantity).padStart(3, ' ')}  ₱${i.price.toFixed(2).padStart(6, ' ')}  ₱${(i.price * i.quantity - i.discount).toFixed(2).padStart(6, ' ')}`).join('\n')}
----------------------------------------
Subtotal:                        ₱${order.subtotal.toFixed(2)}
VAT (12%):                       ₱${order.tax.toFixed(2)}
${order.discountTotal > 0 ? `Discount:                       -₱${order.discountTotal.toFixed(2)}` : ''}
TOTAL:                           ₱${order.total.toFixed(2)}
----------------------------------------
Payment Method: ${order.paymentMethod.toUpperCase()}
Amount Tendered:                 ₱${order.amountPaid.toFixed(2)}
Change Due:                      ₱${order.changeDue.toFixed(2)}
----------------------------------------
${settings.receiptFooter}
    `.trim();

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.receiptNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Transaction Complete</h3>
              <p className="text-xs text-slate-500 font-mono">{order.receiptNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 overflow-y-auto space-y-4 font-mono text-xs text-slate-800 dark:text-slate-200 bg-slate-50/50 dark:bg-slate-950/40 m-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 font-bold text-sm text-slate-900 dark:text-white">
              <Store className="w-4 h-4 text-indigo-500" />
              {settings.storeName}
            </div>
            <div className="text-slate-500 text-[11px]">{settings.storeAddress}</div>
            <div className="text-slate-500 text-[11px]">Tel: {settings.storePhone}</div>
          </div>

          <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Receipt:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{order.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{new Date(order.timestamp).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{order.cashierName}</span>
            </div>
            {order.customerName && (
              <div className="flex justify-between">
                <span>Customer:</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-medium">{order.customerName}</span>
              </div>
            )}
          </div>

          {/* Items Table */}
          <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3">
            <div className="grid grid-cols-12 text-[10px] font-bold text-slate-500 pb-1 border-b border-slate-200 dark:border-slate-800">
              <span className="col-span-6">ITEM</span>
              <span className="col-span-2 text-center">QTY</span>
              <span className="col-span-4 text-right">TOTAL</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-900 py-1 space-y-1.5">
              {order.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center text-[11px]">
                  <div className="col-span-6 truncate pr-1">
                    <div className="font-medium">{item.name}</div>
                    <div className="text-[10px] text-slate-400">₱{item.price.toFixed(2)} ea</div>
                  </div>
                  <div className="col-span-2 text-center text-slate-600 dark:text-slate-400">x{item.quantity}</div>
                  <div className="col-span-4 text-right font-semibold">₱{(item.price * item.quantity - item.discount).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Summary */}
          <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3 space-y-1 text-[11px]">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span>₱{order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>VAT (12%)</span>
              <span>₱{order.tax.toFixed(2)}</span>
            </div>
            {order.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount Applied</span>
                <span>-₱{order.discountTotal.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>TOTAL</span>
              <span className="text-indigo-600 dark:text-indigo-400">₱{order.total.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment info */}
          <div className="border-t border-dashed border-slate-300 dark:border-slate-700 pt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Payment Tender:</span>
              <span className="uppercase font-semibold text-slate-800 dark:text-slate-200">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span>Amount Tendered:</span>
              <span>₱{order.amountPaid.toFixed(2)}</span>
            </div>
            {order.changeDue > 0 && (
              <div className="flex justify-between font-bold text-emerald-600 dark:text-emerald-400">
                <span>Change Due:</span>
                <span>₱{order.changeDue.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Barcode & Footer */}
          <div className="pt-4 text-center space-y-2 border-t border-dashed border-slate-300 dark:border-slate-700">
            <div className="font-barcode text-2xl tracking-widest text-slate-800 dark:text-slate-200">
              ||| |||||| |||| | |||||| ||||
            </div>
            <div className="text-[10px] text-slate-400 italic">
              {settings.receiptFooter}
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <button
            onClick={handleDownloadText}
            className="flex items-center gap-2 px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
          >
            <Download className="w-4 h-4" />
            Save Text
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>

      </div>
    </div>
  );
};
