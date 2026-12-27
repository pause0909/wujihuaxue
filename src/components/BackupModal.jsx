import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BottomSheet, KeyPressButton } from './dawnui';

export default function BackupModal({ open, onClose, onReset, onNotify }) {
  const handleConfirmReset = () => {
    onReset?.();
    onNotify?.('已清空全部本地学习进度', 'info');
    onClose?.();
  };

  return (
    <BottomSheet open={open} title="确认重置学习进度？" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'flex-start',
            padding: 14,
            borderRadius: 14,
            background: 'rgba(244, 63, 94, 0.10)',
            border: '1px solid rgba(244, 63, 94, 0.28)',
            color: 'var(--ink-1)',
            fontSize: 14,
            lineHeight: 1.65,
          }}
        >
          <AlertTriangle
            size={20}
            strokeWidth={2.2}
            style={{ color: 'var(--dawn-err)', flexShrink: 0, marginTop: 2 }}
          />
          <div>
            <strong style={{ display: 'block', marginBottom: 4 }}>
              此操作会清空本浏览器内全部自动保存的学习记录
            </strong>
            <span style={{ color: 'var(--ink-2)', fontSize: 13 }}>
              包括所有做过的题绿/红标记、错题本、今日复习间隔、章节进度条以及上次学习位置，清空后无法撤销。
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <KeyPressButton
            variant="secondary"
            weight="light"
            style={{ marginBottom: 0 }}
            onClick={onClose}
          >
            取消
          </KeyPressButton>
          <KeyPressButton
            variant="primary"
            weight="light"
            id="btnConfirmResetProgress"
            style={{
              marginBottom: 0,
              background: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)',
              borderColor: 'rgba(244, 63, 94, 0.5)',
            }}
            onClick={handleConfirmReset}
          >
            <RotateCcw size={15} strokeWidth={2.2} />
            <span>确认重置全部进度</span>
          </KeyPressButton>
        </div>
      </div>
    </BottomSheet>
  );
}
