import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getAvailableOfficers } from '../../database/repositories/officerRepository';

import { getAllWorkplaces } from '../../database/repositories/workplaceRepository';

import {
  createDutyRoster,
  getOfficerIdsAssignedOnDate,
  getWorkplaceAssignmentCounts,
} from '../../database/repositories/dutyAllocationRepository';

import type {
  Officer,
  DutyShift,
  DutyAssignmentInput,
} from '../../database/types';

import type { Workplace } from '../../database/repositories/workplaceRepository';

import colors from '../../theme/colors';
import styles from './AllocationsScreen.styles';

function getTodayDate(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function AllocationsScreen() {
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);

  const [dutyDate, setDutyDate] = useState(getTodayDate());
  const [shiftType, setShiftType] = useState<DutyShift>('DAY');
  const [mainPlace, setMainPlace] = useState('');
  const [notes, setNotes] = useState('');

  const [selectedWorkplaceId, setSelectedWorkplaceId] = useState<number | null>(
    null,
  );

  const [assignments, setAssignments] = useState<DutyAssignmentInput[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [officersAlreadyAssigned, setOfficersAlreadyAssigned] = useState<
    number[]
  >([]);

  const [savedWorkplaceCounts, setSavedWorkplaceCounts] = useState<
    Record<number, number>
  >({});

  const loadData = useCallback(async () => {
    try {
      const [activeOfficers, activeWorkplaces] = await Promise.all([
        /^\d{4}-\d{2}-\d{2}$/.test(dutyDate)
          ? getAvailableOfficers(dutyDate)
          : Promise.resolve([]),
        getAllWorkplaces(),
      ]);

      setOfficers(activeOfficers);
      setWorkplaces(activeWorkplaces);

      setSelectedWorkplaceId(current =>
        current && activeWorkplaces.some(item => item.id === current)
          ? current
          : activeWorkplaces[0]?.id ?? null,
      );
    } catch (error) {
      console.error('Unable to load allocation data:', error);

      Alert.alert('Unable to load data', 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, [dutyDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadDailyAllocationInfo = async () => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dutyDate)) {
          setOfficersAlreadyAssigned([]);
          setSavedWorkplaceCounts({});
          return;
        }

        try {
          const [officerIds, workplaceCounts] = await Promise.all([
            getOfficerIdsAssignedOnDate(dutyDate),
            getWorkplaceAssignmentCounts(dutyDate),
          ]);

          if (active) {
            setOfficersAlreadyAssigned(officerIds);
            setSavedWorkplaceCounts(workplaceCounts);
          }
        } catch (error) {
          console.error('Unable to load daily allocation information:', error);

          if (active) {
            Alert.alert('Unable to refresh allocations', 'Please try again.');
          }
        }
      };

      loadDailyAllocationInfo();

      return () => {
        active = false;
      };
    }, [dutyDate]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await loadData();

      if (/^\d{4}-\d{2}-\d{2}$/.test(dutyDate)) {
        const [officerIds, workplaceCounts] = await Promise.all([
          getOfficerIdsAssignedOnDate(dutyDate),
          getWorkplaceAssignmentCounts(dutyDate),
        ]);

        setOfficersAlreadyAssigned(officerIds);
        setSavedWorkplaceCounts(workplaceCounts);
      }
    } catch (error) {
      console.error('Unable to refresh allocations:', error);

      Alert.alert(
        'Refresh failed',
        'Unable to refresh duty allocations. Please try again.',
      );
    } finally {
      setRefreshing(false);
    }
  };

  const selectedWorkplace = workplaces.find(
    item => item.id === selectedWorkplaceId,
  );

  const toggleOfficer = (officerId: number) => {
    if (!selectedWorkplaceId) {
      Alert.alert(
        'Select a workplace',
        'Please select a workplace before adding officers.',
      );
      return;
    }

    const existingAssignment = assignments.find(
      item => item.officer_id === officerId,
    );

    // An officer already assigned cannot be added again.
    if (existingAssignment) {
      const officer = officers.find(item => item.id === officerId);

      if (existingAssignment.workplace_id === selectedWorkplaceId) {
        Alert.alert(
          'Already assigned',
          `${
            officer?.full_name ?? 'This officer'
          } is already assigned to this workplace.`,
        );
        return;
      }

      const previousWorkplace = workplaces.find(
        item => item.id === existingAssignment.workplace_id,
      );

      Alert.alert(
        'Officer already assigned',
        `${officer?.full_name ?? 'This officer'} is already assigned to ${
          previousWorkplace?.name ?? 'another workplace'
        }. Remove that assignment first before selecting another workplace.`,
      );

      return;
    }

    // Add the new officer without changing existing assignments.
    setAssignments(current => [
      ...current,
      {
        officer_id: officerId,
        workplace_id: selectedWorkplaceId,
      },
    ]);
  };

  const removeAssignment = (officerId: number) => {
    setAssignments(current =>
      current.filter(item => item.officer_id !== officerId),
    );
  };

  const handleSaveRoster = async () => {
    if (!dutyDate.trim()) {
      Alert.alert('Missing information', 'Please enter the duty date.');
      return;
    }

    if (!mainPlace.trim()) {
      Alert.alert('Missing information', 'Please enter the main place.');
      return;
    }

    if (assignments.length === 0) {
      Alert.alert(
        'No officers assigned',
        'Please assign at least one officer to a workplace.',
      );
      return;
    }

    Alert.alert(
      'Save duty roster',
      `Save the ${shiftType} duty roster for ${dutyDate} with ${assignments.length} officer(s)?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Save roster',
          onPress: async () => {
            setSaving(true);

            try {
              const rosterId = await createDutyRoster({
                duty_date: dutyDate,
                shift_type: shiftType,
                main_place: mainPlace,
                notes,
                assignments,
              });

              setAssignments([]);
              setNotes('');

              const [updatedAssignedOfficers, updatedWorkplaceCounts] =
                await Promise.all([
                  getOfficerIdsAssignedOnDate(dutyDate),
                  getWorkplaceAssignmentCounts(dutyDate),
                ]);

              setOfficersAlreadyAssigned(updatedAssignedOfficers);
              setSavedWorkplaceCounts(updatedWorkplaceCounts);

              Alert.alert(
                'Roster saved',
                `Duty roster #${rosterId} was saved successfully.`,
              );
            } catch (error) {
              console.error('Duty roster creation failed:', error);

              Alert.alert(
                'Unable to save roster',
                error instanceof Error
                  ? error.message
                  : 'Something went wrong. Please try again.',
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const getAssignmentCount = (workplaceId: number) =>
    assignments.filter(item => item.workplace_id === workplaceId).length;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Preparing duty allocations...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          colors={[colors.primary]}
        />
      }
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Duty Allocations</Text>

      <Text style={styles.subtitle}>
        Create a duty roster and assign officers to their respective workplaces.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Duty Information</Text>

        <Text style={styles.inputLabel}>Duty Date *</Text>

        <TextInput
          style={styles.input}
          value={dutyDate}
          onChangeText={value => {
            setDutyDate(value);
            if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
              setAssignments([]);
            }
          }}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.inputLabel}>Duty Shift *</Text>

        <View style={styles.shiftContainer}>
          <Pressable
            style={[
              styles.shiftButton,
              shiftType === 'DAY' && styles.selectedShiftButton,
            ]}
            onPress={() => setShiftType('DAY')}
          >
            <Text
              style={[
                styles.shiftText,
                shiftType === 'DAY' && styles.selectedShiftText,
              ]}
            >
              Day Duty
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.shiftButton,
              shiftType === 'NIGHT' && styles.selectedShiftButton,
            ]}
            onPress={() => setShiftType('NIGHT')}
          >
            <Text
              style={[
                styles.shiftText,
                shiftType === 'NIGHT' && styles.selectedShiftText,
              ]}
            >
              Night Duty
            </Text>
          </Pressable>
        </View>

        <Text style={styles.inputLabel}>Main Place *</Text>

        <TextInput
          style={styles.input}
          value={mainPlace}
          onChangeText={setMainPlace}
          placeholder="Enter the main place"
          placeholderTextColor={colors.textSecondary}
        />

        <Text style={styles.inputLabel}>Notes (Optional)</Text>

        <TextInput
          style={[styles.input, styles.notesInput]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Additional duty information"
          placeholderTextColor={colors.textSecondary}
          multiline
          textAlignVertical="top"
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Select Workplace</Text>
        <Text style={styles.countText}>{workplaces.length} Available</Text>
      </View>

      {workplaces.length === 0 ? (
        <Text style={styles.emptyText}>
          No active workplaces available. Register a workplace first.
        </Text>
      ) : (
        <View style={styles.workplaceList}>
          {workplaces.map(workplace => {
            const selected = workplace.id === selectedWorkplaceId;
            const savedCount = savedWorkplaceCounts[workplace.id] ?? 0;
            const draftCount = getAssignmentCount(workplace.id);
            const count = savedCount + draftCount;

            return (
              <Pressable
                key={workplace.id}
                style={[
                  styles.workplaceOption,
                  selected && styles.selectedWorkplace,
                ]}
                onPress={() => setSelectedWorkplaceId(workplace.id)}
              >
                <View style={styles.workplaceOptionDetails}>
                  <Text
                    style={[
                      styles.workplaceOptionName,
                      selected && styles.selectedWorkplaceText,
                    ]}
                  >
                    {workplace.name}
                  </Text>

                  {workplace.description ? (
                    <Text style={styles.workplaceDescription}>
                      {workplace.description}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.workplaceCount}>
                  <Text
                    style={[
                      styles.workplaceCountText,
                      selected && styles.selectedWorkplaceText,
                    ]}
                  >
                    {count} assigned
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.officerSection}>
        <Text style={styles.sectionTitle}>
          {selectedWorkplace
            ? `Assign Officers — ${selectedWorkplace.name}`
            : 'Assign Officers'}
        </Text>

        <Text style={styles.sectionDescription}>
          Select officers to assign to the selected workplace. Multiple officers
          can share one workplace.
        </Text>

        {officers.length === 0 ? (
          <Text style={styles.emptyText}>
            No active officers available. Register officers first.
          </Text>
        ) : !selectedWorkplace ? (
          <Text style={styles.emptyText}>
            Register and select a workplace first.
          </Text>
        ) : (
          officers.map(officer => {
            const assignment = assignments.find(
              item => item.officer_id === officer.id,
            );

            const isSelected = assignment?.workplace_id === selectedWorkplaceId;

            const assignedElsewhere = Boolean(assignment) && !isSelected;

            const alreadyAssignedToday =
              officersAlreadyAssigned.includes(officer.id) && !assignment;

            const officerUnavailable =
              Boolean(assignment) || alreadyAssignedToday;

            const otherWorkplace = assignedElsewhere
              ? workplaces.find(item => item.id === assignment?.workplace_id)
              : null;

            return (
              <Pressable
                key={officer.id}
                style={[
                  styles.officerOption,
                  isSelected && styles.selectedOfficer,
                  officerUnavailable && styles.disabledOfficer,
                ]}
                onPress={() => toggleOfficer(officer.id)}
                disabled={officerUnavailable}
              >
                <View style={styles.officerOptionDetails}>
                  <Text style={styles.officerOptionName}>
                    {officer.full_name}
                  </Text>

                  <Text style={styles.officerOptionRank}>{officer.rank}</Text>

                  {assignedElsewhere ? (
                    <Text style={styles.assignedElsewhereText}>
                      Assigned to {otherWorkplace?.name ?? 'another workplace'}
                    </Text>
                  ) : alreadyAssignedToday ? (
                    <Text style={styles.assignedElsewhereText}>
                      Already assigned on this date
                    </Text>
                  ) : isSelected ? (
                    <Text style={styles.assignedElsewhereText}>
                      Already added to this workplace
                    </Text>
                  ) : null}
                </View>

                <View
                  style={[
                    styles.selectionIndicator,
                    isSelected && styles.selectedIndicator,
                  ]}
                >
                  <Text
                    style={[
                      styles.selectionIndicatorText,
                      isSelected && styles.selectedIndicatorText,
                    ]}
                  >
                    {isSelected ? '✓' : assignedElsewhere ? '—' : '+'}
                  </Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      <View style={styles.previewCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Roster Preview</Text>
          <Text style={styles.countText}>{assignments.length} Officers</Text>
        </View>

        {assignments.length === 0 ? (
          <Text style={styles.emptyText}>
            Assigned officers will appear here.
          </Text>
        ) : (
          workplaces
            .filter(workplace =>
              assignments.some(item => item.workplace_id === workplace.id),
            )
            .map(workplace => (
              <View key={workplace.id} style={styles.previewWorkplace}>
                <Text style={styles.previewWorkplaceName}>
                  {workplace.name}
                </Text>

                {assignments
                  .filter(item => item.workplace_id === workplace.id)
                  .map(assignment => {
                    const officer = officers.find(
                      item => item.id === assignment.officer_id,
                    );

                    if (!officer) {
                      return null;
                    }

                    return (
                      <View key={officer.id} style={styles.previewOfficer}>
                        <View style={styles.previewOfficerDetails}>
                          <Text style={styles.previewOfficerName}>
                            {officer.full_name}
                          </Text>
                          <Text style={styles.previewOfficerRank}>
                            {officer.rank}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => removeAssignment(officer.id)}
                          style={styles.removeButton}
                        >
                          <Text style={styles.removeButtonText}>Remove</Text>
                        </Pressable>
                      </View>
                    );
                  })}
              </View>
            ))
        )}
      </View>

      <Pressable
        style={[
          styles.saveButton,
          (saving || assignments.length === 0) && styles.disabledButton,
        ]}
        onPress={handleSaveRoster}
        disabled={saving || assignments.length === 0}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.saveButtonText}>Save Duty Roster</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
