import React from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  RotateCcw, 
  ShieldCheck, 
  Clock, 
  HardDrive, 
  CheckCircle2,
  Trash2
} from 'lucide-react';
import { BackupRecord } from '../types';
import { triggerAutoBackup, restoreBackup, resetToDefaultData } from '../utils/storage';

interface BackupManagerProps {
  backups: BackupRecord[];
  onRefresh: () => void;
}

export const BackupManager: React.FC<BackupManagerProps> = ({ backups, onRefresh }) => {
  
  const handleManualBackup = () => {
    triggerAutoBackup('manual');
    onRefresh();
    alert('Manual backup snapshot created successfully!');
  };

  const handleDownloadBackupFile = (record: BackupRecord) => {
    const jsonStr = JSON.stringify(record, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexuspos_backup_${record.timestamp.split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreRecord = (record: BackupRecord) => {
    if (confirm(`Are you sure you want to restore the database snapshot from ${new Date(record.timestamp).toLocaleString()}? Current unsaved state will be overwritten.`)) {
      const success = restoreBackup(record);
      if (success) {
        alert('Database restored successfully from backup!');
        onRefresh();
      } else {
        alert('Failed to restore backup.');
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json.data || !json.data.products) {
          throw new Error('Invalid backup file format.');
        }
        const success = restoreBackup(json);
        if (success) {
          alert('Database successfully imported and restored from file!');
          onRefresh();
        } else {
          alert('Failed to import backup file.');
        }
      } catch (err) {
        alert('Error parsing backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetData = () => {
    if (confirm('WARNING: This will erase all current products, orders, and customers and reset to default demo store state. Continue?')) {
      resetToDefaultData();
      onRefresh();
      alert('Store data reset to factory demo defaults.');
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 gap-6">
      
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Offline Database & Automated Backups</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              NexusPOS runs fully offline with secure local database storage and automated snapshots on every transaction.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleManualBackup}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-colors"
          >
            <HardDrive className="w-4 h-4" />
            Create Manual Snapshot
          </button>
          <label className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl shadow-sm cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Import Backup File
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Backup History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Automated & Manual Backup History ({backups.length})</h4>
          <button
            onClick={handleResetData}
            className="text-xs text-rose-500 hover:underline flex items-center gap-1 font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Factory Demo Data
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[60vh]">
          {backups.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No backup records found.</p>
          ) : (
            backups.map(rec => (
              <div key={rec.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs uppercase ${
                    rec.type === 'auto' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {rec.type === 'auto' ? 'AUTO' : 'MAN'}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Snapshot {rec.id}
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      {new Date(rec.timestamp).toLocaleString()} · {(rec.sizeBytes / 1024).toFixed(1)} KB · {rec.summary.productsCount} products, {rec.summary.ordersCount} orders
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadBackupFile(rec)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-medium rounded-lg transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download JSON
                  </button>
                  <button
                    onClick={() => handleRestoreRecord(rec)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 font-medium rounded-lg transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
};
