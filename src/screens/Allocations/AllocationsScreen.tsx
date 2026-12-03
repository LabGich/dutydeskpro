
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
  DutyShiftInput,
  DutyAssignmentInput,
} from '../../database/types';

import type { Workplace } from '../../database/repositories/workplaceRepository';

import colors from '../../theme/colors';
import styles from './AllocationsScreen.styles';

type DraftShift = DutyShiftInput;

function getTodayDate(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isValidTime(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export default function AllocationsScreen() {
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);

  const [dutyDate, setDutyDate] = useState(getTodayDate());
  const [dateInput, setDateInput] = useState(getTodayDate());

  const [shifts, setShifts] = useState<DraftShift[]>([]);
  const [shiftName, setShiftName] = useState('');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [selectedShiftIndex, setSelectedShiftIndex] = useState<number | null>(
    null,
  );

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

  const hasDraft = shifts.length > 0 || assignments.length > 0;

  const resetDraft = () => {
    setShifts([]);
    setAssignments([]);
    setSelectedShiftIndex(null);
    setShiftName('');
    setShiftStart('');
    setShiftEnd('');
    setMainPlace('');
    setNotes('');
  };

  const loadData = useCallback(async () => {
    try {
      const [activeOfficers, activeWorkplaces] = await Promise.all([
        isValidDate(dutyDate)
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
        if (!isValidDate(dutyDate)) {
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

  const handleDateChange = (value: string) => {
    setDateInput(value);
  };

  const handleDateEndEditing = () => {
    const newDate = dateInput.trim();

    if (!isValidDate(newDate)) {
      Alert.alert(
        'Invalid date',
        'Please enter a valid date using YYYY-MM-DD format.',
      );
      setDateInput(dutyDate);
      return;
    }

    if (newDate === dutyDate) {
      return;
    }

    const applyDate = () => {
      resetDraft();
      setDutyDate(newDate);
      setDateInput(newDate);
    };

    if (hasDraft) {
      Alert.alert(
        'Change duty date?',
        'Changing the date will discard the shifts and assignments currently being prepared.',
        [
          {
            text: 'Keep current date',
            style: 'cancel',
            onPress: () => setDateInput(dutyDate),
          },
          {
            text: 'Change date',
            style: 'destructive',
            onPress: applyDate,
          },
        ],
      );
    } else {
      applyDate();
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await loadData();

      if (isValidDate(dutyDate)) {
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

  const selectedShift =
    selectedShiftIndex !== null ? shifts[selectedShiftIndex] : undefined;

  const handleAddShift = () => {
    const name = shiftName.trim();
    const start = shiftStart.trim();
    const end = shiftEnd.trim();

    if (!name) {
      Alert.alert('Missing shift name', 'Please enter a shift name.');
      return;
    }

    if (!isValidTime(start) || !isValidTime(end)) {
      Alert.alert(
        'Invalid shift time',
        'Enter both times using 24-hour HH:mm format, for example 06:00.',
      );
      return;
    }

    if (start === end) {
      Alert.alert(
        'Invalid shift duration',
        'The start and end times cannot be the same.',
      );
      return;
    }

    if (
      shifts.some(
        shift => shift.shift_name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      Alert.alert(
        'Duplicate shift',
        'A shift with this name already exists in this roster.',
      );
      return;
    }

    const newIndex = shifts.length;

    setShifts(current => [
      ...current,
      {
        shift_name: name,
        start_time: start,
        end_time: end,
      },
    ]);

    setSelectedShiftIndex(newIndex);
    setShiftName('');
    setShiftStart('');
    setShiftEnd('');
  };

  const handleRemoveShift = (index: number) => {
    const shift = shifts[index];

    const affectedAssignments = assignments.filter(
      assignment => assignment.shift_index === index,
    );

    const confirmRemoval = () => {
      setAssignments(current =>
        current
          .filter(assignment => assignment.shift_index !== index)
          .map(assignment => ({
            ...assignment,
            shift_index:
              assignment.shift_index > index
                ? assignment.shift_index - 1
                : assignment.shift_index,
          })),
      );

      setShifts(current => current.filter((_, itemIndex) => itemIndex !== index));

      setSelectedShiftIndex(current => {
        if (current === null) {
          return null;
        }

        if (current === index) {
          return shifts.length > 1
            ? Math.min(index, shifts.length - 2)
            : null;
        }

        return current > index ? current - 1 : current;
      });
    };

    if (affectedAssignments.length > 0) {
      Alert.alert(
        'Remove shift?',
        `Removing ${shift.shift_name} will also remove its ${affectedAssignments.length} officer assignment(s). Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove shift',
            style: 'destructive',
            onPress: confirmRemoval,
          },
        ],
      );
    } else {
      confirmRemoval();
    }
  };

  const toggleOfficer = (officerId: number) => {
    if (selectedShiftIndex === null || !selectedShift) {
      Alert.alert('Select a shift', 'Please select a shift before assigning officers.');
      return;
    }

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

    if (existingAssignment) {
      const officer = officers.find(item => item.id === officerId);

      if (
        existingAssignment.shift_index === selectedShiftIndex &&
        existingAssignment.workplace_id === selectedWorkplaceId
      ) {
        Alert.alert(
          'Already assigned',
          `${officer?.full_name ?? 'This officer'} is already assigned to this workplace and shift.`,
        );
        return;
      }

      const previousWorkplace = workplaces.find(
        item => item.id === existingAssignment.workplace_id,
      );

      const previousShift = shifts[existingAssignment.shift_index];

      Alert.alert(
        'Officer already assigned',
        `${officer?.full_name ?? 'This officer'} is already assigned to ${
          previousWorkplace?.name ?? 'another workplace'
        } during ${previousShift?.shift_name ?? 'another shift'}. Each officer can only be assigned once per date.`,
      );

      return;
    }

    if (officersAlreadyAssigned.includes(officerId)) {
      Alert.alert(
        'Already assigned today',
        'This officer already has an assignment on this date.',
      );
      return;
    }

    setAssignments(current => [
      ...current,
      {
        officer_id: officerId,
        workplace_id: selectedWorkplaceId,
        shift_index: selectedShiftIndex,
      },
    ]);
  };

  const removeAssignment = (officerId: number) => {
    setAssignments(current =>
      current.filter(item => item.officer_id !== officerId),
    );
  };

  const handleSaveRoster = () => {
    if (!isValidDate(dutyDate)) {
      Alert.alert('Invalid date', 'Please enter a valid duty date.');
      return;
    }

    if (shifts.length === 0) {
      Alert.alert('No shifts created', 'Please add at least one duty shift.');
      return;
    }

    if (!mainPlace.trim()) {
      Alert.alert('Missing information', 'Please enter the main place.');
      return;
    }

    if (assignments.length === 0) {
      Alert.alert(
        'No officers assigned',
        'Please assign at least one officer to a workplace and shift.',
      );
      return;
    }

    Alert.alert(
      'Save duty roster',
      `Save the duty roster for ${dutyDate} containing ${shifts.length} shift(s) and ${assignments.length} officer assignment(s)?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save roster',
          onPress: async () => {
            setSaving(true);

            try {
              const rosterId = await createDutyRoster({
                duty_date: dutyDate,
                main_place: mainPlace,
                notes,
                shifts,
                assignments,
              });

              resetDraft();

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
        Create a daily roster, define its shifts and assign available officers
        to their respective workplaces.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>1. Duty Date</Text>

        <Text style={styles.inputLabel}>Duty Date *</Text>

        <TextInput
          style={styles.input}
          value={dateInput}
          onChangeText={handleDateChange}
          onEndEditing={handleDateEndEditing}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textSecondary}
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.helperText}>
          Select the date first. Shifts created below will belong to this date.
        </Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>2. Create Duty Shifts</Text>

        <Text style={styles.sectionDescription}>
          Add all shifts required for this date. Overnight shifts are supported.
        </Text>

        <Text style={styles.inputLabel}>Shift Name *</Text>

        <TextInput
          style={styles.input}
          value={shiftName}
          onChangeText={setShiftName}
          placeholder="e.g. Morning Shift"
          placeholderTextColor={colors.textSecondary}
        />

        <View style={styles.timeInputRow}>
          <View style={styles.timeInputColumn}>
            <Text style={styles.inputLabel}>Start Time *</Text>
            <TextInput
              style={styles.input}
              value={shiftStart}
              onChangeText={setShiftStart}
              placeholder="06:00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </View>

          <View style={styles.timeInputColumn}>
            <Text style={styles.inputLabel}>End Time *</Text>
            <TextInput
              style={styles.input}
              value={shiftEnd}
              onChangeText={setShiftEnd}
              placeholder="14:00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </View>
        </View>

        <Text style={styles.helperText}>
          Use 24-hour time. For example, 18:00 to 06:00 represents an overnight
          shift ending the following morning.
        </Text>

        <Pressable style={styles.addShiftButton} onPress={handleAddShift}>
          <Text style={styles.addShiftButtonText}>+ Add Shift</Text>
        </Pressable>

        <View style={styles.shiftList}>
          {shifts.length === 0 ? (
            <Text style={styles.emptyText}>
              No shifts created yet. Add the first shift above.
            </Text>
          ) : (
            shifts.map((shift, index) => {
              const selected = selectedShiftIndex === index;
              const count = assignments.filter(
                item => item.shift_index === index,
              ).length;

              return (
                <View
                  key={`${shift.shift_name}-${index}`}
                  style={[
                    styles.shiftCard,
                    selected && styles.selectedShiftCard,
                  ]}
                >
                  <Pressable
                    style={styles.shiftCardDetails}
                    onPress={() => setSelectedShiftIndex(index)}
                  >
                    <Text
                      style={[
                        styles.shiftCardName,
                        selected && styles.selectedShiftText,
                      ]}
                    >
                      {shift.shift_name}
                    </Text>
                    <Text style={styles.shiftCardTime}>
                      {shift.start_time} – {shift.end_time}
                    </Text>
                    <Text style={styles.shiftCardCount}>
                      {count} officer(s) assigned
                    </Text>
                  </Pressable>

                  <View style={styles.shiftCardActions}>
                    <Pressable
                      style={styles.selectShiftButton}
                      onPress={() => setSelectedShiftIndex(index)}
                    >
                      <Text style={styles.selectShiftButtonText}>
                        {selected ? 'Selected' : 'Select'}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={styles.removeButton}
                      onPress={() => handleRemoveShift(index)}
                    >
                      <Text style={styles.removeButtonText}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>3. Duty Information</Text>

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
        <Text style={styles.sectionTitle}>4. Select Workplace</Text>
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
                    {savedCount + draftCount} assigned
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.officerSection}>
        <Text style={styles.sectionTitle}>5. Assign Officers</Text>

        <Text style={styles.sectionDescription}>
          Select a shift and workplace before assigning officers. An officer
          can only appear once across the entire daily roster.
        </Text>

        {selectedShift ? (
          <View style={styles.currentSelection}>
            <Text style={styles.currentSelectionLabel}>Selected Shift</Text>
            <Text style={styles.currentSelectionValue}>
              {selectedShift.shift_name} ({selectedShift.start_time} –{' '}
              {selectedShift.end_time})
            </Text>
          </View>
        ) : (
          <Text style={styles.emptyText}>
            Select a shift above before assigning officers.
          </Text>
        )}

        {selectedWorkplace ? (
          <View style={styles.currentSelection}>
            <Text style={styles.currentSelectionLabel}>Selected Workplace</Text>
            <Text style={styles.currentSelectionValue}>
              {selectedWorkplace.name}
            </Text>
          </View>
        ) : null}

        {officers.length === 0 ? (
          <Text style={styles.emptyText}>
            No available officers found. Register or mark officers Available
            first.
          </Text>
        ) : selectedShiftIndex === null ? null : !selectedWorkplace ? (
          <Text style={styles.emptyText}>Select a workplace first.</Text>
        ) : (
          officers.map(officer => {
            const assignment = assignments.find(
              item => item.officer_id === officer.id,
            );

            const isSelected =
              assignment?.shift_index === selectedShiftIndex &&
              assignment?.workplace_id === selectedWorkplaceId;

            const assignedElsewhere = Boolean(assignment) && !isSelected;

            const alreadyAssignedToday =
              officersAlreadyAssigned.includes(officer.id) && !assignment;

            const officerUnavailable =
              Boolean(assignment) || alreadyAssignedToday;

            const otherWorkplace = assignedElsewhere
              ? workplaces.find(item => item.id === assignment?.workplace_id)
              : null;

            const otherShift = assignedElsewhere
              ? shifts[assignment!.shift_index]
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
                    FN: {officer.force_number} {officer.rank}{' '}
                    {officer.full_name}
                  </Text>

                  {assignedElsewhere ? (
                    <Text style={styles.assignedElsewhereText}>
                      Assigned to {otherWorkplace?.name ?? 'another workplace'}{' '}
                      — {otherShift?.shift_name ?? 'another shift'}
                    </Text>
                  ) : alreadyAssignedToday ? (
                    <Text style={styles.assignedElsewhereText}>
                      Already assigned on this date
                    </Text>
                  ) : isSelected ? (
                    <Text style={styles.assignedElsewhereText}>
                      Already added to this shift and workplace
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
                    {isSelected ? '✓' : officerUnavailable ? '—' : '+'}
                  </Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      <View style={styles.previewCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>6. Roster Preview</Text>
          <Text style={styles.countText}>
            {assignments.length} Officers
          </Text>
        </View>

        {assignments.length === 0 ? (
          <Text style={styles.emptyText}>
            Assigned officers will appear here, grouped by shift and workplace.
          </Text>
        ) : (
          shifts.map((shift, shiftIndex) => {
            const shiftAssignments = assignments.filter(
              item => item.shift_index === shiftIndex,
            );

            if (shiftAssignments.length === 0) {
              return null;
            }

            return (
              <View key={`${shift.shift_name}-${shiftIndex}`}>
                <View style={styles.previewShiftHeader}>
                  <Text style={styles.previewShiftName}>
                    {shift.shift_name}
                  </Text>
                  <Text style={styles.previewShiftTime}>
                    {shift.start_time} – {shift.end_time}
                  </Text>
                </View>

                {workplaces
                  .filter(workplace =>
                    shiftAssignments.some(
                      item => item.workplace_id === workplace.id,
                    ),
                  )
                  .map(workplace => (
                    <View
                      key={workplace.id}
                      style={styles.previewWorkplace}
                    >
                      <Text style={styles.previewWorkplaceName}>
                        {workplace.name}
                      </Text>

                      {shiftAssignments
                        .filter(
                          item => item.workplace_id === workplace.id,
                        )
                        .map(assignment => {
                          const officer = officers.find(
                            item => item.id === assignment.officer_id,
                          );

                          if (!officer) {
                            return null;
                          }

                          return (
                            <View
                              key={officer.id}
                              style={styles.previewOfficer}
                            >
                              <View style={styles.previewOfficerDetails}>
                                <Text style={styles.previewOfficerName}>
                                  FN: {officer.force_number} {officer.rank}{' '}
                                  {officer.full_name}
                                </Text>
                              </View>

                              <Pressable
                                onPress={() => removeAssignment(officer.id)}
                                style={styles.removeButton}
                              >
                                <Text style={styles.removeButtonText}>
                                  Remove
                                </Text>
                              </Pressable>
                            </View>
                          );
                        })}
                    </View>
                  ))}
              </View>
            );
          })
        )}
      </View>

      <Pressable
        style={[
          styles.saveButton,
          (saving ||
            assignments.length === 0 ||
            shifts.length === 0) &&
            styles.disabledButton,
        ]}
        onPress={handleSaveRoster}
        disabled={saving || assignments.length === 0 || shifts.length === 0}
      >
        {saving ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.saveButtonText}>Save Daily Duty Roster</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
