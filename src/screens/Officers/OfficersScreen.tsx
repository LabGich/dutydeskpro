
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createOfficer,
  createOfficerAbsence,
  deactivateOfficer,
  deleteOfficerAbsence,
  getAllOfficers,
  getDeactivatedOfficers,
  getOfficerAbsences,
  reactivateOfficer,
  updateOfficer,
  deleteOfficer,
} from '../../database/repositories/officerRepository';

import type {
  Officer,
  OfficerAbsence,
  OfficerAbsenceType,
} from '../../database/types';

import colors from '../../theme/colors';
import styles from './OfficersScreen.styles';

type OfficerTab = 'ACTIVE' | 'DEACTIVATED';

export default function OfficersScreen() {
  const [activeOfficers, setActiveOfficers] = useState<Officer[]>([]);
  const [deactivatedOfficers, setDeactivatedOfficers] = useState<Officer[]>([]);

  const [selectedTab, setSelectedTab] = useState<OfficerTab>('ACTIVE');

  const [fullName, setFullName] = useState('');
  const [rank, setRank] = useState('');
  const [serviceNumber, setServiceNumber] = useState('');

  const [selectedAbsenceOfficer, setSelectedAbsenceOfficer] =
    useState<Officer | null>(null);

  const [officerAbsences, setOfficerAbsences] = useState<OfficerAbsence[]>([]);
  const [absenceType, setAbsenceType] = useState<OfficerAbsenceType>('LEAVE');
  const [absenceStartDate, setAbsenceStartDate] = useState('');
  const [absenceEndDate, setAbsenceEndDate] = useState('');
  const [absenceNotes, setAbsenceNotes] = useState('');
  const [loadingAbsences, setLoadingAbsences] = useState(false);
  const [savingAbsence, setSavingAbsence] = useState(false);

  const [editingOfficer, setEditingOfficer] = useState<Officer | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRank, setEditRank] = useState('');
  const [editServiceNumber, setEditServiceNumber] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [officersModalVisible, setOfficersModalVisible] = useState(false);

  const loadOfficers = useCallback(async () => {
    try {
      const [active, deactivated] = await Promise.all([
        getAllOfficers(),
        getDeactivatedOfficers(),
      ]);

      setActiveOfficers(active);
      setDeactivatedOfficers(deactivated);
    } catch (error) {
      console.error('Unable to load officers:', error);
      Alert.alert('Error', 'Unable to load officers. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOfficers();
  }, [loadOfficers]);

  const handleRegister = async () => {
    if (!fullName.trim()) {
      Alert.alert(
        'Missing information',
        'Please enter the officer’s full name.',
      );
      return;
    }

    if (!rank.trim()) {
      Alert.alert('Missing information', 'Please enter the officer’s rank.');
      return;
    }

    setSaving(true);

    try {
      await createOfficer({
        full_name: fullName,
        rank,
        service_number: serviceNumber,
      });

      setFullName('');
      setRank('');
      setServiceNumber('');

      await loadOfficers();

      Alert.alert('Success', 'Officer registered successfully.');
    } catch (error) {
      console.error('Officer registration failed:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to register officer. Please try again.';

      Alert.alert('Registration failed', message);
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (officer: Officer) => {
    setEditingOfficer(officer);
    setEditFullName(officer.full_name);
    setEditRank(officer.rank);
    setEditServiceNumber(officer.service_number ?? '');
  };

  const handleSaveEdit = async () => {
    if (!editingOfficer || savingEdit) {
      return;
    }

    if (!editFullName.trim()) {
      Alert.alert(
        'Missing information',
        'Please enter the officer’s full name.',
      );
      return;
    }

    if (!editRank.trim()) {
      Alert.alert('Missing information', 'Please enter the officer’s rank.');
      return;
    }

    setSavingEdit(true);

    try {
      await updateOfficer(editingOfficer.id, {
        full_name: editFullName,
        rank: editRank,
        service_number: editServiceNumber,
      });

      setEditingOfficer(null);
      await loadOfficers();

      Alert.alert('Success', 'Officer details updated successfully.');
    } catch (error) {
      Alert.alert(
        'Update failed',
        error instanceof Error
          ? error.message
          : 'Unable to update officer. Please try again.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteOfficer = (officer: Officer) => {
    Alert.alert(
      'Permanently delete officer?',
      `Are you sure you want to permanently delete ${officer.full_name}? Officers with historical duty assignments or linked records cannot be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteOfficer(officer.id);
              await loadOfficers();
              Alert.alert('Deleted', 'Officer deleted successfully.');
            } catch (error) {
              Alert.alert(
                'Unable to delete officer',
                error instanceof Error ? error.message : 'Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  const handleDeactivate = (officer: Officer) => {
    Alert.alert(
      'Deactivate officer',
      `Are you sure you want to deactivate ${officer.full_name}? They will no longer be available for new duty allocations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              await deactivateOfficer(officer.id);
              await loadOfficers();
            } catch (error) {
              console.error('Officer deactivation failed:', error);
              Alert.alert('Error', 'Unable to deactivate officer.');
            }
          },
        },
      ],
    );
  };

  const handleReactivate = (officer: Officer) => {
    Alert.alert(
      'Reactivate officer',
      `Do you want to reactivate ${officer.full_name}? They will become available for new duty allocations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reactivate',
          onPress: async () => {
            try {
              await reactivateOfficer(officer.id);
              await loadOfficers();
            } catch (error) {
              console.error('Officer reactivation failed:', error);
              Alert.alert(
                'Reactivation failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to reactivate officer.',
              );
            }
          },
        },
      ],
    );
  };

  const handleOpenAbsences = async (officer: Officer) => {
    setSelectedAbsenceOfficer(officer);
    setOfficerAbsences([]);
    setLoadingAbsences(true);

    try {
      const records = await getOfficerAbsences(officer.id);
      setOfficerAbsences(records);
    } catch (error) {
      console.error('Unable to load officer absences:', error);
      Alert.alert('Error', 'Unable to load leave/off records.');
    } finally {
      setLoadingAbsences(false);
    }
  };

  const handleSaveAbsence = async () => {
    if (!selectedAbsenceOfficer || savingAbsence) {
      return;
    }

    if (!absenceStartDate.trim() || !absenceEndDate.trim()) {
      Alert.alert(
        'Missing dates',
        'Please enter both the start date and end date.',
      );
      return;
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (
      !datePattern.test(absenceStartDate.trim()) ||
      !datePattern.test(absenceEndDate.trim())
    ) {
      Alert.alert(
        'Invalid date',
        'Enter dates in YYYY-MM-DD format, for example 2026-12-01.',
      );
      return;
    }

    if (absenceEndDate.trim() < absenceStartDate.trim()) {
      Alert.alert(
        'Invalid date range',
        'The end date cannot be earlier than the start date.',
      );
      return;
    }

    setSavingAbsence(true);

    try {
      await createOfficerAbsence({
        officer_id: selectedAbsenceOfficer.id,
        absence_type: absenceType,
        start_date: absenceStartDate.trim(),
        end_date: absenceEndDate.trim(),
        notes: absenceNotes.trim(),
      });

      const records = await getOfficerAbsences(selectedAbsenceOfficer.id);
      setOfficerAbsences(records);

      setAbsenceStartDate('');
      setAbsenceEndDate('');
      setAbsenceNotes('');

      Alert.alert('Success', 'Leave/off period recorded successfully.');
    } catch (error) {
      console.error('Unable to save officer absence:', error);

      Alert.alert(
        'Unable to record absence',
        error instanceof Error
          ? error.message
          : 'Please check the dates and try again.',
      );
    } finally {
      setSavingAbsence(false);
    }
  };

  const handleDeleteAbsence = (absence: OfficerAbsence) => {
    Alert.alert(
      'Delete absence record?',
      'Are you sure you want to delete this leave/off period?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteOfficerAbsence(absence.id);

              if (selectedAbsenceOfficer) {
                const records = await getOfficerAbsences(
                  selectedAbsenceOfficer.id,
                );
                setOfficerAbsences(records);
              }

              Alert.alert('Deleted', 'The absence record was deleted.');
            } catch (error) {
              console.error('Unable to delete absence:', error);
              Alert.alert('Error', 'Unable to delete the absence record.');
            }
          },
        },
      ],
    );
  };

  const formatAbsenceDate = (date: string) => {
    const [year, month, day] = date.split('-');
    return `${day}/${month}/${year}`;
  };

  const renderOfficer = ({ item }: { item: Officer }) => {
    const isActive = item.is_active === 1;

    return (
      <View style={styles.officerCard}>
        <View style={styles.officerDetails}>
          <Text style={styles.officerName}>{item.full_name}</Text>

          <Text style={styles.officerRank}>{item.rank}</Text>

          {item.service_number ? (
            <Text style={styles.serviceNumber}>
              Service No: {item.service_number}
            </Text>
          ) : null}
        </View>

        {isActive ? (
          <View style={styles.officerActions}>
            <Pressable
              style={styles.editButton}
              onPress={() => handleOpenEdit(item)}
            >
              <Text style={styles.editButtonText}>Edit</Text>
            </Pressable>

            <Pressable
              style={styles.editButton}
              onPress={() => handleOpenAbsences(item)}
            >
              <Text style={styles.editButtonText}>Leave / Off</Text>
            </Pressable>

            <Pressable
              style={styles.deactivateButton}
              onPress={() => handleDeactivate(item)}
            >
              <Text style={styles.deactivateButtonText}>Deactivate</Text>
            </Pressable>

            <Pressable
              style={styles.deactivateButton}
              onPress={() => handleDeleteOfficer(item)}
            >
              <Text style={styles.deactivateButtonText}>Delete</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.officerActions}>
            <Pressable
              style={styles.editButton}
              onPress={() => handleOpenEdit(item)}
            >
              <Text style={styles.editButtonText}>Edit</Text>
            </Pressable>

            <Pressable
              style={styles.reactivateButton}
              onPress={() => handleReactivate(item)}
            >
              <Text style={styles.reactivateButtonText}>Reactivate</Text>
            </Pressable>

            <Pressable
              style={styles.deactivateButton}
              onPress={() => handleDeleteOfficer(item)}
            >
              <Text style={styles.deactivateButtonText}>Delete</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  const displayedOfficers =
    selectedTab === 'ACTIVE' ? activeOfficers : deactivatedOfficers;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.heading}>Officer Management</Text>

          <Text style={styles.subtitle}>
            Register and manage personnel available for duty allocation.
          </Text>

          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Register New Officer</Text>

            <Text style={styles.inputLabel}>Full Name *</Text>

            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter full name"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Rank *</Text>

            <TextInput
              style={styles.input}
              value={rank}
              onChangeText={setRank}
              placeholder="Enter rank"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Service Number</Text>

            <TextInput
              style={styles.input}
              value={serviceNumber}
              onChangeText={setServiceNumber}
              placeholder="Enter service number (optional)"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="characters"
            />

            <Pressable
              style={[styles.registerButton, saving && styles.disabledButton]}
              onPress={handleRegister}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.registerButtonText}>Register Officer</Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={styles.registerButton}
            onPress={() => setOfficersModalVisible(true)}
          >
            <Text style={styles.registerButtonText}>
              View Officers (
              {activeOfficers.length + deactivatedOfficers.length})
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Officer records management modal */}
      <Modal
        visible={officersModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOfficersModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContainer,
              styles.officersModalContainer,
            ]}
          >
            {/* Fixed modal header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Officer Records</Text>

              <Pressable onPress={() => setOfficersModalVisible(false)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.totalCount}>
              {activeOfficers.length + deactivatedOfficers.length} Officers
            </Text>

            {/* Fixed tabs */}
            <View style={styles.tabsContainer}>
              <Pressable
                style={[
                  styles.tab,
                  selectedTab === 'ACTIVE' && styles.activeTab,
                ]}
                onPress={() => setSelectedTab('ACTIVE')}
              >
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'ACTIVE' && styles.activeTabText,
                  ]}
                >
                  Active ({activeOfficers.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.tab,
                  selectedTab === 'DEACTIVATED' && styles.activeTab,
                ]}
                onPress={() => setSelectedTab('DEACTIVATED')}
              >
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'DEACTIVATED' && styles.activeTabText,
                  ]}
                >
                  Deactivated ({deactivatedOfficers.length})
                </Text>
              </Pressable>
            </View>

            <Text style={styles.sectionDescription}>
              {selectedTab === 'ACTIVE'
                ? 'These officers are available for new duty allocations.'
                : 'These officers are retained in the records but unavailable for new allocations.'}
            </Text>

            {/* Only the officer records area scrolls */}
            <ScrollView
              style={styles.officersList}
              contentContainerStyle={styles.officersListContent}
              nestedScrollEnabled
              showsVerticalScrollIndicator
              keyboardShouldPersistTaps="handled"
            >
              {loading ? (
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                  style={styles.emptyState}
                />
              ) : displayedOfficers.length === 0 ? (
                <Text style={styles.emptyText}>
                  {selectedTab === 'ACTIVE'
                    ? 'No active officers registered yet.'
                    : 'No deactivated officers.'}
                </Text>
              ) : (
                displayedOfficers.map(officer => (
                  <View key={officer.id}>
                    {renderOfficer({ item: officer })}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Leave / Off management modal */}
      <Modal
        visible={selectedAbsenceOfficer !== null}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setSelectedAbsenceOfficer(null);
          setOfficerAbsences([]);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Leave / Off — {selectedAbsenceOfficer?.full_name}
              </Text>

              <Pressable
                onPress={() => {
                  setSelectedAbsenceOfficer(null);
                  setOfficerAbsences([]);
                }}
              >
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <ScrollView nestedScrollEnabled>
              <Text style={styles.inputLabel}>Absence Type</Text>

              <View style={styles.tabsContainer}>
                <Pressable
                  style={[
                    styles.tab,
                    absenceType === 'LEAVE' && styles.activeTab,
                  ]}
                  onPress={() => setAbsenceType('LEAVE')}
                >
                  <Text
                    style={[
                      styles.tabText,
                      absenceType === 'LEAVE' && styles.activeTabText,
                    ]}
                  >
                    Leave
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.tab,
                    absenceType === 'OFF' && styles.activeTab,
                  ]}
                  onPress={() => setAbsenceType('OFF')}
                >
                  <Text
                    style={[
                      styles.tabText,
                      absenceType === 'OFF' && styles.activeTabText,
                    ]}
                  >
                    Off
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.inputLabel}>Start Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={absenceStartDate}
                onChangeText={setAbsenceStartDate}
                placeholder="2026-12-01"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>End Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={absenceEndDate}
                onChangeText={setAbsenceEndDate}
                placeholder="2026-12-03"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Notes (Optional)</Text>
              <TextInput
                style={[styles.input, styles.descriptionInput]}
                value={absenceNotes}
                onChangeText={setAbsenceNotes}
                placeholder="Enter notes"
                placeholderTextColor={colors.textSecondary}
                multiline
                textAlignVertical="top"
              />

              <Pressable
                style={[
                  styles.registerButton,
                  savingAbsence && styles.disabledButton,
                ]}
                onPress={handleSaveAbsence}
                disabled={savingAbsence}
              >
                {savingAbsence ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.registerButtonText}>
                    Save {absenceType === 'LEAVE' ? 'Leave' : 'Off'} Period
                  </Text>
                )}
              </Pressable>

              <View style={styles.listHeading}>
                <Text style={styles.sectionTitle}>Existing Records</Text>
                <Text style={styles.totalCount}>{officerAbsences.length}</Text>
              </View>

              {loadingAbsences ? (
                <ActivityIndicator color={colors.primary} />
              ) : officerAbsences.length === 0 ? (
                <Text style={styles.emptyText}>
                  No leave/off records for this officer.
                </Text>
              ) : (
                officerAbsences.map(absence => (
                  <View key={absence.id} style={styles.officerCard}>
                    <View style={styles.officerDetails}>
                      <Text style={styles.officerName}>
                        {absence.absence_type === 'LEAVE' ? 'Leave' : 'Off'}
                      </Text>

                      <Text style={styles.officerRank}>
                        {formatAbsenceDate(absence.start_date)}
                        {' – '}
                        {formatAbsenceDate(absence.end_date)}
                      </Text>

                      {absence.notes ? (
                        <Text style={styles.serviceNumber}>
                          {absence.notes}
                        </Text>
                      ) : null}
                    </View>

                    <Pressable
                      style={styles.deactivateButton}
                      onPress={() => handleDeleteAbsence(absence)}
                    >
                      <Text style={styles.deactivateButtonText}>Delete</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit officer modal */}
      <Modal
        visible={editingOfficer !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingOfficer(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Officer</Text>

              <Pressable onPress={() => setEditingOfficer(null)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Full Name *</Text>
            <TextInput
              style={styles.input}
              value={editFullName}
              onChangeText={setEditFullName}
              placeholder="Enter full name"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Rank *</Text>
            <TextInput
              style={styles.input}
              value={editRank}
              onChangeText={setEditRank}
              placeholder="Enter rank"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="words"
            />

            <Text style={styles.inputLabel}>Service Number</Text>
            <TextInput
              style={styles.input}
              value={editServiceNumber}
              onChangeText={setEditServiceNumber}
              placeholder="Enter service number (optional)"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="characters"
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={() => setEditingOfficer(null)}
                disabled={savingEdit}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.modalSaveButton,
                  savingEdit && styles.disabledButton,
                ]}
                onPress={handleSaveEdit}
                disabled={savingEdit}
              >
                {savingEdit ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.modalSaveButtonText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
