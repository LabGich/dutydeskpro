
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

import {
  createAdministrator,
} from '../../database/repositories/officerRepository';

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
  const [rank, setRank] = useState('');
  const [serviceNumber, setServiceNumber] = useState('');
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
      !serviceNumber.trim() ||
      !platoonNumber.trim()
    ) {
      Alert.alert(
        'Missing information',
        'Please complete all registration fields.',
      );
      return;
    }

    setSaving(true);

    try {
      await createAdministrator({
        first_name: firstName,
        last_name: lastName,
        rank,
        service_number: serviceNumber,
        platoon_number: platoonNumber,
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
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>Service Number *</Text>
          <TextInput
            style={styles.input}
            value={serviceNumber}
            onChangeText={setServiceNumber}
            placeholder="Enter service number"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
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
