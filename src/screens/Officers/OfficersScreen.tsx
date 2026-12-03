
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
  deleteOfficer,
  getAllOfficers,
  getEveryOfficer,
  getOffDutyOfficers,
  markOfficerAvailable,
  markOfficerOffDuty,
  updateOfficer,
} from '../../database/repositories/officerRepository';

import type { Officer } from '../../database/types';

import colors from '../../theme/colors';
import styles from './OfficersScreen.styles';

type OfficerTab = 'ACTIVE' | 'OFF_DUTY' | 'ALL';

export default function OfficersScreen() {
  const [activeOfficers, setActiveOfficers] = useState<Officer[]>([]);
  const [offDutyOfficers, setOffDutyOfficers] = useState<Officer[]>([]);
  const [allOfficers, setAllOfficers] = useState<Officer[]>([]);

  const [selectedTab, setSelectedTab] = useState<OfficerTab>('ACTIVE');

  const [fullName, setFullName] = useState('');
  const [rank, setRank] = useState('PC');
  const [forceNumber, setForceNumber] = useState('');

  const [editingOfficer, setEditingOfficer] = useState<Officer | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRank, setEditRank] = useState('PC');
  const [editForceNumber, setEditForceNumber] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const [officersModalVisible, setOfficersModalVisible] = useState(false);

  const loadOfficers = useCallback(async () => {
    try {
      const [active, offDuty, all] = await Promise.all([
        getAllOfficers(),
        getOffDutyOfficers(),
        getEveryOfficer(),
      ]);

      setActiveOfficers(active);
      setOffDutyOfficers(offDuty);
      setAllOfficers(all);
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

  const validateForceNumber = (value: string): boolean => {
    if (!value.trim()) {
      return true;
    }

    const number = Number(value.trim());

    if (!Number.isInteger(number) || number < 1) {
      Alert.alert(
        'Invalid Force Number',
        'Force Number must be a positive whole number.',
      );
      return false;
    }

    return true;
  };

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

    if (!validateForceNumber(forceNumber)) {
      return;
    }

    setSaving(true);

    try {
      await createOfficer({
        full_name: fullName.trim(),
        rank: rank.trim() || 'PC',
        force_number: forceNumber.trim()
          ? Number(forceNumber.trim())
          : undefined,
      });

      setFullName('');
      setRank('PC');
      setForceNumber('');

      await loadOfficers();

      Alert.alert('Success', 'Officer registered successfully.');
    } catch (error) {
      console.error('Officer registration failed:', error);

      Alert.alert(
        'Registration failed',
        error instanceof Error
          ? error.message
          : 'Unable to register officer. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (officer: Officer) => {
    setEditingOfficer(officer);
    setEditFullName(officer.full_name);
    setEditRank(officer.rank || 'PC');
    setEditForceNumber(String(officer.force_number));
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

    if (!editForceNumber.trim()) {
      Alert.alert(
        'Missing Force Number',
        'Please enter a Force Number.',
      );
      return;
    }

    if (!validateForceNumber(editForceNumber)) {
      return;
    }

    setSavingEdit(true);

    try {
      await updateOfficer(editingOfficer.id, {
        full_name: editFullName.trim(),
        rank: editRank.trim() || 'PC',
        force_number: Number(editForceNumber.trim()),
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

  const handleToggleAvailability = (officer: Officer) => {
    const isAvailable = officer.is_active === 1;
    const action = isAvailable ? 'mark as Off Duty' : 'make Available';

    Alert.alert(
      isAvailable ? 'Mark Officer Off Duty' : 'Make Officer Available',
      `Are you sure you want to ${action.toLowerCase()} ${officer.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isAvailable ? 'Off Duty' : 'Available',
          onPress: async () => {
            try {
              if (isAvailable) {
                await markOfficerOffDuty(officer.id);
              } else {
                await markOfficerAvailable(officer.id);
              }

              await loadOfficers();
            } catch (error) {
              console.error('Unable to update officer availability:', error);

              Alert.alert(
                'Update failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to update officer availability.',
              );
            }
          },
        },
      ],
    );
  };

  const handleDeleteOfficer = (officer: Officer) => {
    Alert.alert(
      'Permanently Delete Officer?',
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

  const renderOfficer = (officer: Officer) => {
    const isAvailable = officer.is_active === 1;

    return (
      <View key={officer.id} style={styles.officerCard}>
        <View style={styles.officerDetails}>
          <Text style={styles.officerName}>
            FN: {officer.force_number} {officer.rank} {officer.full_name}
          </Text>

          <Text
            style={[
              styles.officerStatus,
              isAvailable ? styles.availableStatus : styles.offDutyStatus,
            ]}
          >
            {isAvailable ? 'Available' : 'Off Duty'}
          </Text>
        </View>

        <View style={styles.officerActions}>
          <Pressable
            style={styles.editButton}
            onPress={() => handleOpenEdit(officer)}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>

          <Pressable
            style={styles.editButton}
            onPress={() => handleToggleAvailability(officer)}
          >
            <Text style={styles.editButtonText}>
              {isAvailable ? 'Leave / Off' : 'Available'}
            </Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => handleDeleteOfficer(officer)}
          >
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const displayedOfficers =
    selectedTab === 'ACTIVE'
      ? activeOfficers
      : selectedTab === 'OFF_DUTY'
        ? offDutyOfficers
        : allOfficers;

  const getTabDescription = () => {
    switch (selectedTab) {
      case 'ACTIVE':
        return 'These officers are available for duty allocation.';
      case 'OFF_DUTY':
        return 'These officers are currently unavailable for duty allocation.';
      default:
        return 'All registered officers, including those available and off duty.';
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
            autoCapitalize="characters"
          />

          <Text style={styles.inputLabel}>Force Number (Optional)</Text>

          <TextInput
            style={styles.input}
            value={forceNumber}
            onChangeText={setForceNumber}
            placeholder="Leave blank to assign automatically"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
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
            View Officers ({allOfficers.length})
          </Text>
        </Pressable>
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
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Officer Records</Text>

              <Pressable onPress={() => setOfficersModalVisible(false)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.totalCount}>
              {allOfficers.length} Officers
            </Text>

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
                  selectedTab === 'OFF_DUTY' && styles.activeTab,
                ]}
                onPress={() => setSelectedTab('OFF_DUTY')}
              >
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'OFF_DUTY' && styles.activeTabText,
                  ]}
                >
                  Off Duty ({offDutyOfficers.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.tab,
                  selectedTab === 'ALL' && styles.activeTab,
                ]}
                onPress={() => setSelectedTab('ALL')}
              >
                <Text
                  style={[
                    styles.tabText,
                    selectedTab === 'ALL' && styles.activeTabText,
                  ]}
                >
                  All ({allOfficers.length})
                </Text>
              </Pressable>
            </View>

            <Text style={styles.sectionDescription}>
              {getTabDescription()}
            </Text>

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
                    ? 'No available officers registered yet.'
                    : selectedTab === 'OFF_DUTY'
                      ? 'There are no officers marked Off Duty.'
                      : 'No officers registered yet.'}
                </Text>
              ) : (
                displayedOfficers.map(renderOfficer)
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

            <Text style={styles.inputLabel}>Force Number *</Text>

            <TextInput
              style={styles.input}
              value={editForceNumber}
              onChangeText={setEditForceNumber}
              placeholder="Enter Force Number"
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
            />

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
