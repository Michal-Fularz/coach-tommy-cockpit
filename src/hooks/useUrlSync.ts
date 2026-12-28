import { useEffect, useRef } from 'react';
import { decodeHash, encodeState } from '../core/urlCodec';
import type { ComparisonState } from '../core/types';
import { createDefaultScenario } from '../data/defaultScenario';

export const MALFORMED_HASH_NOTICE =
  "That shared link couldn't be read — loaded the default comparison.";

export interface InitialStateResolution {
  state: ComparisonState;
  notice?: string;
  hadMalformedHash: boolean;
}

export function resolveInitialState(): InitialStateResolution {
  const fallback = createDefaultScenario();
  if (typeof window === 'undefined') {
    return { state: fallback, hadMalformedHash: false };
  }
  const hash = window.location.hash;
  if (!hash || hash === '#') {
    return { state: fallback, hadMalformedHash: false };
  }
  const decoded = decodeHash(hash, fallback);
  if (decoded.ok) {
    return { state: decoded.state, hadMalformedHash: false };
  }
  return { state: fallback, notice: MALFORMED_HASH_NOTICE, hadMalformedHash: true };
}

export function buildShareUrl(state: ComparisonState): string {
  if (typeof window === 'undefined') return encodeState(state);
  const { origin, pathname, search } = window.location;
  return `${origin}${pathname}${search}${encodeState(state)}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
    }
  }
  return false;
}

export async function shareComparisonLink(
  state: ComparisonState,
): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = buildShareUrl(state);
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const shareAttempt = (async (): Promise<'shared' | 'cancelled' | 'share-failed'> => {
      try {
        await navigator.share({
          title: 'Coach Tommy Cockpit',
          text: 'Handlebar & stem comparison',
          url,
        });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled';
        }
        return 'share-failed';
      }
    })();
    const timeout = new Promise<'timeout'>((resolve) => {
      window.setTimeout(() => resolve('timeout'), 1200);
    });
    const outcome = await Promise.race([shareAttempt, timeout]);
    if (outcome === 'shared' || outcome === 'cancelled') return outcome;
  }
  const copied = await copyTextToClipboard(url);
  return copied ? 'copied' : 'failed';
}

export function useUrlSync(state: ComparisonState): void {
  const initialStateRef = useRef<ComparisonState>(state);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (state === initialStateRef.current) return;
    const timeout = window.setTimeout(() => {
      const hash = encodeState(state);
      if (window.location.hash === hash) return;
      const url = `${window.location.pathname}${window.location.search}${hash}`;
      window.history.replaceState(null, '', url);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [state]);
}
