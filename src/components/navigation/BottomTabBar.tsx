
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from './BottomTabBar.styles';

const tabDetails: Record<string, { label: string; icon: string }> = {
  Dashboard: { label: 'Home', icon: '⌂' },
  Officers: { label: 'Officers', icon: '♙' },
  Workplaces: { label: 'Places', icon: '▦' },
  Allocations: { label: 'Duties', icon: '⇄' },
  History: { label: 'History', icon: '◷' },
};

export default function BottomTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const details = tabDetails[route.name];

        const { options } = descriptors[route.key];

        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : details.label;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            onPress={onPress}
            style={styles.tab}
          >
            <View
              style={[
                styles.iconContainer,
                focused && styles.activeIconContainer,
              ]}
            >
              <Text
                style={[
                  styles.icon,
                  focused && styles.activeIcon,
                ]}
              >
                {details.icon}
              </Text>
            </View>

            <Text
              style={[
                styles.label,
                focused && styles.activeLabel,
              ]}
            >
              {typeof label === 'string' ? label : details.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
