import React, { useState } from 'react';
import { 
  Clock, 
  DollarSign, 
  Lock, 
  Unlock, 
  PlusCircle, 
  MinusCircle, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  Printer,
  XCircle
} from 'lucide-react';
import { Shift, CashLog, Order } from '../types';

interface ShiftManagementProps {
  shift: Shift;
  orders: Order[];
  onUpdateShift: (shift: Shift) => void;
}

export const ShiftManagement: React.FC<ShiftManagementProps> = ({ shift, orders, onUpdateShift }) => {
  const [isCashLogModalOpen, setIsCashLogModalOpen] = useState(false);
  const [logType, setLogType] = useState<'cash_in' | 'cash_out' | 'payout'>('cash_in');
  const [logAmount, setLogAmount] = useState('');
  const [logReason, setLogReason] = useState('');

  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);
  const [actualCashInput, setActualCashInput] = useState('');

  // Calculate live shift totals from orders
  const shiftOrders = orders.filter(o => new Date(o.timestamp).getTime() >= new Date(shift.openedAt).getTime() && o.status === 'completed');
  const cashSales = shiftOrders.filter(o => o.paymentMethod === 'cash').reduce((sum, o) => sum + o.total, 0);
  const cardSales = shiftOrders.filter(o => o.paymentMethod === 'card').reduce((sum, o) => sum + o.total, 0);
  const mobileSales = shiftOrders.filter(o => o.paymentMethod === 'mobile' || o.paymentMethod === 'store_credit').reduce((sum, o) => sum + o.total, 0);
  const totalSales = cashSales + cardSales + mobileSales;

  const cashInTotal = shift.logs.filter(l => l.type === 'cash_in' || l.type === 'float_in').reduce((sum, l) => sum + l.amount, 0);
  const cashOutTotal = shift.logs.filter(l => l.type === 'cash_out' || l.type === 'payout').reduce((sum, l) => sum + l.amount, 0);
  
  const expectedCash = shift.openingFloat + cashSales + cashInTotal - cashOutTotal;

  const handleAddCashLog = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(logAmount);
    if (!amount || amount <= 0 || !logReason.trim()) return;

    const newLog: CashLog = {
      id: 'log-' + Date.now(),
      timestamp: new Date().toISOString(),
      type: logType,
      amount,
      reason: logReason.trim(),
      cashier: shift.cashierName,
    };

    const updatedShift: Shift = {
      ...shift,
      expectedCash: logType === 'cash_in' ? shift.expectedCash + amount : shift.expectedCash - amount,
      logs: [newLog, ...shift.logs],
    };

    onUpdateShift(updatedShift);
    setLogAmount('');
    setLogReason('');
    setIsCashLogModalOpen(false);
  };

  const handleCloseShift = (e: React.FormEvent) => {
    e.preventDefault();
    const actual = parseFloat(actualCashInput);
    if (isNaN(actual)) return;

    const closedShift: Shift = {
      ...shift,
      closedAt: new Date().toISOString(),
      expectedCash,
      actualCash: actual,
      cashSales,
      cardSales,
      mobileSales,
      totalSales,
      status: 'closed',
    };

    onUpdateShift(closedShift);
    setIsCloseShiftModalOpen(false);
  };

  const handleOpenNewShift = () => {
    const newShift: Shift = {
      id: 'shift-' + Date.now(),
      openedAt: new Date().toISOString(),
      openingFloat: 200.00,
      expectedCash: 200.00,
      cashSales: 0,
      cardSales: 0,
      mobileSales: 0,
      totalSales: 0,
      status: 'open',
      cashierName: shift.cashierName,
      logs: [
        {
          id: 'log-' + Date.now(),
          timestamp: new Date().toISOString(),
          type: 'float_in',
          amount: 200.00,
          reason: 'Opening cash drawer float',
          cashier: shift.cashierName,
        }
      ]
    };
    onUpdateShift(newShift);
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 gap-6">
      
      {/* Top Status Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
            shift.status === 'open' 
              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
          }`}>
            {shift.status === 'open' ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {shift.status === 'open' ? 'Active Register Shift (X-Report)' : 'Closed Shift (Z-Report)'}
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                shift.status === 'open' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
              }`}>
                {shift.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Opened by {shift.cashierName} on {new Date(shift.openedAt).toLocaleString()}
              {shift.closedAt && ` · Closed on ${new Date(shift.closedAt).toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {shift.status === 'open' ? (
            <>
              <button
                onClick={() => setIsCashLogModalOpen(true)}
                className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors"
              >
                Cash In / Out / Payout
              </button>
              <button
                onClick={() => {
                  setActualCashInput(expectedCash.toFixed(2));
                  setIsCloseShiftModalOpen(true);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors flex items-center gap-2"
              >
                <Lock className="w-4 h-4" />
                Close Shift (Z-Report)
              </button>
            </>
          ) : (
            <button
              onClick={handleOpenNewShift}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors flex items-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              Open New Shift
            </button>
          )}
        </div>
      </div>

      {/* Shift Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Opening Cash Float</div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">₱{shift.openingFloat.toFixed(2)}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Cash Sales</div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">₱{cashSales.toFixed(2)}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Card / Mobile Sales</div>
          <div className="text-2xl font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-1">₱{(cardSales + mobileSales).toFixed(2)}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
          <div className="text-xs text-slate-500 font-medium">Expected Cash Drawer</div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">₱{expectedCash.toFixed(2)}</div>
        </div>
      </div>

      {/* Cash Drawer Activity Logs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Cash Drawer Activity & Logs</h4>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {shift.logs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No cash log entries recorded for this shift.</p>
          ) : (
            shift.logs.map(log => (
              <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white uppercase">{log.type.replace('_', ' ')}</div>
                  <div className="text-slate-500">{log.reason} · {new Date(log.timestamp).toLocaleTimeString()}</div>
                </div>
                <div className={`font-mono font-bold ${
                  log.type === 'cash_out' || log.type === 'payout' ? 'text-rose-500' : 'text-emerald-600'
                }`}>
                  {log.type === 'cash_out' || log.type === 'payout' ? '-' : '+'}₱{log.amount.toFixed(2)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cash In / Out Modal */}
      {isCashLogModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Register Cash Movement</h3>
              <button onClick={() => setIsCashLogModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCashLog} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Action Type</label>
                <select
                  value={logType}
                  onChange={(e) => setLogType(e.target.value as any)}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
                >
                  <option value="cash_in">Cash In (Add Cash / Float)</option>
                  <option value="cash_out">Cash Out (Cash Drop / Removal)</option>
                  <option value="payout">Expense Payout</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Amount ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={logAmount}
                  onChange={(e) => setLogAmount(e.target.value)}
                  placeholder="50.00"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Reason / Notes *</label>
                <input
                  type="text"
                  required
                  value={logReason}
                  onChange={(e) => setLogReason(e.target.value)}
                  placeholder="e.g. Paid for store supplies delivery"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCashLogModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md"
                >
                  Record Cash Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Shift Modal */}
      {isCloseShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Z-Report: Close Register Shift</h3>
              <button onClick={() => setIsCloseShiftModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloseShift} className="p-6 space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-500">
                  <span>Opening Float:</span>
                  <span>₱{shift.openingFloat.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Cash Sales:</span>
                  <span>₱{cashSales.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-800">
                  <span>Expected Cash in Drawer:</span>
                  <span className="text-indigo-600 dark:text-indigo-400">₱{expectedCash.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Actual Counted Cash in Drawer (₱) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-lg font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              {(parseFloat(actualCashInput) !== expectedCash && !isNaN(parseFloat(actualCashInput))) && (
                <div className={`p-3 rounded-xl text-xs font-semibold ${
                  parseFloat(actualCashInput) > expectedCash 
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  Discrepancy: ₱{Math.abs(parseFloat(actualCashInput) - expectedCash).toFixed(2)} {parseFloat(actualCashInput) > expectedCash ? 'Over' : 'Short'}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCloseShiftModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-md"
                >
                  Confirm & Close Shift
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
