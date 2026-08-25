import React from 'react';
import { Redirect } from 'expo-router';
import { useGymx } from '@/context/GymxContext';

export default function EntryScreen() {
  const { isHydrated, onboardingComplete } = useGymx();
  if (!isHydrated) return null;
  return <Redirect href={onboardingComplete ? '/(tabs)' : '/welcome'} />;
}