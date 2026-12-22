import { Html5Qrcode } from "html5-qrcode";
import { useEffect, useRef, useState } from "react";

type Props = {
  onScan: (code: string) => void;
  onClose: () => void;
};

export function QrScanner({ onScan, onClose }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    const element = document.getElementById("qr-reader");
    if (!element) return;

    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;
    setScanning(true);

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decoded) => {
          onScanRef.current(decoded);
          void scanner.stop().then(() => setScanning(false));
        },
        () => {
          // ignore per-frame scan errors
        },
      )
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not access the camera.");
        setScanning(false);
      });

    return () => {
      void scanner.stop().catch(() => {
        /* ignore */
      });
    };
  }, []);

  function close() {
    setScanning(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-900/80 p-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-sm rounded-2xl bg-white p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy-900">Scan QR code</h2>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-2 text-navy-900 hover:bg-white"
            aria-label="Close scanner"
          >
            ✕
          </button>
        </div>
        <div id="qr-reader" className="mt-4 w-full" />
        {scanning && <p className="mt-3 text-sm text-navy-900">Point the camera at the front-desk QR code.</p>}
        {error && <p className="mt-3 text-sm text-gold-600">{error}</p>}
      </div>
    </div>
  );
}


