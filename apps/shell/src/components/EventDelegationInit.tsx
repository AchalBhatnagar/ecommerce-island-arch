'use client';
import { useEffect } from 'react';
import { initEventDelegation } from '@/lib/event-delegation';

export function EventDelegationInit() {
  useEffect(() => {
    initEventDelegation();
  }, []);
  return null;
}
