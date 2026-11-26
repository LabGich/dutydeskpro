import React from 'react';

import { RootTabParamList } from './navigation.types';

import BottomTabBar from '../components/navigation/BottomTabBar';

import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import OfficersScreen from '../screens/Officers/OfficersScreen';
import WorkplacesScreen from '../screens/Workplaces/WorkplacesScreen';
import AllocationsScreen from '../screens/Allocations/AllocationsScreen';
import HistoryScreen from '../screens/History/HistoryScreen';

import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';

const Tab = createBottomTabNavigator<RootTabParamList>();

function renderBottomTabBar(props: BottomTabBarProps) {
  return <BottomTabBar {...props} />;
}

export default function AppNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      tabBar={renderBottomTabBar}
      screenOptions={{
        headerShown: false,
        lazy: true,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: 'Home' }}
      />

      <Tab.Screen
        name="Officers"
        component={OfficersScreen}
        options={{ title: 'Officers' }}
      />

      <Tab.Screen
        name="Workplaces"
        component={WorkplacesScreen}
        options={{ title: 'Places' }}
      />

      <Tab.Screen
        name="Allocations"
        component={AllocationsScreen}
        options={{ title: 'Duties' }}
      />

      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ title: 'History' }}
      />
    </Tab.Navigator>
  );
}
