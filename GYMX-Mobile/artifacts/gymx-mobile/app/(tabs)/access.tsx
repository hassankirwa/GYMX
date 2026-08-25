import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { AppHeader, Icon, Page } from "@/components/GymxUI";
import { useColors } from "@/hooks/useColors";
import { useGymx } from "@/context/GymxContext";
import { getClub } from "@/data/gymx";
import { useRouter } from "expo-router";

const matrix = [
  "1111111001011111111",
  "1000001011011000001",
  "1011101000011011101",
  "1011101111011011101",
  "1011101001011011101",
  "1000001010011000001",
  "1111111010101111111",
  "0000000011010000000",
  "1101101110010111011",
  "0010110011111100100",
  "1111001101010011110",
  "0100110110101101001",
  "1011011001110110110",
  "0000000010111000000",
  "1111111011101111111",
  "1000001000111000001",
  "1011101111011011101",
  "1011101001011011101",
  "1111111011011111111",
];

export default function AccessTab() {
  const colors = useColors();
  const router = useRouter();
  const { selectedClubId, gymMemberships } = useGymx();
  const club = getClub(selectedClubId ?? gymMemberships[0]?.clubId ?? "westlands");
  const cells = useMemo(() => matrix.join("").split(""), []);

  return (
    <Page header={<AppHeader subtitle={club.location} onProfile={() => router.push("/profile")} />}>
      <Text style={{ fontSize: 12, fontWeight: "800", letterSpacing: 1.2, color: colors.primaryText }}>CLUB ACCESS</Text>
      <Text style={{ fontSize: 24, fontWeight: "700", color: colors.foreground, marginTop: 8, fontFamily: "Inter_700Bold" }}>Show this pass at the door</Text>
      <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 8, marginBottom: 16 }}>Demo only. This code is not scanned by a live reader.</Text>
      <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: colors.radius, padding: 16, alignItems: "center" }}>
        <View style={{ width: "100%", flexDirection: "row", justifyContent: "space-between", marginBottom: 16 }}>
          <View>
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.foreground }}>{club.name}</Text>
            <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 4 }}>{club.location}</Text>
          </View>
          <View style={{ backgroundColor: colors.primarySoft, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 6, flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name="check-circle" size={13} color={colors.foreground} />
            <Text style={{ fontSize: 10, fontWeight: "700", color: colors.foreground }}>Demo</Text>
          </View>
        </View>
        <View style={{ width: 215, height: 215, padding: 12, backgroundColor: colors.background, flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start" }}>
          {cells.map((cell, index) => (
            <View key={String(index)} style={{ width: "5.263%", aspectRatio: 1, backgroundColor: cell === "1" ? colors.foreground : colors.background }} />
          ))}
        </View>
      </View>
    </Page>
  );
}
