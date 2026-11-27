
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createWorkplace,
  deactivateWorkplace,
  getAllWorkplaces,
  getDeactivatedWorkplaces,
  reactivateWorkplace,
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
      await createWorkplace({
        name,
        description,
      });

      setName('');
      setDescription('');

      await loadWorkplaces();

      Alert.alert('Success', 'Workplace registered successfully.');
    } catch (error) {
      console.error('Workplace registration failed:', error);

      const message =
        error instanceof Error
          ? error.message
          : 'Unable to register workplace. Please try again.';

      Alert.alert('Registration failed', message);
    } finally {
      setSaving(false);
    }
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
              console.error('Workplace deactivation failed:', error);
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
              console.error('Workplace reactivation failed:', error);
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

  const renderWorkplace = ({ item }: { item: Workplace }) => {
    const isActive = item.is_active === 1;

    return (
      <View style={styles.workplaceCard}>
        <View style={styles.workplaceDetails}>
          <Text style={styles.workplaceName}>{item.name}</Text>

          {item.description ? (
            <Text style={styles.workplaceDescription}>
              {item.description}
            </Text>
          ) : null}
        </View>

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
      </View>
    );
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={displayedWorkplaces}
      keyExtractor={item => item.id.toString()}
      renderItem={renderWorkplace}
      refreshing={loading}
      onRefresh={loadWorkplaces}
      ListHeaderComponent={
        <View>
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
              style={[
                styles.registerButton,
                saving && styles.disabledButton,
              ]}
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

          <View style={styles.listHeading}>
            <Text style={styles.sectionTitle}>Workplace Records</Text>

            <Text style={styles.totalCount}>
              {activeWorkplaces.length + deactivatedWorkplaces.length} Total
            </Text>
          </View>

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
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.emptyState}
          />
        ) : (
          <Text style={styles.emptyText}>
            {selectedTab === 'ACTIVE'
              ? 'No active workplaces registered yet.'
              : 'No deactivated workplaces.'}
          </Text>
        )
      }
    />
  );
}
