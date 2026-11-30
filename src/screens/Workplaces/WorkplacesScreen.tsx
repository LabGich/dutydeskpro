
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
  createWorkplace,
  deactivateWorkplace,
  deleteWorkplace,
  getAllWorkplaces,
  getDeactivatedWorkplaces,
  reactivateWorkplace,
  updateWorkplace,
} from '../../database/repositories/workplaceRepository';

import type { Workplace } from '../../database/repositories/workplaceRepository';

import colors from '../../theme/colors';
import styles from './WorkplacesScreen.styles';

type WorkplaceTab = 'ACTIVE' | 'DEACTIVATED';

export default function WorkplacesScreen() {
  const [activeWorkplaces, setActiveWorkplaces] = useState<Workplace[]>([]);
  const [deactivatedWorkplaces, setDeactivatedWorkplaces] = useState<Workplace[]>([]);

  const [selectedTab, setSelectedTab] = useState<WorkplaceTab>('ACTIVE');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [workplacesModalVisible, setWorkplacesModalVisible] = useState(false);
  const [editingWorkplace, setEditingWorkplace] = useState<Workplace | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadWorkplaces = useCallback(async () => {
    try {
      const [active, deactivated] = await Promise.all([
        getAllWorkplaces(),
        getDeactivatedWorkplaces(),
      ]);

      setActiveWorkplaces(active);
      setDeactivatedWorkplaces(deactivated);
    } catch (error) {
      console.error('Unable to load workplaces:', error);
      Alert.alert('Error', 'Unable to load workplaces. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkplaces();
  }, [loadWorkplaces]);

  const handleRegister = async () => {
    if (!name.trim()) {
      Alert.alert('Missing information', 'Please enter a workplace name.');
      return;
    }

    setSaving(true);

    try {
      await createWorkplace({ name, description });

      setName('');
      setDescription('');

      await loadWorkplaces();

      Alert.alert('Success', 'Workplace registered successfully.');
    } catch (error) {
      Alert.alert(
        'Registration failed',
        error instanceof Error
          ? error.message
          : 'Unable to register workplace. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (workplace: Workplace) => {
    setEditingWorkplace(workplace);
    setEditName(workplace.name);
    setEditDescription(workplace.description ?? '');
  };

  const handleSaveEdit = async () => {
    if (!editingWorkplace || savingEdit) return;

    if (!editName.trim()) {
      Alert.alert('Missing information', 'Please enter a workplace name.');
      return;
    }

    setSavingEdit(true);

    try {
      await updateWorkplace(editingWorkplace.id, {
        name: editName,
        description: editDescription,
      });

      setEditingWorkplace(null);
      await loadWorkplaces();

      Alert.alert('Success', 'Workplace details updated successfully.');
    } catch (error) {
      Alert.alert(
        'Update failed',
        error instanceof Error
          ? error.message
          : 'Unable to update workplace. Please try again.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = (workplace: Workplace) => {
    Alert.alert(
      'Permanently delete workplace?',
      `Are you sure you want to permanently delete ${workplace.name}? Workplaces with historical duty assignments cannot be deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteWorkplace(workplace.id);
              await loadWorkplaces();
              Alert.alert('Deleted', 'Workplace deleted successfully.');
            } catch (error) {
              Alert.alert(
                'Unable to delete workplace',
                error instanceof Error
                  ? error.message
                  : 'Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  const handleDeactivate = (workplace: Workplace) => {
    Alert.alert(
      'Deactivate workplace',
      `Are you sure you want to deactivate ${workplace.name}? It will no longer be available for new duty allocations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              await deactivateWorkplace(workplace.id);
              await loadWorkplaces();
            } catch (error) {
              Alert.alert('Error', 'Unable to deactivate workplace.');
            }
          },
        },
      ],
    );
  };

  const handleReactivate = (workplace: Workplace) => {
    Alert.alert(
      'Reactivate workplace',
      `Do you want to reactivate ${workplace.name}? It will become available for new duty allocations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reactivate',
          onPress: async () => {
            try {
              await reactivateWorkplace(workplace.id);
              await loadWorkplaces();
            } catch (error) {
              Alert.alert(
                'Reactivation failed',
                error instanceof Error
                  ? error.message
                  : 'Unable to reactivate workplace.',
              );
            }
          },
        },
      ],
    );
  };

  const displayedWorkplaces =
    selectedTab === 'ACTIVE'
      ? activeWorkplaces
      : deactivatedWorkplaces;

  const renderWorkplace = (item: Workplace) => {
    const isActive = item.is_active === 1;

    return (
      <View key={item.id} style={styles.workplaceCard}>
        <View style={styles.workplaceDetails}>
          <Text style={styles.workplaceName}>{item.name}</Text>

          {item.description ? (
            <Text style={styles.workplaceDescription}>
              {item.description}
            </Text>
          ) : null}
        </View>

        <View style={styles.workplaceActions}>
          <Pressable
            style={styles.editButton}
            onPress={() => handleOpenEdit(item)}
          >
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>

          {isActive ? (
            <Pressable
              style={styles.deactivateButton}
              onPress={() => handleDeactivate(item)}
            >
              <Text style={styles.deactivateButtonText}>Deactivate</Text>
            </Pressable>
          ) : (
            <Pressable
              style={styles.reactivateButton}
              onPress={() => handleReactivate(item)}
            >
              <Text style={styles.reactivateButtonText}>Reactivate</Text>
            </Pressable>
          )}

          <Pressable
            style={styles.deactivateButton}
            onPress={() => handleDelete(item)}
          >
            <Text style={styles.deactivateButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Workplace Management</Text>

        <Text style={styles.subtitle}>
          Register and manage the locations where officers are assigned
          for duty.
        </Text>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Register New Workplace</Text>

          <Text style={styles.inputLabel}>Workplace Name *</Text>

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter workplace name"
            placeholderTextColor={colors.textSecondary}
          />

          <Text style={styles.inputLabel}>Description</Text>

          <TextInput
            style={[styles.input, styles.descriptionInput]}
            value={description}
            onChangeText={setDescription}
            placeholder="Enter a short description (optional)"
            placeholderTextColor={colors.textSecondary}
            multiline
            textAlignVertical="top"
          />

          <Pressable
            style={[styles.registerButton, saving && styles.disabledButton]}
            onPress={handleRegister}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.registerButtonText}>
                Register Workplace
              </Text>
            )}
          </Pressable>
        </View>

        <Pressable
          style={styles.registerButton}
          onPress={() => {
            setSelectedTab('ACTIVE');
            setWorkplacesModalVisible(true);
          }}
        >
          <Text style={styles.registerButtonText}>
            View Workplaces ({activeWorkplaces.length + deactivatedWorkplaces.length})
          </Text>
        </Pressable>
      </ScrollView>

      {/* Workplace Records Modal */}
      <Modal
        visible={workplacesModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setWorkplacesModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalContainer,
              styles.workplacesModalContainer,
            ]}
          >
            {/* Fixed header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Workplace Records</Text>

              <Pressable onPress={() => setWorkplacesModalVisible(false)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.totalCount}>
              {activeWorkplaces.length + deactivatedWorkplaces.length} Total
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
                  Active ({activeWorkplaces.length})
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
                  Deactivated ({deactivatedWorkplaces.length})
                </Text>
              </Pressable>
            </View>

            <Text style={styles.sectionDescription}>
              {selectedTab === 'ACTIVE'
                ? 'These workplaces are available for new duty allocations.'
                : 'These workplaces are retained in the records but unavailable for new allocations.'}
            </Text>

            {/* Independently scrollable records area */}
            <ScrollView
              style={styles.workplacesList}
              contentContainerStyle={styles.workplacesListContent}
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
              ) : displayedWorkplaces.length === 0 ? (
                <Text style={styles.emptyText}>
                  {selectedTab === 'ACTIVE'
                    ? 'No active workplaces registered yet.'
                    : 'No deactivated workplaces.'}
                </Text>
              ) : (
                displayedWorkplaces.map(renderWorkplace)
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Workplace Modal */}
      <Modal
        visible={editingWorkplace !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingWorkplace(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Workplace</Text>

              <Pressable onPress={() => setEditingWorkplace(null)}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>

            <Text style={styles.inputLabel}>Workplace Name *</Text>

            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter workplace name"
              placeholderTextColor={colors.textSecondary}
            />

            <Text style={styles.inputLabel}>Description</Text>

            <TextInput
              style={[styles.input, styles.descriptionInput]}
              value={editDescription}
              onChangeText={setEditDescription}
              placeholder="Enter a short description (optional)"
              placeholderTextColor={colors.textSecondary}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={() => setEditingWorkplace(null)}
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
                  <Text style={styles.modalSaveButtonText}>
                    Save Changes
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
