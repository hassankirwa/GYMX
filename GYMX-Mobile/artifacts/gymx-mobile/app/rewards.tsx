import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackHeader, Icon, Page, PrimaryButton, SectionHeading, uiStyles } from '@/components/GymxUI';
import { useGymx } from '@/context/GymxContext';
import { useColors } from '@/hooks/useColors';

const rewards = [
  { id: 'smoothie', title: 'Free recovery smoothie', detail: 'Redeem at any GYMX cafe', points: 500, icon: 'gift' as const },
  { id: 'guest', title: 'Bring a friend pass', detail: 'One guest day at your home club', points: 900, icon: 'users' as const },
  { id: 'towel', title: 'GYMX performance towel', detail: 'Collect from the club desk', points: 1200, icon: 'star' as const },
];

export default function RewardsScreen() {
  const router = useRouter();
  const colors = useColors();
  const { rewardPoints: points, redeemedRewards, redeemReward } = useGymx();
  const redeem = (reward: typeof rewards[number]) => {
    if (!redeemReward(reward.id, reward.points)) {
      Alert.alert('Keep moving', redeemedRewards.includes(reward.id) ? 'You have already redeemed this reward.' : 'You need a few more points before you can redeem this reward.');
      return;
    }
    Alert.alert('Reward redeemed', `${reward.title} is marked as redeemed in this local member demo.`);
  };

  return (
    <View style={[uiStyles.screen, { backgroundColor: colors.background }]}>
      <BackHeader title="Rewards" onBack={() => router.back()} />
      <Page contentStyle={{ paddingTop: 4 }}>
        <View style={[styles.pointsCard, { backgroundColor: colors.primary }]}>
          <View style={styles.pointsTop}><Text style={[styles.overline, { color: colors.foreground }]}>MOVE MORE, GET MORE</Text><Icon name="gift" size={19} color={colors.foreground} /></View>
          <Text style={[styles.points, { color: colors.foreground }]}>{points.toLocaleString()}</Text>
          <Text style={[styles.pointsLabel, { color: colors.foreground }]}>points available</Text>
          <View style={[styles.progress, { backgroundColor: colors.foregroundSoft }]}><View style={[styles.progressFill, { backgroundColor: colors.foreground, width: `${Math.min((points / 2000) * 100, 100)}%` }]} /></View>
          <Text style={[styles.progressLabel, { color: colors.foreground }]}>{Math.max(2000 - points, 0)} points to Gold member</Text>
        </View>
        <SectionHeading label="Ways you earn" />
        <View style={[styles.earnCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>{[['calendar', 'Book a class', '+100 pts'], ['shopping-bag', 'Shop in the store', '+50 pts'], ['credit-card', 'Renew membership', '+250 pts']].map(([icon, label, value]) => <View key={label} style={styles.earnRow}><View style={[styles.earnIcon, { backgroundColor: colors.primarySoft }]}><Icon name={icon as 'calendar' | 'shopping-bag' | 'credit-card'} size={16} /></View><Text style={[styles.earnLabel, { color: colors.foreground }]}>{label}</Text><Text style={[styles.earnValue, { color: colors.primaryText }]}>{value}</Text></View>)}</View>
        <SectionHeading label="Redeem points" />
        {rewards.map((reward) => {
          const redeemed = redeemedRewards.includes(reward.id);
          return <View key={reward.id} style={[styles.rewardCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.rewardIcon, { backgroundColor: colors.surfaceMuted }]}><Icon name={reward.icon} size={19} color={colors.foreground} /></View><View style={styles.rewardCopy}><Text style={[styles.rewardTitle, { color: colors.foreground }]}>{reward.title}</Text><Text style={[styles.rewardDetail, { color: colors.mutedForeground }]}>{reward.detail}</Text><Text style={[styles.rewardPoints, { color: colors.primaryText }]}>{redeemed ? 'Redeemed' : `${reward.points} points`}</Text></View><PrimaryButton compact label={redeemed ? 'Redeemed' : 'Redeem'} onPress={() => redeem(reward)} variant="secondary" /></View>;
        })}
      </Page>
    </View>
  );
}

const styles = {
  pointsCard: { borderRadius: 21, padding: 19, minHeight: 191 },
  pointsTop: { flexDirection: 'row' as const, justifyContent: 'space-between' as const },
  overline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 1.15 },
  points: { fontSize: 51, fontWeight: '700' as const, letterSpacing: -2, marginTop: 21 },
  pointsLabel: { fontSize: 13 },
  progress: { height: 6, borderRadius: 4, overflow: 'hidden' as const, marginTop: 20 },
  progressFill: { height: 6, borderRadius: 4 },
  progressLabel: { fontSize: 11, marginTop: 7 },
  earnCard: { borderWidth: 1, borderRadius: 19, paddingHorizontal: 14 },
  earnRow: { minHeight: 57, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' },
  earnIcon: { width: 33, height: 33, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const },
  earnLabel: { flex: 1, fontSize: 13, fontWeight: '600' as const },
  earnValue: { fontSize: 12, fontWeight: '700' as const },
  rewardCard: { borderWidth: 1, borderRadius: 19, padding: 12, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 11, marginBottom: 10 },
  rewardIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const },
  rewardCopy: { flex: 1 },
  rewardTitle: { fontSize: 13, fontWeight: '700' as const },
  rewardDetail: { fontSize: 11, marginTop: 3 },
  rewardPoints: { fontSize: 11, fontWeight: '700' as const, marginTop: 6 },
};