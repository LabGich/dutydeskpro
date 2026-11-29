
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  Text,
  View,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import { NavigationContainer } from '@react-navigation/native';

import AppNavigator from './src/navigation/AppNavigator';

import AdministratorRegistrationScreen from
  './src/screens/Administrator/AdministratorRegistrationScreen';

import {
  getAdministrator,
} from './src/database/repositories/officerRepository';

import { initialiseDatabase } from './src/database/database';

import colors from './src/theme/colors';
import styles from './App.styles';

export default function App() {
  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState(false);
  const [administratorExists, setAdministratorExists] =
    useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;

    const prepareApp = async () => {
      try {
        await initialiseDatabase();

        const administrator = await getAdministrator();

        if (mounted) {
          setAdministratorExists(!!administrator);
          setDatabaseReady(true);
        }
      } catch (error: unknown) {
        console.error('App initialisation failed:', error);

        if (mounted) {
          setDatabaseError(true);
        }
      }
    };

    prepareApp();

    return () => {
      mounted = false;
    };
  }, []);

  const handleAdministratorRegistered = () => {
    setAdministratorExists(true);
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right']}
      >
        {databaseReady && administratorExists === false ? (
          <AdministratorRegistrationScreen
            onRegistered={handleAdministratorRegistered}
          />
        ) : databaseReady && administratorExists === true ? (
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        ) : (
          <View style={styles.loadingContainer}>
            <View style={styles.loadingBrand}>
              <View style={styles.loadingLogo}>
                <Text style={styles.loadingLogoText}>D</Text>
              </View>

              <Text style={styles.loadingBrandName}>
                DutyDeskPro
              </Text>

              <Text style={styles.loadingBrandSubtitle}>
                DUTY ALLOCATION MANAGEMENT
              </Text>

              <View style={styles.loadingAccent} />
            </View>

            <View style={styles.loadingIndicatorContainer}>
              {databaseError ? (
                <Text style={styles.errorText}>
                  Unable to initialise the database.
                  Please restart DutyDeskPro.
                </Text>
              ) : (
                <>
                  <ActivityIndicator
                    size="large"
                    color={colors.primary}
                  />

                  <Text style={styles.loadingText}>
                    Preparing your workspace...
                  </Text>
                </>
              )}
            </View>

            <Text style={styles.loadingFooter}>
              PROFESSIONAL DUTY MANAGEMENT
            </Text>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
