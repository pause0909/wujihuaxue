import { useEffect, useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { migrateRecords, todayString } from '../utils/review';

export default function BackupModal({ open, progress, chapters, onClose, onImport }) {
  const dialogRef = useRef(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setMessage('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleExport = () => {
    const blob = new Blob(
      [JSON.stringify({ ...progress, exportedAt: new Date().toISOString() }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `无机化学学习记录-${todayString()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('备份已导出。请妥善保存该文件。');
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (
        imported.version !== 1 ||
        !imported.records ||
        typeof imported.records !== 'object' ||
        Array.isArray(imported.records)
      ) {
        throw new Error('invalid backup');
      }
      if (!window.confirm('导入会替换当前设备上的学习记录。请先导出备份，再确认导入。')) {
        e.target.value = '';
        return;
      }
      onImport({ version: 1, records: migrateRecords(imported.records, chapters) });
      setMessage('学习记录已导入，当前设备的原记录已被替换。');
    } catch {
      setMessage('导入失败，请选择本网页导出的学习记录文件。');
    }
    e.target.value = '';
  };

  return (
    <dialog
      ref={dialogRef}
      id="backup-dialog"
      aria-labelledby="backup-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-top">
        <h2 id="backup-title">备份学习记录</h2>
        <button
          className="icon-button"
          id="close-backup"
          type="button"
          aria-label="关闭"
          onClick={onClose}
        >
          <X size={18} strokeWidth={2} />
        </button>
      </div>
      <p>
        学习进度保存在当前设备和浏览器中。换手机、换浏览器或清除浏览器数据前，请先导出备份，再在新设备导入。
      </p>
      <div className="dialog-actions">
        <button className="button primary" id="export-button" type="button" onClick={handleExport}>
          <Download size={15} strokeWidth={2} />
          <span>导出备份</span>
        </button>
        <label className="button secondary file-label">
          <Upload size={15} strokeWidth={2} />
          <span>导入备份</span>
          <input
            id="import-file"
            type="file"
            accept="application/json,.json"
            onChange={handleImport}
          />
        </label>
      </div>
      <p id="backup-message" className="muted" role="status">
        {message}
      </p>
    </dialog>
  );
}
