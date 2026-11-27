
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
import { initialiseDatabase } from './src/database/database';

import colors from './src/theme/colors';
import styles from './App.styles';

export default function App() {
  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState(false);

  useEffect(() => {
    let mounted = true;

    initialiseDatabase()
      .then(() => {
        if (mounted) {
          setDatabaseReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error('Database initialisation failed:', error);

        if (mounted) {
          setDatabaseError(true);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right']}
      >
        {databaseReady ? (
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        ) : (
          <View style={styles.loadingContainer}>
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
                  Preparing DutyDeskPro...
                </Text>
              </>
            )}
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
