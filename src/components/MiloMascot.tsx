import React from 'react';
import {
  CompanionMascot,
  CompanionMascotProps,
} from '@/components/CompanionMascot';

/**
 * Backward-compatible wrapper around CompanionMascot.
 * Defaults to Red Panda ("Milo") when no species/name is provided.
 */
export function MiloMascot(props: CompanionMascotProps) {
  return <CompanionMascot {...props} />;
}
