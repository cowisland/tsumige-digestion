import { useState } from 'react';
import { useGame } from '../game/GameContext';
import styles from './SettingsPanel.module.css';

export function SettingsPanel() {
  const { exportData, importData, hardReset } = useGame();
  const [exportedText, setExportedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);

  const handleGenerateExport = () => {
    setExportedText(exportData());
    setCopied(false);
  };

  const handleCopyExport = async () => {
    const text = exportedText || exportData();
    if (!exportedText) {
      setExportedText(text);
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleImport = () => {
    const result = importData(importText);
    if (result.ok) {
      setImportFeedback({ type: 'success', message: 'セーブデータを読み込みました。' });
      setImportText('');
      setExportedText('');
    } else {
      setImportFeedback({ type: 'error', message: result.error });
    }
  };

  const handleConfirmHardReset = () => {
    hardReset();
    setResetStep(0);
    setExportedText('');
    setImportText('');
    setImportFeedback(null);
  };

  return (
    <section className={styles.panel} aria-label="設定">
      <h2 className={styles.heading}>設定・セーブ管理</h2>
      <div className={styles.grid}>
        <div className={styles.block}>
          <h3 className={styles.subHeading}>エクスポート</h3>
          <p className={styles.description}>
            現在のセーブデータを Base64 文字列として書き出します。
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.button} onClick={handleGenerateExport}>
              文字列を表示
            </button>
            <button type="button" className={styles.buttonSecondary} onClick={handleCopyExport}>
              {copied ? 'コピーしました' : 'コピー'}
            </button>
          </div>
          {exportedText && (
            <textarea
              className={styles.textarea}
              readOnly
              value={exportedText}
              rows={3}
              aria-label="エクスポートされたセーブデータ"
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
        </div>

        <div className={styles.block}>
          <h3 className={styles.subHeading}>インポート</h3>
          <p className={styles.description}>
            書き出した文字列を貼り付けてデータを復元します。
          </p>
          <textarea
            className={styles.textarea}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={3}
            placeholder="セーブデータ文字列をここに貼り付け"
            aria-label="インポートするセーブデータ"
          />
          <div className={styles.actions}>
            <button type="button" className={styles.button} onClick={handleImport}>
              インポート実行
            </button>
          </div>
          {importFeedback && (
            <p
              className={
                importFeedback.type === 'error' ? styles.errorMessage : styles.successMessage
              }
              role="status"
            >
              {importFeedback.message}
            </p>
          )}
        </div>
      </div>

      <div className={styles.resetArea}>
        <div>
          <h3 className={styles.subHeading}>ハードリセット</h3>
          <p className={styles.description}>セーブデータを完全に削除して最初からやり直します。</p>
        </div>

        {resetStep === 0 && (
          <button
            type="button"
            className={styles.dangerButton}
            onClick={() => setResetStep(1)}
          >
            データを初期化する
          </button>
        )}

        {resetStep === 1 && (
          <div className={styles.confirmBox}>
            <p className={styles.confirmText}>
              本当にセーブデータを削除しますか？（1/2）
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => setResetStep(2)}
              >
                はい、削除に進む
              </button>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => setResetStep(0)}
              >
                キャンセル
              </button>
            </div>
          </div>
        )}

        {resetStep === 2 && (
          <div className={styles.confirmBox}>
            <p className={styles.confirmText}>
              最終確認：この操作は取り消せません。完全に削除しますか？（2/2）
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={handleConfirmHardReset}
              >
                完全に削除する
              </button>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => setResetStep(0)}
              >
                キャンセル
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
