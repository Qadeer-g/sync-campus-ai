
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'
import { Notice } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'

type Phase = 'idle' | 'starting' | 'scanning' | 'denied' | 'nocamera' | 'error'

const PROBLEM_TEXT: Partial<Record<Phase, string>> = {
  denied:
    'Camera permission was denied. Allow camera access in your browser settings, or use the session code and PIN instead.',
  nocamera:
    'No camera was found on this device. Use the session code and PIN instead.',
  error:
    "The camera couldn't be started. Check browser permissions and try again, or use the session code and PIN instead.",
}

export function QrScanner({
  onDetect,
}: {
  onDetect: (rawValue: string) => void
}) {
  const [phase, setPhase] = useState<Phase>('idle')
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const mountedRef = useRef(true)
  const onDetectRef = useRef(onDetect)
  const startingRef = useRef(false)
  const detectedRef = useRef(false)

  useEffect(() => {
    onDetectRef.current = onDetect

  }, [onDetect])

  const release = useCallback(async () => {
    const scanner = scannerRef.current
    scannerRef.current = null

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop()
        }
      } catch {
        // Scanner may already be stopped.
      }

      try {
        scanner.clear()
      } catch {
        // Scanner may already be cleared.
      }
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      void release()
    }
  }, [release])

  const start = async () => {
    if (startingRef.current) return

    startingRef.current = true
    detectedRef.current = false
    setPhase('starting')

    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera requires HTTPS or localhost.')
      }

      const scanner = new Html5Qrcode('sync-campus-qr-reader')
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        async (decodedText) => {
          if (detectedRef.current || !mountedRef.current) return

          detectedRef.current = true
          await release()

          if (mountedRef.current) {
            setPhase('idle')
            onDetectRef.current(decodedText)
          }
        },
        () => {
          // Ignore frames without a QR code.
        },
      )

      if (mountedRef.current) {
        setPhase('scanning')
      } else {
        await release()
      }
    } catch (err) {
      await release()

      if (!mountedRef.current) return

      const error = err as Error
      const message = `${error.name} ${error.message}`.toLowerCase()

      if (
        message.includes('notallowed') ||
        message.includes('permission') ||
        message.includes('denied') ||
        message.includes('security')
      ) {
        setPhase('denied')
      } else if (
        message.includes('notfound') ||
        message.includes('no camera') ||
        message.includes('overconstrained')
      ) {
        setPhase('nocamera')
      } else {
        console.error('QR scanner error:', err)
        setPhase('error')
      }
    } finally {
      startingRef.current = false
    }
  }

  const stop = async () => {
    startingRef.current = false
    await release()

    if (mountedRef.current) {
      setPhase('idle')
    }
  }

  const showVideo = phase === 'starting' || phase === 'scanning'
  const problem = PROBLEM_TEXT[phase]

  return (
    <div className="flex flex-col gap-4">
      <div
        id="sync-campus-qr-reader"
        className={showVideo ? 'w-full overflow-hidden rounded-lg' : 'hidden'}
      />

      {problem ? <Notice tone="warning">{problem}</Notice> : null}

      {showVideo ? (
        <Button type="button" variant="outline" onClick={stop}>
          Stop camera
        </Button>
      ) : (
        <Button type="button" onClick={start}>
          <Camera />
          Scan QR code with camera
        </Button>
      )}

      <p className="text-[13px] text-muted-foreground">
        Camera scanning requires HTTPS and browser permission. If it doesn't
        work, use the session code and PIN instead.
      </p>
    </div>
  )
}
