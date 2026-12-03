
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
  Pressable,
} from 'react-native';

import { createAdministrator } from '../../database/repositories/officerRepository';

import colors from '../../theme/colors';
import styles from './AdministratorRegistrationScreen.styles';

type Props = {
  onRegistered: () => void;
};

export default function AdministratorRegistrationScreen({
  onRegistered,
}: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [rank, setRank] = useState('PC');
  const [forceNumber, setForceNumber] = useState('');
  const [platoonNumber, setPlatoonNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const handleRegister = async () => {
    if (saving) {
      return;
    }

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !rank.trim() ||
      !platoonNumber.trim()
    ) {
      Alert.alert(
        'Missing information',
        'Please complete all required registration fields.',
      );
      return;
    }

    if (forceNumber.trim()) {
      const parsedForceNumber = Number(forceNumber.trim());

      if (
        !Number.isInteger(parsedForceNumber) ||
        parsedForceNumber < 1
      ) {
        Alert.alert(
          'Invalid Force Number',
          'Force Number must be a positive whole number.',
        );
        return;
      }
    }

    setSaving(true);

    try {
      await createAdministrator({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        rank: rank.trim() || 'PC',
        force_number: forceNumber.trim()
          ? Number(forceNumber.trim())
          : undefined,
        platoon_number: platoonNumber.trim(),
      });

      Alert.alert(
        'Registration successful',
        'Your administrator profile has been created.',
        [{ text: 'Continue', onPress: onRegistered }],
      );
    } catch (error) {
      Alert.alert(
        'Registration failed',
        error instanceof Error
          ? error.message
          : 'Unable to register administrator. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandContainer}>
          <View style={styles.logo}>
            <Text style={styles.logoText}>D</Text>
          </View>

          <Text style={styles.heading}>DutyDeskPro</Text>

          <Text style={styles.subtitle}>
            ADMINISTRATOR REGISTRATION
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            Register Administrator
          </Text>

          <Text style={styles.description}>
            Complete your details to set up the local administrator
            account for this DutyDeskPro installation.
          </Text>

          <Text style={styles.inputLabel}>First Name *</Text>
          <TextInput
            style={styles.input}
            value={firstName}
            onChangeText={setFirstName}
            placeholder="Enter first name"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>Last Name *</Text>
          <TextInput
            style={styles.input}
            value={lastName}
            onChangeText={setLastName}
            placeholder="Enter last name"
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

          <Text style={styles.inputLabel}>Platoon Number *</Text>
          <TextInput
            style={styles.input}
            value={platoonNumber}
            onChangeText={setPlatoonNumber}
            placeholder="Enter platoon number"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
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
                Register Administrator
              </Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.footer}>
          DUTY MANAGEMENT
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
