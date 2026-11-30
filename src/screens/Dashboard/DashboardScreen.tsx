import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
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

import {
  getAdministrator,
  deleteAdministrator,
  purgeOperationalData,
  type Administrator,
} from '../../database/repositories/officerRepository';

import colors from '../../theme/colors';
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

  const [administrator, setAdministrator] = useState<Administrator | null>(
    null,
  );

  const [adminModalVisible, setAdminModalVisible] = useState(false);

  const [purgeModalVisible, setPurgeModalVisible] = useState(false);
  const [purgeConfirmation, setPurgeConfirmation] = useState('');
  const [purging, setPurging] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      async function loadDashboard() {
        try {
          const currentDate = getLocalDate();

          const [
            dashboardStats,
            dutyOverview,
            recentDuties,
            registeredAdministrator,
          ] = await Promise.all([
            getDashboardStats(),
            getTodaysDutyOverview(currentDate),
            getRecentDutyAllocations(),
            getAdministrator(),
          ]);

          if (isMounted) {
            setStats(dashboardStats);
            setTodayOverview(dutyOverview);
            setTodayDate(currentDate);
            setRecentAllocations(recentDuties);
            setAdministrator(registeredAdministrator);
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

  async function handlePurgeDatabase() {
    if (purgeConfirmation.trim() !== 'PURGE' || purging) {
      return;
    }

    Alert.alert(
      'Confirm Database Purge',
      'This will permanently delete all operational records except the registered administrator account and the administrator’s linked officer record. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purge Database',
          style: 'destructive',
          onPress: async () => {
            setPurging(true);

            try {
              await purgeOperationalData();

              const currentDate = getLocalDate();

              const [
                dashboardStats,
                dutyOverview,
                recentDuties,
                registeredAdministrator,
              ] = await Promise.all([
                getDashboardStats(),
                getTodaysDutyOverview(currentDate),
                getRecentDutyAllocations(),
                getAdministrator(),
              ]);

              setStats(dashboardStats);
              setTodayOverview(dutyOverview);
              setTodayDate(currentDate);
              setRecentAllocations(recentDuties);
              setAdministrator(registeredAdministrator);

              setPurgeModalVisible(false);
              setAdminModalVisible(false);
              setPurgeConfirmation('');

              Alert.alert(
                'Database Purged',
                'All operational records have been deleted. Your administrator account and linked officer record have been preserved.',
              );
            } catch (error) {
              Alert.alert(
                'Purge Failed',
                error instanceof Error
                  ? error.message
                  : 'The database could not be purged. Please try again.',
              );
            } finally {
              setPurging(false);
            }
          },
        },
      ],
    );
  }

  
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

        <ModuleCard
          icon="05"
          title="Administrator Management"
          description="View administrator details and manage registration."
          onPress={() => setAdminModalVisible(true)}
        />
      </View>
    </View>

    <View style={styles.footer}>
      <Text style={styles.footerBrand}>DUTYDESKPRO</Text>
      <Text style={styles.footerText}>
        Professional duty allocation management
      </Text>
      <Text style={styles.footerVersion}>Version 1.1.1 · Local mode</Text>
    </View>

    {/* Administrator profile modal */}
    <Modal
      visible={adminModalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => setAdminModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalEyebrow}>
            DUTYDESKPRO ADMINISTRATION
          </Text>

          <Text style={styles.modalTitle}>Administrator Profile</Text>

          <Text style={styles.modalDescription}>
            View the registered administrator's details.
          </Text>

          {administrator ? (
            <View style={styles.adminDetails}>
              <View style={styles.adminDetailRow}>
                <Text style={styles.adminDetailLabel}>FULL NAME</Text>
                <Text style={styles.adminDetailValue}>
                  {administrator.first_name} {administrator.last_name}
                </Text>
              </View>

              <View style={styles.adminDetailRow}>
                <Text style={styles.adminDetailLabel}>RANK</Text>
                <Text style={styles.adminDetailValue}>
                  {administrator.rank}
                </Text>
              </View>

              <View style={styles.adminDetailRow}>
                <Text style={styles.adminDetailLabel}>SERVICE NUMBER</Text>
                <Text style={styles.adminDetailValue}>
                  {administrator.service_number}
                </Text>
              </View>

              <View style={styles.adminDetailRow}>
                <Text style={styles.adminDetailLabel}>PLATOON NUMBER</Text>
                <Text style={styles.adminDetailValue}>
                  {administrator.platoon_number}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={styles.modalDescription}>
              No administrator profile was found.
            </Text>
          )}

          <View style={styles.modalActions}>
            <Pressable
              style={[styles.modalButton, styles.closeButton]}
              onPress={() => setAdminModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </Pressable>

            {administrator && (
              <>
                <Pressable
                  style={[styles.modalButton, styles.purgeButton]}
                  onPress={() => {
                    setPurgeConfirmation('');
                    setPurgeModalVisible(true);
                  }}
                >
                  <Text style={styles.purgeButtonText}>Purge Database</Text>
                </Pressable>

                <Pressable
                  style={[styles.modalButton, styles.deleteButton]}
                  onPress={() => {
                    Alert.alert(
                      'Delete Administrator',
                      'Are you sure you want to delete this administrator registration? The linked officer will be deactivated, but historical duty records will be preserved. Registration will be required again the next time the app launches.',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            try {
                              await deleteAdministrator();
                              setAdministrator(null);
                              setAdminModalVisible(false);

                              Alert.alert(
                                'Administrator Deleted',
                                'The administrator registration has been deleted. The registration screen will appear the next time DutyDeskPro launches.',
                              );
                            } catch {
                              Alert.alert(
                                'Unable to Delete',
                                'The administrator could not be deleted. Please try again.',
                              );
                            }
                          },
                        },
                      ],
                    );
                  }}
                >
                  <Text style={styles.deleteButtonText}>
                    Delete Administrator
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>

    {/* Database purge confirmation modal */}
    <Modal
      visible={purgeModalVisible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!purging) {
          setPurgeModalVisible(false);
          setPurgeConfirmation('');
        }
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalEyebrow}>
            DUTYDESKPRO ADMINISTRATION
          </Text>

          <Text style={styles.modalTitle}>Purge Database</Text>

          <Text style={styles.purgeWarning}>
            WARNING: This action permanently deletes all operational records,
            including other officers, workplaces, duty rosters, assignments
            and leave/off records. Your administrator account and linked
            officer record will be preserved. This action cannot be undone.
          </Text>

          <Text style={styles.purgePrompt}>
            Enter the secret key shared by your service provider to perform
            this action.
          </Text>

          <TextInput
            style={styles.purgeInput}
            value={purgeConfirmation}
            onChangeText={setPurgeConfirmation}
            placeholder="Enter confirmation phrase"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!purging}
          />

          <View style={styles.modalActions}>
            <Pressable
              style={[
                styles.modalButton,
                styles.purgeConfirmButton,
                (purgeConfirmation.trim() !== 'PURGE' || purging) &&
                  styles.purgeConfirmButtonDisabled,
              ]}
              onPress={handlePurgeDatabase}
              disabled={purgeConfirmation.trim() !== 'PURGE' || purging}
            >
              <Text style={styles.purgeConfirmButtonText}>
                {purging ? 'Purging...' : 'Confirm Purge'}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.modalButton, styles.purgeCancelButton]}
              disabled={purging}
              onPress={() => {
                setPurgeModalVisible(false);
                setPurgeConfirmation('');
              }}
            >
              <Text style={styles.purgeCancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </ScrollView>
);
}
