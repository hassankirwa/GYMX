import React from "react";
import { Redirect } from "expo-router";
import { Text, View } from "react-native";
import { useGymx } from "@/context/GymxContext";
import { useColors } from "@/hooks/useColors";

export default function EntryScreen() {
  const colors = useColors();
  const { isHydrated, onboardingComplete } = useGymx();
  if (!isHydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: "Inter_700Bold", letterSpacing: 2, color: colors.foreground }}>GYMX</Text>
        <Text style={{ marginTop: 8, color: colors.mutedForeground }}>Loading your clubs…</Text>
      </View>
    );
  }
  return <Redirect href={onboardingComplete ? "/(tabs)" : "/welcome"} />;
}
