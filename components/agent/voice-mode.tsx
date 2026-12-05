'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, Play, RotateCcw, Square } from 'lucide-react'
import { Textarea } from '@/components/common/field'
import { Notice } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import type { AgentReply } from '@/lib/agent'
import { findVoiceover, toAgentText, voiceoverExists, voiceoverUrl } from '@/lib/voice'

/* ------------------------------- Urdu speech recognition (browser) ------------------------------ */
/* Uses the browser's built-in Web Speech API (SpeechRecognition / webkitSpeechRecognition) with
 * lang "ur-PK". No library, no API key, no backend of ours. Support differs by browser, it needs
 * HTTPS or localhost plus microphone permission, and some browsers (e.g. Chrome, Edge) send the audio
 * to their own speech service, which is why a short privacy note is shown. */

type SpeechResult = { isFinal: boolean; 0: { transcript: string } }
type SpeechEvent = { results: ArrayLike<SpeechResult> }
interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
  onresult: ((e: SpeechEvent) => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionCtor = new () => Recognition

const getCtor = (): RecognitionCtor | null => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export type SpeechStatus =
  | 'checking' | 'unsupported' | 'insecure' | 'idle' | 'starting' | 'listening'
  | 'denied' | 'nomic' | 'nospeech' | 'network' | 'language' | 'error'

const MESSAGES: Partial<Record<SpeechStatus, string>> = {
  unsupported: "Voice input isn't supported in this browser. Try Chrome or Edge, or type your question instead.",
  insecure: 'Voice input needs a secure page (HTTPS or localhost). You can type your question instead.',
  denied: 'Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again, or type your question.',
  nomic: 'No microphone was found. Connect one and try again, or type your question.',
  nospeech: "I didn't hear anything. Tap the microphone and try again.",
  network: "Speech recognition couldn't reach your browser's speech service. Check your internet connection or type your question.",
  language: "This browser's speech recognition doesn't support Urdu. Try Chrome or Edge, or type your question.",
  error: 'Voice input stopped unexpectedly. Try again, or type your question.',
}

function statusFromError(code: string): SpeechStatus {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'denied'
    case 'audio-capture':
      return 'nomic'
    case 'no-speech':
      return 'nospeech'
    case 'network':
      return 'network'
    case 'language-not-supported':
      return 'language'
    case 'aborted':
      return 'idle'
    default:
      return 'error'
  }
}

// Only one recogniser runs at a time (the Voice Mode button and the chat microphone share this).
let active: Recognition | null = null

/** Urdu dictation. `onText` receives the transcript so far (interim results included). */
export function useUrduSpeech(onText: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>('checking')
  const recRef = useRef<Recognition | null>(null)
  const onTextRef = useRef(onText)
  useEffect(() => {
    onTextRef.current = onText
  })

  useEffect(() => {
    setStatus(!window.isSecureContext ? 'insecure' : getCtor() ? 'idle' : 'unsupported')
    return () => {
      recRef.current?.abort() // never leave the microphone open when leaving the screen
      recRef.current = null
    }
  }, [])

  const start = useCallback(() => {
    const Ctor = getCtor()
    if (!Ctor) return
    active?.abort()
    const rec = new Ctor()
    rec.lang = 'ur-PK'
    rec.continuous = false
    rec.interimResults = true
    rec.maxAlternatives = 1
    rec.onstart = () => setStatus((s) => (s === 'starting' ? 'listening' : s)) // a late start event must not undo an error
    rec.onresult = (e) => {
      let text = ''
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
      onTextRef.current(text.trim())
    }
    rec.onerror = (e) => setStatus(statusFromError(e.error))
    rec.onend = () => {
      setStatus((s) => (s === 'listening' || s === 'starting' ? 'idle' : s))
      if (recRef.current === rec) recRef.current = null
      if (active === rec) active = null
    }
    recRef.current = rec
    active = rec
    setStatus('starting')
    try {
      rec.start()
    } catch {
      setStatus('error')
    }
  }, [])

  const stop = useCallback(() => recRef.current?.stop(), [])
  /** Abort immediately (used when the panel closes), so the microphone is never left on. */
  const cancel = useCallback(() => recRef.current?.abort(), [])

  return {
    status,
    start,
    stop,
    cancel,
    listening: status === 'starting' || status === 'listening',
    canListen: status !== 'checking' && status !== 'unsupported' && status !== 'insecure',
    message: MESSAGES[status] ?? '',
  }
}

/* ----------------------------------------- voiceover audio ---------------------------------------- */

type PlayState = 'idle' | 'playing' | 'stopped' | 'ended' | 'error'

