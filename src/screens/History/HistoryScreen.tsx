import { useCallback, useEffect, useState, useRef } from 'react';
import ViewShot from 'react-native-view-shot';
import { saveRosterImage } from '../../services/storageService';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { RouteProp } from '@react-navigation/native';
import type { RootTabParamList } from '../../navigation/navigation.types';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  deleteDutyRoster,
  getAllDutyRosters,
  getDutyRosterAssignments,
  getOfficerIdsAssignedOnDate,
  updateDutyRoster,
} from '../../database/repositories/dutyAllocationRepository';

import {
  getAllOfficers,
  getAvailableOfficers,
  getAdministrator,
} from '../../database/repositories/officerRepository';
import { getAllWorkplaces } from '../../database/repositories/workplaceRepository';

import type {
  CreateDutyRosterInput,
  DutyRoster,
  DutyRosterAssignment,
  DutyAssignmentInput,
  DutyShift,
  Officer,
} from '../../database/types';

import type { Workplace } from '../../database/repositories/workplaceRepository';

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
  const navigation =
    useNavigation<BottomTabNavigationProp<RootTabParamList, 'History'>>();

  const route = useRoute<RouteProp<RootTabParamList, 'History'>>();
  const [rosters, setRosters] = useState<DutyRoster[]>([]);

  const [assignmentsByRoster, setAssignmentsByRoster] = useState<
    Record<number, DutyRosterAssignment[]>
  >({});

  const [expandedRosterId, setExpandedRosterId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingRosterId, setLoadingRosterId] = useState<number | null>(null);

  // Editing state
  const [editingRosterId, setEditingRosterId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [editDate, setEditDate] = useState('');
  const [editShift, setEditShift] = useState<DutyShift>('DAY');
  const [editMainPlace, setEditMainPlace] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const [officers, setOfficers] = useState<Officer[]>([]);
  const [workplaces, setWorkplaces] = useState<Workplace[]>([]);

  const [selectedWorkplaceId, setSelectedWorkplaceId] = useState<number | null>(
    null,
  );

  const [editAssignments, setEditAssignments] = useState<DutyAssignmentInput[]>(
    [],
  );

  const [unavailableOfficerIds, setUnavailableOfficerIds] = useState<number[]>(
    [],
  );

  const [absentOfficerIds, setAbsentOfficerIds] = useState<number[]>([]);

  const [exportingRosterId, setExportingRosterId] = useState<number | null>(
    null,
  );

  const [exportRoster, setExportRoster] = useState<DutyRoster | null>(null);

  const [exportAssignments, setExportAssignments] = useState<
    DutyRosterAssignment[]
  >([]);

  const [exportAdministrator, setExportAdministrator] = useState<{
    full_name: string;
    rank: string;
    platoon_number: string;
  } | null>(null);

  const rosterViewShotRef = useRef<any>(null);
  const exportLayoutReadyRef = useRef<((height: number) => void) | null>(null);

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
      setEditingRosterId(null);
      return;
    }

    setExpandedRosterId(rosterId);
    setEditingRosterId(null);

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

  useEffect(() => {
    const requestedRosterId = route.params?.rosterId;

    if (requestedRosterId == null || loading) {
      return;
    }

    const rosterExists = rosters.some(
      roster => roster.id === requestedRosterId,
    );

    if (rosterExists) {
      void handleToggleRoster(requestedRosterId);
    } else {
      Alert.alert(
        'Roster not found',
        'The selected duty roster could not be found in history.',
      );
    }

    // Clear the parameter so ordinary visits to History
    // do not repeatedly reopen the previously selected roster.
    navigation.setParams({ rosterId: undefined });
  }, [route.params?.rosterId, rosters, loading]);

  const refreshUnavailableOfficers = async (date: string, rosterId: number) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setUnavailableOfficerIds([]);
      setAbsentOfficerIds([]);
      return;
    }

    try {
      const [assignedIds, activeOfficers, availableOfficers] =
        await Promise.all([
          getOfficerIdsAssignedOnDate(date, rosterId),
          getAllOfficers(),
          getAvailableOfficers(date),
        ]);

      const availableIds = new Set(
        availableOfficers.map(officer => officer.id),
      );

      const absentIds = activeOfficers
        .filter(officer => !availableIds.has(officer.id))
        .map(officer => officer.id);

      setUnavailableOfficerIds(assignedIds);
      setAbsentOfficerIds(absentIds);
    } catch (error) {
      console.error('Unable to check officer availability:', error);

      Alert.alert(
        'Unable to check availability',
        'Please try changing the date again.',
      );
    }
  };

  const handleEditRoster = async (roster: DutyRoster) => {
    try {
      const [activeOfficers, activeWorkplaces, assignments] = await Promise.all(
        [
          getAllOfficers(),
          getAllWorkplaces(),
          getDutyRosterAssignments(roster.id),
        ],
      );

      setOfficers(activeOfficers);
      setWorkplaces(activeWorkplaces);

      setEditDate(roster.duty_date);
      setEditShift(roster.shift_type);
      setEditMainPlace(roster.main_place);
      setEditNotes(roster.notes ?? '');

      setEditAssignments(
        assignments.map(assignment => ({
          officer_id: assignment.officer_id,
          workplace_id: assignment.workplace_id,
        })),
      );

      setSelectedWorkplaceId(activeWorkplaces[0]?.id ?? null);

      setAssignmentsByRoster(current => ({
        ...current,
        [roster.id]: assignments,
      }));

      setEditingRosterId(roster.id);

      await refreshUnavailableOfficers(roster.duty_date, roster.id);
    } catch (error) {
      console.error('Unable to prepare roster for editing:', error);

      Alert.alert(
        'Unable to edit roster',
        'Please refresh the history and try again.',
      );
    }
  };

  const handleEditDateChange = async (date: string) => {
    setEditDate(date);

    if (editingRosterId !== null) {
      await refreshUnavailableOfficers(date, editingRosterId);
    }
  };

  const handleAddOfficer = (officerId: number) => {
    if (selectedWorkplaceId === null) {
      Alert.alert('Select a workplace', 'Choose a workplace first.');
      return;
    }

    if (unavailableOfficerIds.includes(officerId)) {
      Alert.alert(
        'Officer unavailable',
        'This officer is already assigned to another roster on this date.',
      );
      return;
    }

    if (absentOfficerIds.includes(officerId)) {
      Alert.alert(
        'Officer unavailable',
        'This officer is on leave or off on the selected duty date.',
      );
      return;
    }

    if (editAssignments.some(item => item.officer_id === officerId)) {
      return;
    }

    setEditAssignments(current => [
      ...current,
      {
        officer_id: officerId,
        workplace_id: selectedWorkplaceId,
      },
    ]);
  };

  const handleRemoveAssignment = (officerId: number) => {
    setEditAssignments(current =>
      current.filter(item => item.officer_id !== officerId),
    );
  };

  const handleChangeAssignmentWorkplace = (
    officerId: number,
    workplaceId: number,
  ) => {
    setEditAssignments(current =>
      current.map(item =>
        item.officer_id === officerId
          ? { ...item, workplace_id: workplaceId }
          : item,
      ),
    );
  };

  const handleSaveEdit = async () => {
    if (editingRosterId === null || saving) {
      return;
    }

    if (!editDate.trim() || !editMainPlace.trim()) {
      Alert.alert(
        'Missing information',
        'Please enter the duty date and main place.',
      );
      return;
    }

    const conflictingAssignment = editAssignments.some(assignment =>
      unavailableOfficerIds.includes(assignment.officer_id),
    );

    if (conflictingAssignment) {
      Alert.alert(
        'Officer already assigned',
        'One or more selected officers are assigned to another roster on this date. Remove those assignments or change the date.',
      );
      return;
    }

    setSaving(true);

    const input: CreateDutyRosterInput = {
      duty_date: editDate.trim(),
      shift_type: editShift,
      main_place: editMainPlace.trim(),
      notes: editNotes.trim(),
      assignments: editAssignments,
    };

    try {
      await updateDutyRoster(editingRosterId, input);

      const [updatedRosters, updatedAssignments] = await Promise.all([
        getAllDutyRosters(),
        getDutyRosterAssignments(editingRosterId),
      ]);

      setRosters(updatedRosters);

      setAssignmentsByRoster(current => ({
        ...current,
        [editingRosterId]: updatedAssignments,
      }));

      setEditingRosterId(null);

      Alert.alert(
        'Roster updated',
        'The duty roster was updated successfully.',
      );
    } catch (error) {
      console.error('Unable to update duty roster:', error);

      Alert.alert(
        'Unable to update roster',
        error instanceof Error
          ? error.message
          : 'Please check the roster details and try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingRosterId(null);
  };

  const handleDeleteRoster = (roster: DutyRoster) => {
    Alert.alert(
      'Delete duty roster?',
      `Are you sure you want to delete the roster for ${formatDutyDate(
        roster.duty_date,
      )}?\n\nIts officer assignments will also be removed. Officer and workplace records will remain intact.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDutyRoster(roster.id);

              setRosters(current =>
                current.filter(item => item.id !== roster.id),
              );

              setAssignmentsByRoster(current => {
                const updated = { ...current };
                delete updated[roster.id];
                return updated;
              });

              if (expandedRosterId === roster.id) {
                setExpandedRosterId(null);
              }

              if (editingRosterId === roster.id) {
                setEditingRosterId(null);
              }

              Alert.alert(
                'Roster deleted',
                'The duty roster was deleted successfully.',
              );
            } catch (error) {
              console.error('Unable to delete duty roster:', error);

              Alert.alert(
                'Unable to delete roster',
                error instanceof Error ? error.message : 'Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  const handleExportRoster = async (roster: DutyRoster) => {
    if (exportingRosterId !== null) {
      return;
    }

    setExportingRosterId(roster.id);

    try {
      const assignments =
        assignmentsByRoster[roster.id] ??
        (await getDutyRosterAssignments(roster.id));

      const administrator = await getAdministrator();

      if (!administrator) {
        throw new Error(
          'Administrator details are unavailable. Please register an administrator before exporting.',
        );
      }

      setExportAdministrator({
        full_name: `${administrator.first_name} ${administrator.last_name}`,
        rank: administrator.rank,
        platoon_number: administrator.platoon_number,
      });

      setAssignmentsByRoster(current => ({
        ...current,
        [roster.id]: assignments,
      }));

      setExportAssignments(assignments);

      // Wait until the complete export layout has been measured.
      const contentHeight = await new Promise<number>(resolve => {
        exportLayoutReadyRef.current = resolve;
        setExportRoster(roster);
      });

      if (contentHeight <= 0) {
        throw new Error('Unable to measure the roster image.');
      }

      // Allow the measured layout to finish rendering.
      await new Promise<void>(resolve => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      const imageUri = await rosterViewShotRef.current?.capture();

      if (!imageUri) {
        throw new Error('Unable to generate the roster image.');
      }

      const fileName = `DutyDeskPro_${roster.duty_date}_${roster.shift_type}_${roster.id}`;

      const savedFileName = await saveRosterImage(imageUri, fileName);

      Alert.alert(
        'Roster exported',
        `${savedFileName} has been saved to Documents/DutyDeskPro/Rosters.`,
      );
    } catch (error) {
      console.error('Unable to export roster:', error);

      Alert.alert(
        'Export unsuccessful',
        error instanceof Error
          ? error.message
          : 'Unable to export this roster. Please try again.',
      );
    } finally {
      exportLayoutReadyRef.current = null;
      setExportRoster(null);
      setExportAdministrator(null);
      setExportAssignments([]);
      setExportingRosterId(null);
    }
  };

  const renderEditForm = (rosterId: number) => {
    const selectedOfficerIds = editAssignments.map(
      assignment => assignment.officer_id,
    );

    const inactiveOrMissingAssignment = editAssignments.some(
      assignment =>
        !officers.some(officer => officer.id === assignment.officer_id) ||
        !workplaces.some(workplace => workplace.id === assignment.workplace_id),
    );

    return (
      <View style={styles.editForm}>
        <Text style={styles.editFormTitle}>Edit Duty Roster</Text>

        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Duty Date (YYYY-MM-DD)</Text>

          <TextInput
            style={styles.textInput}
            value={editDate}
            onChangeText={handleEditDateChange}
            placeholder="2026-11-27"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Shift</Text>

          <View style={styles.selectorRow}>
            {(['DAY', 'NIGHT'] as DutyShift[]).map(shift => (
              <Pressable
                key={shift}
                style={[
                  styles.selectorButton,
                  editShift === shift && styles.selectorButtonActive,
                ]}
                onPress={() => setEditShift(shift)}
              >
                <Text
                  style={[
                    styles.selectorButtonText,
                    editShift === shift && styles.selectorButtonTextActive,
                  ]}
                >
                  {shift === 'DAY' ? 'Day Duty' : 'Night Duty'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Main Place</Text>

          <TextInput
            style={styles.textInput}
            value={editMainPlace}
            onChangeText={setEditMainPlace}
            placeholder="Enter main place"
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.fieldLabel}>Notes</Text>

          <TextInput
            style={[styles.textInput, styles.textArea]}
            value={editNotes}
            onChangeText={setEditNotes}
            placeholder="Optional notes"
            placeholderTextColor={colors.textSecondary}
            multiline
          />
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.sectionLabel}>Choose Workplace</Text>

          {workplaces.length === 0 ? (
            <Text style={styles.emptyDetails}>
              No active workplaces are available.
            </Text>
          ) : (
            <View style={styles.optionList}>
              {workplaces.map(workplace => (
                <Pressable
                  key={workplace.id}
                  style={[
                    styles.optionButton,
                    selectedWorkplaceId === workplace.id &&
                      styles.optionButtonActive,
                  ]}
                  onPress={() => setSelectedWorkplaceId(workplace.id)}
                >
                  <Text
                    style={[
                      styles.optionTitle,
                      selectedWorkplaceId === workplace.id &&
                        styles.optionTitleActive,
                    ]}
                  >
                    {workplace.name}
                  </Text>

                  {workplace.description ? (
                    <Text style={styles.optionSubtitle}>
                      {workplace.description}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.fieldContainer}>
          <Text style={styles.sectionLabel}>Add Active Officers</Text>

          {officers.length === 0 ? (
            <Text style={styles.emptyDetails}>
              No active officers are available.
            </Text>
          ) : (
            <View style={styles.optionList}>
              {officers.map(officer => {
                const alreadyAdded = selectedOfficerIds.includes(officer.id);
                const assignedElsewhere = unavailableOfficerIds.includes(
                  officer.id,
                );
                const onLeaveOrOff = absentOfficerIds.includes(officer.id);
                const unavailable = assignedElsewhere || onLeaveOrOff;

                return (
                  <Pressable
                    key={officer.id}
                    style={[
                      styles.optionButton,
                      alreadyAdded && styles.optionButtonActive,
                      unavailable && styles.unavailableOption,
                    ]}
                    disabled={alreadyAdded || unavailable}
                    onPress={() => handleAddOfficer(officer.id)}
                  >
                    <Text
                      style={[
                        styles.optionTitle,
                        alreadyAdded && styles.optionTitleActive,
                      ]}
                    >
                      {officer.full_name}
                    </Text>

                    <Text style={styles.optionSubtitle}>
                      {officer.rank}
                      {'  •  '}
                      {alreadyAdded
                        ? 'Already added'
                        : assignedElsewhere
                        ? 'Already assigned on this date'
                        : onLeaveOrOff
                        ? 'On leave/off'
                        : 'Tap to add'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.selectedAssignments}>
          <Text style={styles.sectionLabel}>
            Current Assignments ({editAssignments.length})
          </Text>

          {editAssignments.length === 0 ? (
            <Text style={styles.emptyDetails}>
              No officers assigned to this roster.
            </Text>
          ) : (
            editAssignments.map(assignment => {
              const officer = officers.find(
                item => item.id === assignment.officer_id,
              );

              const workplace = workplaces.find(
                item => item.id === assignment.workplace_id,
              );

              const conflicting = unavailableOfficerIds.includes(
                assignment.officer_id,
              );

              return (
                <View
                  key={assignment.officer_id}
                  style={styles.selectedAssignmentRow}
                >
                  <View style={styles.selectedAssignmentDetails}>
                    <Text style={styles.optionTitle}>
                      {officer?.full_name ?? 'Inactive or unavailable officer'}
                    </Text>

                    <Text style={styles.optionSubtitle}>
                      {workplace?.name ?? 'Inactive or unavailable workplace'}
                    </Text>

                    {conflicting ? (
                      <Text style={{ color: colors.danger, fontSize: 11 }}>
                        Assigned to another roster on this date
                      </Text>
                    ) : null}

                    {officer && workplace ? (
                      <Text
                        style={styles.optionSubtitle}
                        onPress={() => {
                          // Workplace changes are available below.
                        }}
                      >
                        Change workplace using the options below.
                      </Text>
                    ) : null}
                  </View>

                  <Pressable
                    style={styles.removeButton}
                    onPress={() =>
                      handleRemoveAssignment(assignment.officer_id)
                    }
                  >
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        {editAssignments.length > 0 && workplaces.length > 0 ? (
          <View style={styles.fieldContainer}>
            <Text style={styles.sectionLabel}>Change Assigned Workplaces</Text>

            {editAssignments.map(assignment => {
              const officer = officers.find(
                item => item.id === assignment.officer_id,
              );

              return (
                <View
                  key={`workplace-${assignment.officer_id}`}
                  style={{ marginBottom: 12 }}
                >
                  <Text style={styles.optionTitle}>
                    {officer?.full_name ?? 'Unavailable officer'}
                  </Text>

                  <View style={styles.selectorRow}>
                    {workplaces.map(workplace => (
                      <Pressable
                        key={workplace.id}
                        style={[
                          styles.selectorButton,
                          assignment.workplace_id === workplace.id &&
                            styles.selectorButtonActive,
                        ]}
                        onPress={() =>
                          handleChangeAssignmentWorkplace(
                            assignment.officer_id,
                            workplace.id,
                          )
                        }
                      >
                        <Text
                          style={[
                            styles.selectorButtonText,
                            assignment.workplace_id === workplace.id &&
                              styles.selectorButtonTextActive,
                          ]}
                        >
                          {workplace.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {inactiveOrMissingAssignment ? (
          <Text style={{ color: colors.warning, fontSize: 12, marginTop: 8 }}>
            Some existing assignments refer to inactive officers or workplaces.
            Remove those assignments before saving.
          </Text>
        ) : null}

        <View style={styles.formButtonRow}>
          <Pressable
            style={[styles.formButton, styles.cancelButton]}
            onPress={handleCancelEdit}
            disabled={saving}
          >
            <Text style={[styles.formButtonText, styles.cancelButtonText]}>
              Cancel
            </Text>
          </Pressable>

          <Pressable
            style={[styles.formButton, styles.saveButton]}
            onPress={handleSaveEdit}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.formButtonText}>Save Changes</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  const renderRoster = ({ item }: { item: DutyRoster }) => {
    const expanded = expandedRosterId === item.id;
    const assignments = assignmentsByRoster[item.id] ?? [];

    const workplaceNames = Array.from(
      new Set(assignments.map(assignment => assignment.workplace_name)),
    );

    const editing = editingRosterId === item.id;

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
          <>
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

              {!editing ? (
                <View style={styles.actionRow}>
                  <Pressable
                    style={[styles.actionButton, styles.editButton]}
                    onPress={() => handleEditRoster(item)}
                  >
                    <Text style={styles.actionButtonText}>Edit Roster</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.actionButton, styles.exportButton]}
                    onPress={() => handleExportRoster(item)}
                    disabled={exportingRosterId !== null}
                  >
                    {exportingRosterId === item.id ? (
                      <ActivityIndicator color={colors.white} size="small" />
                    ) : (
                      <Text style={styles.actionButtonText}>Export PNG</Text>
                    )}
                  </Pressable>

                  <Pressable
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDeleteRoster(item)}
                  >
                    <Text style={styles.actionButtonText}>Delete Roster</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {editing ? renderEditForm(item.id) : null}
          </>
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
      {exportRoster ? (
        <View pointerEvents="none" style={styles.exportCaptureContainer}>
          <ViewShot
            ref={rosterViewShotRef}
            style={styles.exportViewShot}
            options={{
              format: 'png',
              quality: 1,
              result: 'tmpfile',
              width: 1080,
            }}
          >
            <View
              onLayout={event => {
                const height = Math.ceil(event.nativeEvent.layout.height);

                if (height > 0 && exportLayoutReadyRef.current) {
                  exportLayoutReadyRef.current(height);
                  exportLayoutReadyRef.current = null;
                }
              }}
              style={styles.exportCanvas}
            >
              <View style={styles.exportBrandHeader}>
                <Text style={styles.exportBrandTitle}>DUTYDESKPRO</Text>
                <Text style={styles.exportBrandSubtitle}>
                  DUTY ALLOCATION ROSTER
                </Text>
                <Text style={styles.exportPlatoon}>
                  PLATOON {exportAdministrator?.platoon_number ?? ''}
                </Text>
              </View>

              <View style={styles.exportAccentLine} />

              <Text style={styles.exportMainHeading}>Duty Roster</Text>
              <Text style={styles.exportShiftHeading}>
                SHIFT:{' '}
                {exportRoster.shift_type === 'DAY' ? 'DAY DUTY' : 'NIGHT DUTY'}
              </Text>

              <View style={styles.exportInfoGrid}>
                <View style={styles.exportInfoItem}>
                  <Text style={styles.exportInfoLabel}>DUTY DATE</Text>
                  <Text style={styles.exportInfoValue}>
                    {formatDutyDate(exportRoster.duty_date)}
                  </Text>
                  <Text style={styles.exportInfoValue}>
                    {new Date(
                      `${exportRoster.duty_date}T00:00:00`,
                    ).toLocaleDateString('en-GB', { weekday: 'long' })}
                  </Text>
                </View>

                <View style={styles.exportInfoItem}>
                  <Text style={styles.exportInfoLabel}>SHIFT</Text>
                  <Text style={styles.exportInfoValue}>
                    {exportRoster.shift_type === 'DAY'
                      ? 'Day Duty'
                      : 'Night Duty'}
                  </Text>
                </View>

                <View style={styles.exportInfoItem}>
                  <Text style={styles.exportInfoLabel}>MAIN PLACE</Text>
                  <Text style={styles.exportInfoValue}>
                    {exportRoster.main_place}
                  </Text>
                </View>
              </View>

              <Text style={styles.exportSectionHeading}>
                OFFICER ALLOCATIONS
              </Text>

              {Array.from(
                new Set(
                  exportAssignments.map(
                    assignment => assignment.workplace_name,
                  ),
                ),
              ).map(workplaceName => {
                const workplaceAssignments = exportAssignments.filter(
                  assignment => assignment.workplace_name === workplaceName,
                );

                return (
                  <View key={workplaceName} style={styles.exportWorkplaceGroup}>
                    <Text style={styles.exportWorkplaceName}>
                      {workplaceName}
                    </Text>

                    {workplaceAssignments[0]?.workplace_notes ? (
                      <Text style={styles.exportWorkplaceNotes}>
                        {workplaceAssignments[0].workplace_notes}
                      </Text>
                    ) : null}

                    {workplaceAssignments.map((assignment, index) => (
                      <View key={assignment.id} style={styles.exportOfficerRow}>
                        <Text style={styles.exportOfficerNumber}>
                          {index + 1}.
                        </Text>

                        <Text style={styles.exportOfficerName}>
                          {assignment.officer_name}
                        </Text>

                        <Text style={styles.exportOfficerRank}>
                          {assignment.officer_rank}
                        </Text>
                      </View>
                    ))}
                  </View>
                );
              })}

              {exportAssignments.length === 0 ? (
                <Text style={styles.exportEmptyText}>
                  No officer assignments recorded.
                </Text>
              ) : null}

              {exportRoster.notes ? (
                <View style={styles.exportNotesContainer}>
                  <Text style={styles.exportSectionHeading}>NOTES</Text>
                  <Text style={styles.exportNotesText}>
                    {exportRoster.notes}
                  </Text>
                </View>
              ) : null}

              <View style={styles.exportMetadataContainer}>
                <Text style={styles.exportMetadataHeading}>
                  REPORT INFORMATION
                </Text>

                <View>
                  <Text style={styles.exportMetadataLabel}>PREPARED BY</Text>
                  <Text style={styles.exportMetadataValue}>
                    {exportAdministrator?.rank} {exportAdministrator?.full_name}
                  </Text>
                </View>

                <View>
                  <Text style={styles.exportMetadataLabel}>CREATED AT</Text>
                  <Text style={styles.exportMetadataValue}>
                    {new Date(
                      `${exportRoster.created_at.replace(' ', 'T')}Z`,
                    ).toLocaleString()}
                  </Text>
                </View>

                {exportRoster.last_edited_at ? (
                  <View>
                    <Text style={styles.exportMetadataLabel}>UPDATED AT</Text>
                    <Text style={styles.exportMetadataValue}>
                      {new Date(
                        `${exportRoster.last_edited_at.replace(' ', 'T')}Z`,
                      ).toLocaleString()}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.exportFooter}>
                <Text style={styles.exportFooterText}>
                  DUTYDESKPRO • DUTY MANAGEMENT
                </Text>
              </View>
            </View>
          </ViewShot>
        </View>
      ) : null}
    </View>
  );
}
