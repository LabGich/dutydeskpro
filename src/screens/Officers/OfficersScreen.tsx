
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
  createOfficer,
  deactivateOfficer,
  getAllOfficers,
  getDeactivatedOfficers,
  reactivateOfficer,
} from '../../database/repositories/officerRepository';

import type { Officer } from '../../database/types';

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

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
      Alert.alert('Missing information', 'Please enter the officer’s full name.');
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

  const displayedOfficers =
    selectedTab === 'ACTIVE' ? activeOfficers : deactivatedOfficers;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={displayedOfficers}
      keyExtractor={item => item.id.toString()}
      renderItem={renderOfficer}
      refreshing={loading}
      onRefresh={loadOfficers}
      ListHeaderComponent={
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
                  Register Officer
                </Text>
              )}
            </Pressable>
          </View>

          <View style={styles.listHeading}>
            <Text style={styles.sectionTitle}>Officer Records</Text>

            <Text style={styles.totalCount}>
              {activeOfficers.length + deactivatedOfficers.length} Total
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
              ? 'No active officers registered yet.'
              : 'No deactivated officers.'}
          </Text>
        )
      }
    />
  );
}