function VoiceoverControls({ reply }: { reply: AgentReply }) {
  const entry = findVoiceover(reply.intent, reply.lang)
  const url = entry ? voiceoverUrl(entry) : null
  const [available, setAvailable] = useState<'checking' | 'yes' | 'no'>('checking')
  const [state, setState] = useState<PlayState>('idle')
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    let alive = true
    if (!url) return
    voiceoverExists(url).then((ok) => alive && setAvailable(ok ? 'yes' : 'no'))
    return () => {
      alive = false
      audioRef.current?.pause()
      audioRef.current = null
    }
  }, [url])

  if (!entry || !url) {
    return <p className="text-xs text-muted-foreground">No voiceover is recorded for this answer. Only a few demo answers have recordings; the text above is the answer.</p>
  }
  if (available === 'checking') return <p className="text-xs text-muted-foreground">Checking for a voiceover…</p>
  if (available === 'no') return <p className="text-xs text-muted-foreground">The voiceover for this answer hasn’t been added yet. The text above is the answer.</p>

  const play = async () => {
    let audio = audioRef.current
    if (!audio) {
      audio = new Audio(url)
      audio.onended = () => setState('ended')
      audio.onerror = () => setState('error')
      audioRef.current = audio
    }
    audio.currentTime = 0
    setState('playing')
    try {
      await audio.play()
    } catch {
      setState('error')
    }
  }
  const stop = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setState('stopped')
  }

  const label = state === 'idle' ? 'Play audio' : 'Replay'
  const note: Record<PlayState, string> = {
    idle: `Recorded voiceover: ${entry.title}`,
    playing: 'Playing the recorded voiceover…',
    stopped: 'Stopped.',
    ended: 'Finished.',
    error: "The voiceover couldn't be played. The text above is the answer.",
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={play}>
          {state === 'idle' ? <Play /> : <RotateCcw />}
          {label}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={stop} disabled={state !== 'playing'}>
          <Square />
          Stop
        </Button>
      </div>
      <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
        {note[state]}
      </p>
    </div>
  )
}

/* ------------------------------------------- Voice Mode ------------------------------------------- */

/**
 * Speak Urdu -> review/edit the transcript -> send it to the (unchanged) local agent -> read the answer
 * and, where a real recording exists, play it. Sending goes through `onSend`, the same path as typed
 * questions, so the chat history stays in one place.
 */
export function VoiceMode({ onSend, onAction }: { onSend: (text: string) => AgentReply | null; onAction: (href: string) => void }) {
  const [transcript, setTranscript] = useState('')
  const [reply, setReply] = useState<{ id: number; value: AgentReply; sent: string } | null>(null)
  const speech = useUrduSpeech(setTranscript)

  const send = () => {
    const text = transcript.trim()
    if (!text) return
    const value = onSend(text)
    if (value) setReply((r) => ({ id: (r?.id ?? 0) + 1, value, sent: text }))
  }
  const clear = () => {
    setTranscript('')
    setReply(null)
  }
  const startListening = () => {
    setTranscript('')
    speech.start()
  }

  const understood = reply ? toAgentText(reply.sent) : ''

  return (
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
      {speech.message ? <Notice tone="warning">{speech.message}</Notice> : null}

      <div className="flex flex-col items-center gap-2">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full"
          disabled={!speech.canListen}
          aria-pressed={speech.listening}
          onClick={speech.listening ? speech.stop : startListening}
        >
          {speech.listening ? <Square /> : <Mic />}
          {speech.listening ? 'Stop listening' : 'Speak in Urdu'}
        </Button>
        <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {speech.listening ? 'Listening… speak now.' : speech.canListen ? 'Tap the button, allow the microphone, and speak in Urdu.' : 'Voice input is not available here.'}
        </p>
      </div>

      <div>
        <label htmlFor="voice-transcript" className="mb-1.5 block text-sm font-semibold">
          Your words: review or edit before sending
        </label>
        <Textarea
          id="voice-transcript"
          dir="auto"
          lang="ur"
          rows={3}
          className="min-h-20 text-base"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="What you say appears here. You can also type."
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" onClick={send} disabled={!transcript.trim()}>
            Send to agent
          </Button>
          <Button type="button" variant="outline" onClick={clear} disabled={!transcript && !reply}>
            Clear
          </Button>
        </div>
      </div>

      {reply ? (
        <div key={reply.id} className="flex flex-col gap-3 rounded-xl border bg-muted/50 p-3.5">
          <div>
            <p className="text-xs font-semibold text-muted-foreground">Agent response</p>
            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line">{reply.value.text}</p>
            {understood && understood !== reply.sent ? (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Understood as: <span dir="ltr">“{understood === '?' ? 'no words I know' : understood}”</span>
              </p>
            ) : null}
          </div>
          {reply.value.actions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {reply.value.actions.map((a) => (
                <Button key={a.href + a.label} type="button" variant="outline" size="sm" onClick={() => onAction(a.href)}>
                  {a.label}
                </Button>
              ))}
            </div>
          ) : null}
          <VoiceoverControls reply={reply.value} />
        </div>
      ) : null}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Speech recognition is done by your browser. Some browsers (such as Chrome and Edge) send the audio to their own speech service. This app
        itself stores and sends nothing. Answers come from the local rule-based agent; recorded voiceovers exist only for a few demo answers.
      </p>
    </div>
  )
}
