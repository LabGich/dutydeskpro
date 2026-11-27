
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import type { RootTabParamList } from '../../navigation/navigation.types';

import {
  getDashboardStats,
  getTodaysDutyOverview,
  getRecentDutyAllocations,
  type DashboardStats,
  type TodaysDutyOverview,
  type RecentDutyAllocation,
} from '../../database/repositories/dashboardRepository';

import { ensureExportFolders } from '../../services/storageService';

import styles from './DashboardScreen.styles';

type DashboardNavigationProp = BottomTabNavigationProp<RootTabParamList>;

type MetricCardProps = {
  label: string;
  value: string;
  description: string;
  icon: string;
};

function MetricCard({ label, value, description, icon }: MetricCardProps) {
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricTop}>
        <Text style={styles.metricIcon}>{icon}</Text>
        <Text style={styles.metricValue}>{value}</Text>
      </View>

      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricDescription}>{description}</Text>
    </View>
  );
}

type ModuleCardProps = {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
};

function ModuleCard({ title, description, icon, onPress }: ModuleCardProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.moduleCard, pressed && { opacity: 0.75 }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${title}`}
    >
      <View style={styles.moduleIconContainer}>
        <Text style={styles.moduleIcon}>{icon}</Text>
      </View>

      <View style={styles.moduleContent}>
        <Text style={styles.moduleTitle}>{title}</Text>
        <Text style={styles.moduleDescription}>{description}</Text>
      </View>

      <View style={styles.comingSoon}>
        <Text style={styles.comingSoonText}>Open</Text>
      </View>
    </Pressable>
  );
}

function getLocalDate(): string {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDisplayDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);

  const parsedDate = new Date(year, month - 1, day);

  return parsedDate.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function DashboardScreen() {
  const navigation = useNavigation<DashboardNavigationProp>();

  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [todayOverview, setTodayOverview] = useState<TodaysDutyOverview | null>(
    null,
  );

  const [todayDate, setTodayDate] = useState('');

  const [recentAllocations, setRecentAllocations] = useState<
    RecentDutyAllocation[] | null
  >(null);

  const [isPreparingFolders, setIsPreparingFolders] = useState(false);

  async function handleTestExportFolders() {
    try {
      setIsPreparingFolders(true);

      await ensureExportFolders();

      Alert.alert(
        'Storage Ready',
        'DutyDeskPro, Reports and Rosters folders have been created successfully.',
      );
    } catch (error) {
      Alert.alert(
        'Storage Setup',
        error instanceof Error
          ? error.message
          : 'Unable to prepare export folders. Please try again.',
      );
    } finally {
      setIsPreparingFolders(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      async function loadDashboard() {
        try {
          const currentDate = getLocalDate();

          const [dashboardStats, dutyOverview, recentDuties] =
            await Promise.all([
              getDashboardStats(),
              getTodaysDutyOverview(currentDate),
              getRecentDutyAllocations(),
            ]);

          if (isMounted) {
            setStats(dashboardStats);
            setTodayOverview(dutyOverview);
            setTodayDate(currentDate);
            setRecentAllocations(recentDuties);
          }
        } catch {
          if (isMounted) {
            Alert.alert(
              'Dashboard',
              'Unable to load dashboard information. Please try again.',
            );
          }
        }
      }

      loadDashboard();

      return () => {
        isMounted = false;
      };
    }, []),
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.brandContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>D</Text>
          </View>

          <View>
            <Text style={styles.brandName}>DutyDeskPro</Text>
            <Text style={styles.brandSubtitle}>Duty Allocation Management</Text>
          </View>
        </View>

        <View style={styles.offlineBadge}>
          <View style={styles.offlineDot} />
          <Text style={styles.offlineText}>Offline</Text>
        </View>
      </View>

      <View style={styles.welcomeCard}>
        <Text style={styles.welcomeEyebrow}>DUTY MANAGEMENT SYSTEM</Text>

        <Text style={styles.welcomeTitle}>Welcome to DutyDeskPro</Text>

        <Text style={styles.welcomeDescription}>
          Manage officers, organize workplaces and prepare daily duty
          allocations from one place.
        </Text>

        <View style={styles.welcomeFooter}>
          <View style={styles.welcomeFooterDot} />
          <Text style={styles.welcomeFooterText}>
            Your data stays on this device
          </Text>
        </View>
      </View>

      {/* General application statistics */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.sectionCaption}>Your current records</Text>
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard
            icon="01"
            value={stats ? String(stats.officers) : '—'}
            label="Officers"
            description="Active registered personnel"
          />

          <MetricCard
            icon="02"
            value={stats ? String(stats.workplaces) : '—'}
            label="Workplaces"
            description="Active duty locations"
          />

          <MetricCard
            icon="03"
            value={stats ? String(stats.allocations) : '—'}
            label="Allocations"
            description="Saved duty rosters"
          />
        </View>
      </View>

      {/* Today's duty overview */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Duty Overview</Text>

          <Text style={styles.sectionCaption}>
            {todayDate ? formatDisplayDate(todayDate) : 'Loading date...'}
          </Text>
        </View>

        <View style={styles.metricsGrid}>
          <MetricCard
            icon="TODAY"
            value={
              todayOverview ? String(todayOverview.totalOfficersAssigned) : '—'
            }
            label="Officers Assigned"
            description="Total assigned today"
          />

          <MetricCard
            icon="DAY"
            value={todayOverview ? String(todayOverview.day.rosterCount) : '—'}
            label="Day Rosters"
            description={
              todayOverview
                ? `${todayOverview.day.officerCount} officers assigned`
                : 'Loading duty information'
            }
          />

          <MetricCard
            icon="NIGHT"
            value={
              todayOverview ? String(todayOverview.night.rosterCount) : '—'
            }
            label="Night Rosters"
            description={
              todayOverview
                ? `${todayOverview.night.officerCount} officers assigned`
                : 'Loading duty information'
            }
          />
        </View>

        {todayOverview && (
          <View style={styles.modulesContainer}>
            <Pressable
              style={({ pressed }) => [
                styles.moduleCard,
                pressed && { opacity: 0.75 },
              ]}
              onPress={() => navigation.navigate('Allocations')}
              accessibilityRole="button"
              accessibilityLabel="Open today's duty allocations"
            >
              <View style={styles.moduleIconContainer}>
                <Text style={styles.moduleIcon}>GO</Text>
              </View>

              <View style={styles.moduleContent}>
                <Text style={styles.moduleTitle}>Manage Today's Duties</Text>

                <Text style={styles.moduleDescription}>
                  View or prepare today's duty allocations.
                </Text>
              </View>

              <View style={styles.comingSoon}>
                <Text style={styles.comingSoonText}>Open</Text>
              </View>
            </Pressable>
          </View>
        )}
      </View>

      {/* Recent duty allocations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Duty Allocations</Text>

          <Text style={styles.sectionCaption}>Latest 5 saved rosters</Text>
        </View>

        <View style={styles.modulesContainer}>
          {recentAllocations === null ? (
            <Text style={styles.sectionCaption}>
              Loading recent allocations...
            </Text>
          ) : recentAllocations.length === 0 ? (
            <Text style={styles.sectionCaption}>
              No duty allocations have been saved yet.
            </Text>
          ) : (
            recentAllocations.map(allocation => (
              <Pressable
                key={allocation.id}
                style={({ pressed }) => [
                  styles.moduleCard,
                  pressed && { opacity: 0.75 },
                ]}
                onPress={() =>
                  navigation.navigate('History', {
                    rosterId: allocation.id,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`Open history for ${allocation.shift_type} duty at ${allocation.main_place}`}
              >
                <View style={styles.moduleIconContainer}>
                  <Text style={styles.moduleIcon}>
                    {allocation.shift_type === 'DAY' ? 'DAY' : 'NIGHT'}
                  </Text>
                </View>

                <View style={styles.moduleContent}>
                  <Text style={styles.moduleTitle}>
                    {formatDisplayDate(allocation.duty_date)}
                  </Text>

                  <Text style={styles.moduleDescription}>
                    {allocation.shift_type === 'DAY' ? 'Day' : 'Night'} Duty
                    {' · '}
                    {allocation.main_place}
                    {' · '}
                    {allocation.officer_count}{' '}
                    {allocation.officer_count === 1 ? 'officer' : 'officers'}
                  </Text>
                </View>

                <View style={styles.comingSoon}>
                  <Text style={styles.comingSoonText}>Open History</Text>
                </View>
              </Pressable>
            ))
          )}
        </View>
      </View>

      {/* Management shortcuts */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Management</Text>
          <Text style={styles.sectionCaption}>Application modules</Text>
        </View>

        <View style={styles.modulesContainer}>
          <ModuleCard
            icon="01"
            title="Officer Management"
            description="Register and manage officer records."
            onPress={() => navigation.navigate('Officers')}
          />

          <ModuleCard
            icon="02"
            title="Workplace Management"
            description="Create and organize duty locations."
            onPress={() => navigation.navigate('Workplaces')}
          />

          <ModuleCard
            icon="03"
            title="Duty Allocations"
            description="Prepare day and night duty rosters."
            onPress={() => navigation.navigate('Allocations')}
          />

          <ModuleCard
            icon="04"
            title="Allocation History"
            description="Review and manage previous rosters."
            onPress={() => navigation.navigate('History')}
          />

          <Pressable
            style={({ pressed }) => [
              styles.storageTestButton,
              pressed && { opacity: 0.75 },
              isPreparingFolders && { opacity: 0.6 },
            ]}
            onPress={handleTestExportFolders}
            disabled={isPreparingFolders}
            accessibilityRole="button"
          >
            <Text style={styles.storageTestButtonText}>
              {isPreparingFolders
                ? 'Preparing folders...'
                : 'Test Export Folders'}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerBrand}>DUTYDESKPRO</Text>

        <Text style={styles.footerText}>
          Professional duty allocation management
        </Text>

        <Text style={styles.footerVersion}>Version 1.0.0 · Local mode</Text>
      </View>
    </ScrollView>
  );
}
