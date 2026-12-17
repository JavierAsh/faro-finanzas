import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function mapSpeechError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Activa el permiso del micrófono en tu navegador o escribe la frase abajo.';
    case 'no-speech':
      return 'No escuchamos voz. Intenta hablar más cerca del micrófono o escribe la frase.';
    case 'audio-capture':
      return 'No encontramos un micrófono conectado en este dispositivo.';
    case 'network':
      return 'El dictado del navegador requiere conexión. Puedes escribir la frase abajo.';
    default:
      return 'No pudimos completar el dictado. Puedes intentarlo de nuevo o escribirlo abajo.';
  }
}

export function useSpeechDictation(
  options: { lang?: string; onFinalTranscript?: (text: string) => void } = {},
) {
  const { lang = 'es-VE', onFinalTranscript } = options;
  const supported = getSpeechRecognitionCtor() !== null;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignora errores si ya estaba detenido
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        'Tu navegador no soporta dictado directo; escribe la frase o usa el micrófono de tu teclado.',
      );
      return;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // ignorar
    }

    setError(null);
    setInterimTranscript('');

    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setListening(true);
    };

    rec.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? '';
        if (res.isFinal) finalChunk += piece;
        else interimChunk += piece;
      }
      setInterimTranscript(interimChunk.trim());
      if (finalChunk.trim()) {
        const cleaned = finalChunk.trim();
        setTranscript(cleaned);
        setInterimTranscript('');
        onFinalRef.current?.(cleaned);
      }
    };

    rec.onerror = (event) => {
      if (event.error !== 'aborted') {
        setError(mapSpeechError(event.error));
      }
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('No se pudo iniciar el micrófono. Intenta de nuevo.');
      setListening(false);
    }
  }, [lang]);

  const reset = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignorar
    }
    setListening(false);
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignorar
      }
    };
  }, []);

  return {
    supported,
    listening,
    transcript,
    interimTranscript,
    error,
    setTranscript,
    start,
    stop,
    reset,
  };
}
