import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';

import {
  getAllDutyRosters,
  getDutyRosterAssignments,
} from '../../database/repositories/dutyAllocationRepository';

import type { DutyRoster, DutyRosterAssignment } from '../../database/types';

import colors from '../../theme/colors';
import styles from './HistoryScreen.styles';

function formatDutyDate(date: string): string {
  const parts = date.split('-');

  if (parts.length !== 3) {
    return date;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function HistoryScreen() {
  const [rosters, setRosters] = useState<DutyRoster[]>([]);
  const [assignmentsByRoster, setAssignmentsByRoster] = useState<
    Record<number, DutyRosterAssignment[]>
  >({});

  const [expandedRosterId, setExpandedRosterId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingRosterId, setLoadingRosterId] = useState<number | null>(null);

  const loadRosters = useCallback(async () => {
    try {
      const savedRosters = await getAllDutyRosters();
      setRosters(savedRosters);
    } catch (error) {
      console.error('Unable to load duty history:', error);

      Alert.alert('Unable to load history', 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRosters();
  }, [loadRosters]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRosters();
    setRefreshing(false);
  };

  const handleToggleRoster = async (rosterId: number) => {
    if (expandedRosterId === rosterId) {
      setExpandedRosterId(null);
      return;
    }

    setExpandedRosterId(rosterId);

    // Reuse assignments already loaded for this roster.
    if (assignmentsByRoster[rosterId]) {
      return;
    }

    setLoadingRosterId(rosterId);

    try {
      const assignments = await getDutyRosterAssignments(rosterId);

      setAssignmentsByRoster(current => ({
        ...current,
        [rosterId]: assignments,
      }));
    } catch (error) {
      console.error('Unable to load roster assignments:', error);

      setExpandedRosterId(null);

      Alert.alert(
        'Unable to load roster details',
        'Please close this roster and try again.',
      );
    } finally {
      setLoadingRosterId(null);
    }
  };

  const renderRoster = ({ item }: { item: DutyRoster }) => {
    const expanded = expandedRosterId === item.id;
    const assignments = assignmentsByRoster[item.id] ?? [];

    const workplaceNames = Array.from(
      new Set(assignments.map(assignment => assignment.workplace_name)),
    );

    return (
      <View style={styles.rosterCard}>
        <Pressable
          style={styles.rosterHeader}
          onPress={() => handleToggleRoster(item.id)}
        >
          <View style={styles.rosterMainDetails}>
            <Text style={styles.rosterDate}>
              {formatDutyDate(item.duty_date)}
            </Text>

            <Text style={styles.rosterMainPlace}>
              Main Place: {item.main_place}
            </Text>

            {assignmentsByRoster[item.id] ? (
              <View style={styles.workplaceSummary}>
                <Text style={styles.workplaceSummaryLabel}>Workplaces:</Text>

                <Text style={styles.workplaceSummaryText}>
                  {workplaceNames.length > 0
                    ? workplaceNames.join(', ')
                    : 'No workplaces'}
                </Text>
              </View>
            ) : null}

            <Text style={styles.rosterSummary}>
              {item.shift_type === 'DAY' ? 'Day Duty' : 'Night Duty'}
              {'  •  '}
              {assignmentsByRoster[item.id] ? assignments.length : '—'} officers
            </Text>
          </View>

          <View style={styles.rosterHeaderRight}>
            <Text
              style={[
                styles.shiftBadge,
                item.shift_type === 'DAY' ? styles.dayBadge : styles.nightBadge,
              ]}
            >
              {item.shift_type}
            </Text>

            <Text style={styles.expandIcon}>{expanded ? '−' : '+'}</Text>
          </View>
        </Pressable>

        {expanded ? (
          <View style={styles.rosterDetails}>
            {loadingRosterId === item.id ? (
              <ActivityIndicator
                color={colors.primary}
                style={styles.detailsLoader}
              />
            ) : assignments.length === 0 ? (
              <Text style={styles.emptyDetails}>
                No officer assignments were found for this roster.
              </Text>
            ) : (
              workplaceNames.map(workplaceName => {
                const workplaceAssignments = assignments.filter(
                  assignment => assignment.workplace_name === workplaceName,
                );

                return (
                  <View key={workplaceName} style={styles.workplaceGroup}>
                    <Text style={styles.workplaceName}>{workplaceName}</Text>

                    {workplaceAssignments.map(assignment => (
                      <View key={assignment.id} style={styles.officerRow}>
                        <View style={styles.officerDetails}>
                          <Text style={styles.officerName}>
                            {assignment.officer_name}
                          </Text>

                          <Text style={styles.officerRank}>
                            {assignment.officer_rank}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })
            )}

            {item.notes ? (
              <View style={styles.notesContainer}>
                <Text style={styles.notesLabel}>Notes</Text>
                <Text style={styles.notesText}>{item.notes}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />

        <Text style={styles.loadingText}>Loading duty history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={rosters}
        keyExtractor={item => String(item.id)}
        renderItem={renderRoster}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.heading}>Duty History</Text>

            <Text style={styles.subtitle}>
              Review previously saved duty rosters and their officer
              allocations.
            </Text>

            <Text style={styles.totalCount}>
              {rosters.length} saved roster(s)
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No duty history yet</Text>

            <Text style={styles.emptyDescription}>
              Saved duty rosters will appear here.
            </Text>
          </View>
        }
      />
    </View>
  );
}
