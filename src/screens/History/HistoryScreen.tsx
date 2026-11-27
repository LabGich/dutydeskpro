
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from 'react-native';

import {
  deleteAllDatabaseRecords,
  inspectDatabaseContents,
} from '../../database/repositories/maintenanceRepository';

import styles from './HistoryScreen.styles';

export default function HistoryScreen() {
  const [loading, setLoading] = useState(false);

  const handleInspectDatabase = async () => {
    try {
      const counts = await inspectDatabaseContents();

      Alert.alert(
        'Database Contents',
        Object.entries(counts)
          .map(([table, count]) => `${table}: ${count}`)
          .join('\n'),
      );
    } catch {
      Alert.alert('Error', 'Unable to inspect the database.');
    }
  };

  const handleClearDatabase = () => {
    Alert.alert(
      'Clear Entire Database?',
      'This will permanently delete all officers, workplaces, duty rosters and allocations. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);

            try {
              await deleteAllDatabaseRecords();

              Alert.alert(
                'Database Cleared',
                'All records have been deleted successfully.',
              );
            } catch {
              Alert.alert(
                'Reset Failed',
                'Unable to clear the database. Please try again.',
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Database Maintenance</Text>

      <Text style={styles.description}>
        Temporary development tools for inspecting and resetting
        the DutyDeskPro database.
      </Text>

      <Pressable
        style={styles.inspectButton}
        onPress={handleInspectDatabase}
        disabled={loading}
      >
        <Text style={styles.inspectButtonText}>
          Inspect Database
        </Text>
      </Pressable>

      <Pressable
        style={styles.deleteButton}
        onPress={handleClearDatabase}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.deleteButtonText}>
            Clear All Database Records
          </Text>
        )}
      </Pressable>

      <Text style={styles.warning}>
        Warning: Deleting records is permanent.
      </Text>
    </View>
  );
}
